import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import fastifyStatic from "@fastify/static";
import Fastify, { type FastifyError, type FastifyInstance } from "fastify";
import { ZodError } from "zod";
import { criarSessoes } from "./auth/sessao.js";
import type { Banco } from "./db/conexao.js";
import type { ConfigAuth } from "./env.js";
import { ErroHttp } from "./erros.js";
import { rotasAuth } from "./rotas/auth.js";
import { rotasConfiguracao } from "./rotas/configuracao.js";
import { rotasLancamentos } from "./rotas/lancamentos.js";
import { rotasResumo } from "./rotas/resumo.js";

export const PASTA_WEB = fileURLToPath(new URL("../../web/dist", import.meta.url));

export interface OpcoesApp {
  db: Banco;
  /** null desliga a área administrativa. */
  auth: ConfigAuth | null;
  /** Relógio em milissegundos; os testes substituem. */
  agora?: () => number;
  trustProxy?: false | string;
  /** Pasta com o build do React. Se não existir, só a API é servida. */
  pastaWeb?: string;
  logger?: boolean;
}

const CABECALHOS_SEGURANCA = {
  "x-content-type-options": "nosniff",
  "x-frame-options": "DENY",
  "referrer-policy": "no-referrer",
  "content-security-policy":
    "default-src 'self'; img-src 'self' data:; font-src 'self' data:; " +
    "style-src 'self' 'unsafe-inline'; object-src 'none'; base-uri 'none'; " +
    "frame-ancestors 'none'; form-action 'self'",
};

export async function criarApp(opcoes: OpcoesApp): Promise<FastifyInstance> {
  const app: FastifyInstance = Fastify({
    logger: opcoes.logger ?? false,
    trustProxy: opcoes.trustProxy ?? false,
    bodyLimit: 16 * 1024,
  });
  const temWeb = opcoes.pastaWeb !== undefined && existsSync(opcoes.pastaWeb);

  app.addHook("onSend", async (req, resp) => {
    resp.headers(CABECALHOS_SEGURANCA);
    if (req.url.startsWith("/api/")) resp.header("cache-control", "no-store");
    // Os arquivos em /assets têm hash no nome, então podem ficar em cache.
    else if (req.url.startsWith("/assets/") && resp.statusCode === 200) {
      resp.header("cache-control", "public, max-age=31536000, immutable");
    }
  });

  app.setErrorHandler((erro: FastifyError, req, resp) => {
    if (erro instanceof ZodError) {
      return resp.code(400).send({ erro: erro.issues[0]?.message ?? "Dados inválidos." });
    }
    if (erro instanceof ErroHttp) return resp.code(erro.status).send({ erro: erro.message });
    const status = erro.statusCode ?? 500;
    if (status >= 400 && status < 500) {
      return resp.code(status).send({ erro: "Requisição inválida." });
    }
    req.log.error(erro);
    return resp.code(500).send({ erro: "Erro no servidor. Tente de novo em instantes." });
  });

  const agora = opcoes.agora ?? Date.now;
  const sessoes = await criarSessoes(app, opcoes.auth, agora);

  rotasResumo(app, opcoes.db);
  rotasAuth(app, opcoes.auth, sessoes, agora);

  // Tudo o que é registrado aqui dentro exige sessão válida.
  await app.register(async (restrito) => {
    restrito.addHook("onRequest", sessoes.exigir);
    rotasLancamentos(restrito, opcoes.db, agora);
    rotasConfiguracao(restrito, opcoes.db, agora);
  });

  if (temWeb) await app.register(fastifyStatic, { root: opcoes.pastaWeb! });

  app.setNotFoundHandler((req, resp) => {
    const ehPagina = req.method === "GET" && !req.url.startsWith("/api") && !req.url.startsWith("/assets/");
    if (temWeb && ehPagina) return resp.sendFile("index.html");
    return resp.code(404).send({ erro: "Não encontrado." });
  });

  return app;
}
