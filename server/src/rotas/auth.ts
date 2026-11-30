import bcrypt from "bcryptjs";
import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { criarLimite } from "../auth/limite.js";
import type { Sessoes } from "../auth/sessao.js";
import type { ConfigAuth } from "../env.js";
import { ErroHttp } from "../erros.js";

const entrada = z.object(
  {
    codigo: z
      .string({ error: "Digite o código de acesso." })
      .min(1, "Digite o código de acesso.")
      // O bcrypt ignora o que passa de 72 bytes.
      .refine((c) => !bcrypt.truncates(c), "Código incorreto"),
  },
  { error: "Digite o código de acesso." },
);

export function rotasAuth(
  app: FastifyInstance,
  auth: ConfigAuth | null,
  sessoes: Sessoes,
  agora: () => number,
): void {
  const limite = criarLimite(agora);

  app.post("/api/auth", async (req, resp) => {
    if (!auth) throw new ErroHttp(503, "A área administrativa não está configurada no servidor.");
    const { codigo } = entrada.parse(req.body);

    const tentativa = limite.tentar(req.ip);
    if (!tentativa.liberada) {
      const segundos = Math.ceil(tentativa.esperarMs / 1000);
      const minutos = Math.ceil(segundos / 60);
      resp.header("retry-after", segundos);
      throw new ErroHttp(
        429,
        `Muitas tentativas. Tente de novo em ${minutos} ${minutos === 1 ? "minuto" : "minutos"}.`,
      );
    }

    if (!(await bcrypt.compare(codigo, auth.hashCodigo))) {
      req.log.warn({ ip: req.ip }, "código de acesso incorreto");
      throw new ErroHttp(401, "Código incorreto");
    }

    tentativa.devolver();
    sessoes.abrir(resp);
    return { autenticado: true };
  });

  app.post("/api/logout", async (_req, resp) => {
    sessoes.encerrar(resp);
    return { autenticado: false };
  });

  app.get("/api/sessao", async (req) => ({ autenticado: sessoes.valida(req) }));
}
