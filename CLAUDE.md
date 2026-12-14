# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

Campaign site "Projeto Climatização: Propósito do Ar" (church fundraising for 5 air conditioners, R$ 25.000). Public progress page + code-protected admin area. Code, comments, UI text and docs are in Brazilian Portuguese; keep that convention. See [README.md](README.md) for deploy (Docker + nginx-proxy) and admin-code setup.

## Commands

npm workspaces (`server`, `web`); run everything from the repo root. Node >= 22.12. Use `npm install --ignore-scripts` on machines without Python (better-sqlite3 ships prebuilt).

- `npm run dev` — API (tsx watch) + Vite together
- `npm run build` — builds `web` then `server` (server serves `web/dist` in production)
- `npm start` — runs `server/dist/index.js`
- `npm run seed` — populates an empty DB only (no-op if data exists)
- `npm run gerar-hash` — generates `ADMIN_CODE_HASH` for `.env`
- `npm run backup` — SQLite backup script
- `npm test` / `npm run typecheck` — all workspaces (vitest, tsc)
- Single test: `npm test -w server -- test/totais.test.ts` (or `-w web -- src/formato.test.ts`); filter by name with `-t "<name>"`

## Architecture

**server/** (Fastify 5 + better-sqlite3 + zod, ESM):
- [server/src/app.ts](server/src/app.ts) `criarApp(opcoes)` is a factory taking the DB, auth config and a clock (`agora`), so tests inject both. Public routes (`/api/resumo`, `/api/auth`, ...) are registered first; admin routes are registered in a nested plugin with an `onRequest` hook that requires a valid session. It also sets security headers/CSP and serves the built web app when `pastaWeb` exists.
- `auth: null` disables the admin area (happens when `ADMIN_CODE_HASH`/`SESSION_SECRET` are missing). Sessions are signed cookies (`Secure`, 12h); login attempts are rate-limited in memory per IP (so `TRUST_PROXY` matters behind a proxy; single instance only).
- `db/` holds SQL access (`consultas.ts`, `lancamentos.ts`, `configuracao.ts`); `dominio/` holds pure logic (`totais.ts` computes totals/status, `datas.ts`, `tipos.ts`); `rotas/` holds route handlers with zod validation. Errors: throw `ErroHttp(status, msg)`; zod errors map to 400 in the global handler.
- Schema in `server/migrations/001_inicial.sql`.

**web/** (React 19 + Vite): `publico/` is the public page, `admin/` the code-protected panel, `api.ts` the fetch client. Vite dev proxies to the API.

## Domain rules that span files

- Money is stored in **cents**. A central's raised amount = points × point value + loose offerings (`avulso`).
- Totals and the evolution chart are always derived from `lancamentos`; nothing is stored as a running total. Changing a central's point value retroactively recalculates points already sold.
- A central is "Concluída" only when it reaches its goal; the current goal is changed only manually in the admin. Overflow beyond a goal still counts in the overall total.
- Deletion is **logical** (`excluido_em`/`excluido_por`); deleted rows show struck through in admin and are excluded from totals. Corrections/deletions that would leave a central with negative points or amounts are rejected with 409 (`conferirSaldo`).
- "Lançado por" is free text (the admin code is shared), not a trustworthy identity.

## Deployment notes

Single container ([Dockerfile](Dockerfile), [docker-compose.yml](docker-compose.yml)) serves API + static web; image `listados/proposito-do-ar`; SQLite lives on a volume (never `docker compose down -v`). `environment` in compose overrides `.env`; changing `.env` requires `docker compose up -d --no-build` (not `restart`).
