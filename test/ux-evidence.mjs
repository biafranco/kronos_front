import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';

const output = process.env.KRONOS_UX_EVIDENCE;
export const evidenceEnabled = Boolean(output);

const auditAll = process.env.KRONOS_UX_FULL === '1';
const auditScreens = new Set(['dashboard', 'calendario-mes', 'tarefas', 'guia']);
async function auditAccessibility(page, name, dir) {
  const require = createRequire(import.meta.url);
  const config = createRequire(require.resolve('eslint-config-next'));
  const a11y = createRequire(config.resolve('eslint-plugin-jsx-a11y'));
  const axe = await readFile(a11y.resolve('axe-core/axe.min.js'), 'utf8');
  await page.evaluate(axe);
  const findings = await page.evaluate(async () => {
    const { violations, incomplete } = await window.axe.run({
      runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] },
    });
    return {
      violations: violations.map(rule => ({ rule: rule.id, impact: rule.impact, instances: rule.nodes.length, targets: rule.nodes.map(node => node.target) })),
      manualReview: incomplete.map(rule => rule.id),
    };
  });
  await writeFile(join(dir, `acessibilidade-${name}.json`), JSON.stringify(findings, null, 2) + '\n');
  console.log(`Axe Chromium: ${name}, ${findings.violations.length} regras com violações.`);
}

const widths = [320, 390, 768, 1024, 1440];
export async function capture(page, name, sizes = auditAll ? widths : [390, 1440]) {
  if (!output) return;
  const dir = resolve(output);
  await mkdir(dir, { recursive: true });
  const previous = page.viewportSize();
  try {
    for (const width of sizes) {
      await page.setViewportSize({ width, height: width < 768 ? 844 : 980 });
      await page.locator('body').evaluate(element => document.fonts.ready.then(() => element.getBoundingClientRect().width));
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), 'horizontal document overflow');
      await page.screenshot({ path: join(dir, `${name}-${width}.png`), animations: 'disabled' });
    }
    if (auditAll || auditScreens.has(name)) await auditAccessibility(page, name, dir);
  } finally {
    if (previous) await page.setViewportSize(previous);
  }
}

export async function captureCalendar(page) {
  if (!output) return;
  await page.getByRole('navigation', { name: 'Navegação principal' }).getByRole('button', { name: 'Agenda', exact: true }).click();
  await page.getByRole('heading', { name: 'Calendário', exact: true }).waitFor();
  await page.getByText(/Agenda do dia/).waitFor();
  for (const [label, name] of [['Dia', 'dia'], ['Semana', 'semana'], ['Mês', 'mes']]) {
    const button = page.getByRole('button', { name: label, exact: true });
    await button.focus();
    await page.keyboard.press('Enter');
    assert.equal(await button.getAttribute('aria-pressed'), 'true');
    await capture(page, `calendario-${name}`, widths);
  }
  const detail = page.getByText('Reunião com a orientadora', { exact: true }).last().locator('..').locator('summary');
  await detail.focus();
  await page.keyboard.press('Enter');
  await page.getByRole('button', { name: 'Editar evento' }).first().waitFor();
  await page.keyboard.press('Enter');
  const add = page.getByRole('button', { name: 'Adicionar atividade', exact: true }).first();
  await add.click();
  await page.getByRole('dialog', { name: 'Adicionar à agenda' }).waitFor();
  if (auditAll) {
    for (let iteration = 0; iteration < 12; iteration++) {
      await page.keyboard.press('Tab');
      assert.ok(await page.evaluate(() => document.activeElement?.closest('dialog[open]')), 'modal keyboard focus escaped');
    }
  }
  await page.keyboard.press('Escape');
  await page.getByRole('dialog').waitFor({ state: 'hidden' });
  assert.equal(await add.evaluate(element => element === document.activeElement), true);
  await page.getByRole('button', { name: 'Início', exact: true }).click();
}

export async function captureScreens(page) {
  const nav = page.getByRole('navigation', { name: 'Navegação principal' });
  const open = name => nav.getByRole('button', { name, exact: true }).click();
  const button = name => page.getByRole('button', { name, exact: true });
  const profile = async name => {
    await open('Início');
    await open('Perfil');
    await page.getByRole('button', { name: new RegExp('^' + name) }).click();
  };
  const captures = [
    ['tarefas', async () => { await open('Tarefas'); await button('Ações de Preparar resumo').waitFor(); }],
    ['historico-concluidas', async () => { await open('Tarefas'); await button('Histórico').click(); await page.getByRole('heading', { name: 'Ler referências' }).waitFor(); }],
    ['metas', async () => { await open('Metas'); await page.getByText('Concluir revisão bibliográfica', { exact: true }).waitFor(); }],
    ['habitos', async () => { await open('Metas'); await button('Hábitos').click(); await page.getByText('Ler dez minutos', { exact: true }).waitFor(); }],
    ['foco', async () => { await profile('Modo Foco'); await page.getByRole('heading', { name: /Sessão de foco livre/ }).waitFor(); }],
    ['assistente-ia', async () => { await profile('Assistente IA'); await button('WhatsApp').waitFor(); }],
    ['whatsapp', async () => { await profile('WhatsApp'); await button('WhatsApp').click(); await page.getByText('Nenhuma mensagem no histórico.').waitFor(); }],
    ['gamificacao', async () => { await profile('Conquistas'); await button('Hábitos').waitFor(); }],
    ['amigos', async () => { await profile('Social'); await button('Amigos').click(); }],
    ['grupos', async () => { await profile('Social'); await button('Grupos').click(); }],
    ['competicoes', async () => { await profile('Social'); await button('Competições').click(); }],
    ['configuracoes', async () => { await profile('Configurações'); await page.getByRole('heading', { name: 'Privacidade' }).waitFor(); }],
    ['guia', async () => { await profile('Guia do Kronos'); await page.getByRole('heading', { name: 'Guia do Kronos' }).waitFor(); }],
  ];
  for (const [name, prepare] of captures) {
    console.log(`Captura Chromium: ${name}`);
    await prepare();
    await capture(page, name);
    if (name === 'tarefas') {
      const menu = button('Ações de Preparar resumo');
      await menu.focus();
      await page.keyboard.press('Enter');
      await page.getByRole('menuitem', { name: 'Editar' }).waitFor();
      await page.keyboard.press('Escape');
      await page.getByRole('menu').waitFor({ state: 'hidden' });
    }
  }
  await open('Início');
}
