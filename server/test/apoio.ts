import bcrypt from "bcryptjs";
import type { FastifyInstance } from "fastify";
import { criarApp, type OpcoesApp } from "../src/app.js";
import { abrirBanco } from "../src/db/conexao.js";
import { semear } from "../src/db/seed.js";
import type { ConfigAuth } from "../src/env.js";

export const CODIGO = "codigo-de-teste";
export const AUTH: ConfigAuth = {
  hashCodigo: bcrypt.hashSync(CODIGO, 4),
  segredoSessao: "segredo-apenas-para-os-testes-0123456789",
};

/** App completo sobre um banco em memória, com relógio controlável. */
export async function montar(opcoes: Partial<OpcoesApp> = {}) {
  const db = abrirBanco(":memory:");
  semear(db);
  const relogio = { agora: Date.parse("2026-11-30T15:00:00Z") };
  const app = await criarApp({ db, auth: AUTH, agora: () => relogio.agora, ...opcoes });
  return { app, db, relogio };
}

export function entrar(
  app: FastifyInstance,
  codigo: string = CODIGO,
  ip = "10.0.0.1",
  headers: Record<string, string> = {},
) {
  return app.inject({ method: "POST", url: "/api/auth", payload: { codigo }, remoteAddress: ip, headers });
}

/** Faz login e devolve o cabeçalho Cookie para as próximas chamadas. */
export async function sessao(app: FastifyInstance): Promise<{ cookie: string }> {
  const resposta = await entrar(app);
  const cookie = resposta.cookies.find((c) => c.name === "sessao")!;
  return { cookie: `sessao=${encodeURIComponent(cookie.value)}` };
}
