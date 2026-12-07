# Kronos — Frontend

[![CI](https://github.com/biafranco/kronos_front/actions/workflows/ci.yml/badge.svg?branch=master)](https://github.com/biafranco/kronos_front/actions/workflows/ci.yml)
[![Coverage](https://codecov.io/gh/biafranco/kronos_front/branch/master/graph/badge.svg)](https://codecov.io/gh/biafranco/kronos_front)
[![Quality Gate](https://sonarcloud.io/api/project_badges/measure?project=biafranco_kronos_front&metric=alert_status)](https://sonarcloud.io/summary/new_code?id=biafranco_kronos_front)

Aplicação web do Kronos, construída com Next.js, React, TypeScript e Tailwind CSS. Autenticação via Keycloak OIDC com Authorization Code e PKCE S256.

## Arquitetura e execução local

React usa `lib/api/client.ts` e o transporte web de mesma origem. Next.js processa OIDC e o proxy autorizado nas rotas `/auth/*` e `/bff/*`. Access e refresh tokens permanecem no servidor. O cookie opaco é HttpOnly. O navegador é redirecionado para o Keycloak durante cadastro e login.

Requisitos: Node `22.23.5` e pnpm `12.23.0`. Configure as variáveis server-side do `.env.example` para um ambiente autorizado e aplique as migrations apenas ao banco apropriado. `KRONOS_SESSION_KEY` aceita 32 bytes aleatórios em Base64, gerados por exemplo com `openssl rand -base64 32`. A configuração HTTP local aceita apenas loopback. Use os comandos abaixo para iniciar a interface.

```sh
pnpm install --frozen-lockfile
pnpm dev
```

O perfil web não é exportável estaticamente por depender de handlers, sessão e CSP com nonce. Um perfil Android deverá substituir os módulos de transporte e entrada OIDC, manter os componentes e contratos e empacotar uma exportação estática separada.

## Verificações

```bash
pnpm lint
pnpm typecheck
pnpm test
pnpm test:cov
pnpm build
```

Os testes não autenticam em Keycloak nem acessam APIs externas. `coverage/lcov.info` contém a cobertura real reportada pelo provider V8 do Vitest; o Codecov não aplica thresholds inventados. O Next build usa URLs locais/de exemplo em CI e compila os assets sem publicar a aplicação.

## CI/CD e release

GitHub Actions verifica pushes e PRs para `master` com instalação congelada, lint, tipagem, Vitest, LCOV e build. Codecov e SonarCloud usam secrets do repositório em execuções confiáveis. PRs externos e do Dependabot executam os checks locais; o gate completo roda em `master` e em cada promoção. O Sonar aguarda o Quality Gate. Acompanhe cobertura de código novo e de domínios críticos antes de elevar metas globais.

A promoção por CLI Vercel fica em GitHub Actions. Desative a implantação Git automática no projeto Vercel e configure `master` como branch principal. No ambiente GitHub `production`, restrinja a branch, exija reviewers, bloqueie autoaprovação quando houver segundo responsável e guarde `VERCEL_ORG_ID`, `VERCEL_PROJECT_ID` e `VERCEL_TOKEN`. Mantenha o token indisponível até configurar a aprovação. Se o plano ou a visibilidade do repositório impedir reviewers, deixe a promoção desabilitada até existir um mecanismo de aprovação equivalente.

Para promover, dispare o workflow em `master` e informe o SHA exato revisado. Após checks e aprovação, o job usa Node `22.23.5`, pnpm `12.23.0` e CLI Vercel fixada, busca o ambiente Production e publica a build com o metadado `kronosCommit`. Configure Node 22 no runtime Vercel, que controla seu próprio patch, e as variáveis privadas de API, sessão e Keycloak em Production. Revise o SHA e o deployment no painel. Para rollback aprovado, promova o deployment anterior conhecido pela plataforma e registre seu SHA. O plano Hobby e a disponibilidade de proteção de ambiente devem ser conferidos antes de ativar o release.

Versão SemVer inicial do pacote: `0.1.0`. Atualize o `version` e publique uma tag `vX.Y.Z` em um processo de release aprovado.
