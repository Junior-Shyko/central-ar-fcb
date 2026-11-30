import type { FastifyInstance } from "fastify";
import type { Banco } from "../db/conexao.js";
import { montarResumo } from "../db/consultas.js";
import { ErroHttp } from "../erros.js";

export function rotasResumo(app: FastifyInstance, db: Banco): void {
  app.get("/api/resumo", async () => {
    const resumo = montarResumo(db);
    if (!resumo) throw new ErroHttp(503, "O banco ainda não foi preparado. Rode: npm run seed");
    return resumo;
  });
}
