import type { FastifyInstance } from "fastify";
import { z } from "zod";
import type { Banco } from "../db/conexao.js";
import { criarLancamento, excluirLancamento, listarLancamentos } from "../db/lancamentos.js";
import { hojeEmFortaleza } from "../dominio/datas.js";
import { corpo, data, inteiro, parametros, texto } from "./validacao.js";

const consulta = z.object({
  limite: z.coerce
    .number({ error: "Limite inválido." })
    .int("Limite inválido.")
    .min(1, "Limite inválido.")
    .max(500, "Limite inválido.")
    .default(20),
});

const exclusao = corpo({ excluidoPor: texto("Seu nome", 60) });

export function rotasLancamentos(app: FastifyInstance, db: Banco, agora: () => number): void {
  const novo = corpo({
    centralId: inteiro("Central", 1, 1_000_000),
    data: data("Data").refine(
      (d) => d <= hojeEmFortaleza(new Date(agora())),
      "Data: não pode ser no futuro.",
    ),
    pontos: inteiro("Pontos", -100_000, 100_000),
    avulsoCentavos: inteiro("Oferta avulsa", -100_000_000, 100_000_000),
    observacao: z
      .string({ error: "Observação inválida." })
      .trim()
      .max(300, "Observação: use no máximo 300 caracteres.")
      .default(""),
    lancadoPor: texto("Lançado por", 60),
  }).refine((l) => l.pontos !== 0 || l.avulsoCentavos !== 0, "Informe pontos ou um valor de oferta.");

  app.get("/api/lancamentos", async (req) =>
    listarLancamentos(db, consulta.parse(req.query).limite),
  );

  app.post("/api/lancamentos", async (req, resp) => {
    const lancamento = criarLancamento(db, novo.parse(req.body), new Date(agora()));
    resp.code(201);
    return lancamento;
  });

  app.delete("/api/lancamentos/:id", async (req) => {
    const { id } = parametros.parse(req.params);
    const { excluidoPor } = exclusao.parse(req.body);
    return excluirLancamento(db, id, excluidoPor, new Date(agora()));
  });
}
