import { createHmac } from "node:crypto";
import fastifyCookie from "@fastify/cookie";
import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import type { ConfigAuth } from "../env.js";
import { ErroHttp } from "../erros.js";

export const NOME_COOKIE = "sessao";
export const DURACAO_SESSAO_S = 12 * 60 * 60;

const OPCOES_COOKIE = { path: "/", httpOnly: true, secure: true, sameSite: "strict" } as const;

export async function criarSessoes(app: FastifyInstance, auth: ConfigAuth | null, agora: () => number) {
  // A chave depende também do hash do código: trocar o código encerra as sessões abertas.
  const secret = auth
    ? createHmac("sha256", auth.segredoSessao).update(auth.hashCodigo).digest("base64")
    : undefined;
  await app.register(fastifyCookie, secret ? { secret } : {});

  /** O cookie guarda só o instante em que expira, assinado pelo servidor. */
  function valida(req: FastifyRequest): boolean {
    const cru = req.cookies[NOME_COOKIE];
    if (!auth || !cru) return false;
    const { valid, value } = req.unsignCookie(cru);
    return valid && Number(value) > agora();
  }

  return {
    valida,
    abrir(resp: FastifyReply): void {
      resp.setCookie(NOME_COOKIE, String(agora() + DURACAO_SESSAO_S * 1000), {
        ...OPCOES_COOKIE,
        maxAge: DURACAO_SESSAO_S,
        signed: true,
      });
    },
    encerrar(resp: FastifyReply): void {
      resp.clearCookie(NOME_COOKIE, OPCOES_COOKIE);
    },
    /** Hook que barra a requisição antes mesmo de ler o corpo. */
    exigir: async (req: FastifyRequest): Promise<void> => {
      if (!valida(req)) {
        throw new ErroHttp(401, "Sua sessão expirou. Entre novamente com o código.");
      }
    },
  };
}

export type Sessoes = Awaited<ReturnType<typeof criarSessoes>>;
