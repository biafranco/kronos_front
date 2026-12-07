import { runReleaseJourney } from './release-journey.mjs';
import { capture, captureCalendar, captureScreens, evidenceEnabled } from './ux-evidence.mjs';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { randomBytes, randomUUID } from 'node:crypto';
import { chromium } from 'playwright';
import { Pool } from 'pg';
import { digest, open } from '../lib/server/auth/crypto.ts';
import { setTimeout as delay } from 'node:timers/promises';

const web = process.env.KRONOS_WEB_ORIGIN;
assert.match(web ?? '', /^http:\/\/127\.0\.0\.1:\d+$/);
const browser = await chromium.launch();
const context = await browser.newContext();
const database = new Pool({ connectionString: process.env.KRONOS_SESSION_DATABASE_URL, max: 1 });
const page = await context.newPage();
const observed = [];
const network = [];
const jwt = /eyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}/;
let step = 'abrir Kronos';
let leakage = false;
page.setDefaultTimeout(20000);

context.on('request', (request) => {
  if (request.url().startsWith(web + '/')) {
    leakage ||= Boolean(request.headers().authorization) || jwt.test(request.url()) || jwt.test(request.postData() ?? '');
  }
});
context.on('response', (response) => {
  const url = new URL(response.url());
  if (url.pathname.startsWith('/auth/') || url.pathname.startsWith('/bff/') || url.pathname.includes('/openid-connect/') || url.pathname.includes('/login-actions/')) {
    network.push(`${url.pathname} ${response.status()}`);
  }
  if (response.url().startsWith(web + '/bff/') || response.url().startsWith(web + '/auth/')) {
    observed.push(response.text().then(body => {
      leakage ||= jwt.test(body) || /"(?:access_token|refresh_token|client_secret)"\s*:/.test(body);
    }).catch(() => {}));
  }
});

const secret = randomBytes(18).toString('base64url') + '!9a';
const account = () => `audit-${randomBytes(6).toString('hex')}`;
const first = account();
const second = account();

async function submitIdentity(page, username, register) {
  step = register ? 'acionar cadastro' : 'acionar login';
  await page.getByRole('button', { name: register ? 'Criar conta' : 'Entrar', exact: true }).click();
  const form = page.locator(register ? '#kc-register-form' : '#kc-form-login');
  if (register && evidenceEnabled) { await form.waitFor(); await capture(page, 'cadastro'); }
  step = register ? 'abrir formulário de cadastro Keycloak' : 'abrir formulário de login Keycloak';
  await form.waitFor();
  step = register ? 'preencher cadastro Keycloak' : 'preencher login Keycloak';
  if (register) {
    await form.locator('input[name="firstName"]').fill('Kronos');
    const last = form.locator('input[name="lastName"]');
    if (await last.count()) await last.fill('Synthetic');
    await form.locator('input[name="email"]').fill(`${username}@example.test`);
  }
  await form.locator('input[name="username"]').fill(username);
  await form.locator('input[name="password"]').fill(secret);
  if (register) await form.locator('input[name="password-confirm"]').fill(secret);
  await form.locator('[type="submit"]').first().click();
  step = 'receber callback OIDC e retornar ao Kronos';
  await page.waitForURL(url => url.origin === web && url.pathname === '/' && !url.search);
}

async function request(page, path, method = 'GET', body, csrf = true) {
  return page.evaluate(async ({ path, method, body, csrf }) => {
    const response = await fetch(path, {
      method,
      headers: { ...(csrf ? { 'X-Kronos-Request': '1' } : {}), ...(body ? { 'Content-Type': 'application/json' } : {}) },
      body: body && JSON.stringify(body),
    });
    return { status: response.status, cache: response.headers.get('cache-control'), body: await response.json().catch(() => null) };
  }, { path, method, body, csrf });
}

async function storedTokens(cookie) {
  const id = digest(cookie.value);
  const { rows } = await database.query('SELECT payload FROM "WebSession" WHERE id = $1', [id]);
  return open(rows[0].payload, Buffer.from(process.env.KRONOS_SESSION_KEY, 'base64'), id);
}

try {
  const initial = await page.goto(web);
  if (evidenceEnabled) { await page.getByRole('button', { name: 'Entrar', exact: true }).waitFor(); await capture(page, 'login'); }
  assert.match(initial.headers()['content-security-policy'], /nonce-/);
  assert.equal((await request(page, '/bff/tasks')).status, 401);
  assert.equal((await request(page, '/auth/login', 'GET')).status, 405);
  assert.equal((await request(page, '/auth/login', 'POST', undefined, false)).status, 403);
  assert.equal((await fetch(web + '/auth/login', { method: 'POST', headers: { Origin: 'https://foreign.example', 'X-Kronos-Request': '1' } })).status, 403);

  step = 'state inválido e registro real';
  await request(page, '/auth/login', 'POST');
  await page.goto(web + '/auth/callback?code=fictitious&state=invalid');
  assert.match(page.url(), /auth=failed/);
  await context.addCookies([{ name: 'local-kronos-session', value: 'a'.repeat(43), url: web, httpOnly: true }]);
  await submitIdentity(page, first, true);

  step = 'onboarding real e criação única';
  await page.getByRole('button', { name: 'Começar agora' }).waitFor();
  if (evidenceEnabled) await capture(page, 'onboarding');
  const firstProfile = await request(page, '/bff/users/me', 'POST');
  assert.equal(firstProfile.status, 200);
  assert.equal(firstProfile.body.username, first);
  assert.match(firstProfile.cache, /no-store/);
  const firstCookie = (await context.cookies(web)).find(cookie => /kronos-session$/.test(cookie.name));
  assert.ok(firstCookie.httpOnly);
  assert.equal(firstCookie.sameSite, 'Lax');
  assert.notEqual(firstCookie.value, 'a'.repeat(43));

  await page.getByRole('button', { name: 'Começar agora' }).click();
  for (const option of ['Estudar', 'Esqueço tarefas e prazos', 'Simples e direto', '1 a 2 horas']) {
    await page.getByRole('button', { name: option, exact: true }).click();
    await page.getByRole('button', { name: 'Continuar' }).click();
  }
  const finish = page.getByRole('button', { name: 'Concluir configuração' });
  if (await finish.count()) await finish.click();
  const profile = await request(page, '/bff/users/me', 'POST');
  // Wait for the onboarding request and subsequent refresh.
  let onboarded = profile.body;
  for (let i = 0; !onboarded?.onboardedAt && i < 8; i++) {
    await delay(300);
    onboarded = (await request(page, '/bff/users/me', 'POST')).body;
  }
  assert.equal(onboarded.id, firstProfile.body.id);
  assert.ok(onboarded.onboardedAt);
  assert.ok(onboarded.preferences.mainObjective);

  if (evidenceEnabled) {
    const now = new Date();
    const seeds = await Promise.all([
      request(page, '/bff/tasks', 'POST', { title: 'Preparar resumo' }),
      request(page, '/bff/goals', 'POST', { title: 'Concluir revisão bibliográfica' }),
      request(page, '/bff/habits', 'POST', {
        name: 'Ler dez minutos', weekdays: [0, 1, 2, 3, 4, 5, 6], startDate: '2026-01-01',
      }),
    ]);
    assert.ok(seeds.every(result => result.status === 201));
    const finished = await request(page, "/bff/tasks", "POST", { title: "Ler referências" });
    assert.equal((await request(page, `/bff/tasks/${finished.body.id}/complete`, "PATCH", { completed: true })).status, 200);
    const event = await request(page, '/bff/events', 'POST', {
      title: 'Reunião com a orientadora',
      startsAt: new Date(now.getTime() + 900_000).toISOString(),
      endsAt: new Date(now.getTime() + 2_700_000).toISOString(),
    });
    assert.equal(event.status, 201);
    const nav = page.getByRole('navigation', { name: 'Navegação principal' });
    await nav.getByRole('button', { name: 'Tarefas', exact: true }).click();
    await nav.getByRole('button', { name: 'Início', exact: true }).click();
    await page.getByText('Reunião com a orientadora', { exact: true }).first().waitFor();
    await capture(page, 'dashboard');
    await captureCalendar(page);
    step = "capturas de interface";
    await captureScreens(page);
  }

  let releaseTask;
  if (process.env.KRONOS_TEST_RELEASE_JOURNEY === '1') {
    step = 'jornada local de atividades, agenda, Foco e XP';
    releaseTask = await runReleaseJourney(page, request);
  }

  step = 'reload, requisições protegidas e renovação simultânea';
  await page.route('**/bff/users/me', route => route.fulfill({ status: 503, json: { message: 'Temporary unavailable' } }));
  await page.reload();
  await page.getByRole('button', { name: 'Tentar novamente' }).waitFor();
  await page.unroute('**/bff/users/me');
  await page.getByRole('button', { name: 'Tentar novamente' }).click();
  await page.getByRole('button', { name: 'Perfil' }).waitFor();
  assert.equal((await request(page, '/bff/users/me', 'POST')).body.id, firstProfile.body.id);
  assert.equal((await request(page, '/bff/tasks', 'POST', { title: 'Synthetic task' }, false)).status, 403);
  assert.equal((await request(page, '/bff/tasks', 'PUT')).status, 405);
  assert.equal((await request(page, '/bff/whatsapp/webhook')).status, 404);
  assert.equal((await request(page, '/bff/https%3A%2F%2Fexample.invalid')).status, 404);
  const created = await request(page, '/bff/tasks', 'POST', { title: 'Synthetic task' });
  assert.equal(created.status, 201);
  const ownPath = `/bff/tasks/${created.body.id}`;
  assert.equal((await request(page, ownPath, 'PATCH', { title: 'Updated synthetic task' })).status, 200);
  assert.equal((await request(page, ownPath)).status, 200);
  step = 'renderizar mensagens de usuário e assistente sob a CSP';
  const conversation = randomUUID();
  const fixtureMessages = ['Usuário: <strong data-csp-fixture>texto</strong>',
    'Assistente: <em data-csp-fixture>resposta</em>'];
  await database.query(
    'INSERT INTO "AIConversation" (id, title, "userId", "updatedAt") VALUES ($1, $2, $3, now())',
    [conversation, 'Mensagens de teste CSP', firstProfile.body.id],
  );
  for (const [index, role] of ['USER', 'ASSISTANT'].entries()) {
    await database.query(
      'INSERT INTO "AIMessage" (id, role, content, "conversationId", "updatedAt") VALUES ($1, $2, $3, $4, now())',
      [randomUUID(), role, fixtureMessages[index], conversation],
    );
  }
  await page.getByRole('button', { name: 'IA', exact: true }).click();
  await page.getByRole('button', { name: 'Histórico de conversas' }).click();
  await page.getByRole('button', { name: 'Mensagens de teste CSP' }).click();
  for (const message of fixtureMessages) await page.getByText(message, { exact: true }).waitFor();
  assert.equal(await page.locator('[data-csp-fixture]').count(), 0);
  assert.match(initial.headers()['content-security-policy'], /script-src[^;]+strict-dynamic/);
  console.log('CSP Chromium: mensagens de usuário e assistente renderizadas como texto sob a política.');
  const originalExpiry = (await storedTokens(firstCookie)).expires;
  await delay(Math.max(0, originalExpiry * 1000 - Date.now() - 29000));
  const refreshCount = () => readFileSync(process.env.KRONOS_TEST_REFRESH_LOG, 'utf8').trim().split(/\s+/).filter(Boolean).length;
  const beforeRefresh = refreshCount();
  const renewal = await Promise.all(Array.from({ length: 5 }, () => request(page, '/bff/tasks')));
  assert.ok(renewal.every(result => result.status === 200 && /no-store/.test(result.cache)));
  const renewed = await storedTokens(firstCookie);
  assert.ok(renewed.expires > originalExpiry);
  assert.equal(refreshCount() - beforeRefresh, 1);
  console.log('OIDC Chromium: cinco requisições concorrentes, um refresh.');

  step = 'logout entre abas e login da mesma conta';
  const tab = await context.newPage();
  await tab.goto(web);
  await tab.getByRole('button', { name: 'Perfil' }).waitFor();
  await page.getByRole('button', { name: 'Perfil' }).click();
  await page.getByRole('button', { name: 'Sair da conta' }).click();
  await tab.getByRole('button', { name: 'Entrar', exact: true }).waitFor();
  const loggedOutAt = Date.now();
  const replay = await fetch(web + '/bff/tasks', { headers: { Cookie: `${firstCookie.name}=${firstCookie.value}` } });
  assert.equal(replay.status, 401);
  const residualWindow = (async () => {
    let lastAccepted;
    while (Date.now() < renewed.expires * 1000 + 5000) {
      const result = await fetch(process.env.KRONOS_API_URL + '/tasks', {
        headers: { Authorization: `Bearer ${renewed.access}` },
        signal: AbortSignal.timeout(3000),
      });
      if (result.status === 401) {
        assert.ok(lastAccepted !== undefined);
        console.log(`JWT pós-logout: último 200 em ${lastAccepted - loggedOutAt} ms; primeiro 401 em ${Date.now() - loggedOutAt} ms.`);
        return;
      }
      assert.equal(result.status, 200, `Resposta inesperada durante a medição residual: ${result.status}`);
      lastAccepted = Date.now();
      await delay(1500);
    }
    assert.fail('JWT did not expire within the observed window');
  })();
  residualWindow.catch(() => {});
  await submitIdentity(page, first, false);
  const relogin = await request(page, '/bff/users/me', 'POST');
  assert.equal(relogin.body.id, firstProfile.body.id);
  assert.ok(relogin.body.onboardedAt);
  if (releaseTask) {
    assert.equal((await request(page, `/bff/tasks/${releaseTask}`)).body.id, releaseTask);
    console.log('Jornada de release: atividades, agenda, Foco, XP e persistência após novo login aprovados.');
  }
  await page.getByRole('button', { name: 'Perfil' }).click();
  await page.getByRole('button', { name: 'Sair da conta' }).click();
  await page.getByRole('button', { name: 'Criar conta', exact: true }).waitFor();

  step = 'troca de conta e isolamento';
  await submitIdentity(page, second, true);
  const secondProfile = await request(page, '/bff/users/me', 'POST');
  assert.notEqual(secondProfile.body.id, firstProfile.body.id);
  assert.ok(!secondProfile.body.onboardedAt);
  assert.equal((await request(page, ownPath)).status, 404);
  assert.equal((await request(page, ownPath, 'PATCH', { title: 'Forbidden' })).status, 404);
  assert.equal((await request(page, ownPath, 'DELETE')).status, 404);
  assert.equal((await request(page, '/bff/tasks', 'POST', { title: 'Invalid', userId: firstProfile.body.id })).status, 400);

  step = 'expiração e inspeção de credenciais no navegador';
  const browserData = await page.evaluate(() => JSON.stringify({
    html: document.documentElement.innerHTML,
    local: { ...localStorage }, session: { ...sessionStorage },
  }));
  assert.ok(!jwt.test(browserData));
  assert.ok(!browserData.includes('refresh_token'));
  await Promise.all(observed);
  assert.equal(leakage, false);
  // Shorten only the absolute deadline of the isolated row; keep activity valid.
  const secondCookie = (await context.cookies(web)).find(cookie => cookie.name === firstCookie.name);
  await database.query(
    `UPDATE "WebSession" SET "absoluteUntil" = clock_timestamp() + interval '3 seconds',
      "idleUntil" = clock_timestamp() + interval '20 seconds' WHERE id = $1`,
    [digest(secondCookie.value)],
  );
  assert.equal((await request(page, '/bff/tasks')).status, 200);
  await delay(3200);
  assert.equal((await request(page, '/bff/tasks')).status, 401);
  console.log('OIDC Chromium: prazo absoluto encerra sessão ativa.');
  step = 'iniciar sessão independente para medir a inatividade';
  await context.clearCookies();
  await page.reload();
  await submitIdentity(page, second, false);
  await delay(24000);
  assert.equal((await request(page, '/bff/tasks')).status, 401);
  step = 'medir a janela residual do JWT após logout';
  await residualWindow;
  console.log('OIDC Chromium: cadastro, onboarding, persistência, renovação, logout, expiração e isolamento aprovados.');
} catch (error) {
  console.error(`Falha no navegador: ${step} (${error?.name ?? 'Error'}).`);
  const location = error?.stack?.match(/oidc-browser\.mjs:(\d+):(\d+)/);
  if (location) console.error(`Asserção na linha ${location[1]}.`);
  console.error(network.slice(-12).join(' | '));
  const buttons = await page.getByRole('button').allTextContents().catch(() => []);
  const markers = ['Criar conta', 'Entrar', 'Tentar novamente', 'Começar agora'];
  console.error('Controles:', markers.filter(marker => buttons.some(button => button.includes(marker))).join(', '));
  console.error('Na origem esperada:', new URL(page.url()).origin === web);
  process.exitCode = 1;
} finally {
  await browser.close();
  await database.end();
}
