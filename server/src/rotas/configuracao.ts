import type { FastifyInstance } from "fastify";
import type { Banco } from "../db/conexao.js";
import { atualizarCentral, atualizarConfig } from "../db/configuracao.js";
import { corpo, data, inteiro, parametros, texto } from "./validacao.js";

const central = corpo({
  nome: texto("Nome da central", 60),
  metaCentavos: inteiro("Meta", 1, 1_000_000_000),
  valorPontoCentavos: inteiro("Valor do ponto", 1, 10_000_000),
  prestacaoContas: data("Prestação de contas").nullable(),
  sorteio: data("Sorteio").nullable(),
});

const config = corpo({
  centralAtualId: inteiro("Meta atual", 1, 1_000_000),
  prazoGeral: texto("Prazo geral", 30),
});

export function rotasConfiguracao(app: FastifyInstance, db: Banco, agora: () => number): void {
  app.put("/api/centrais/:id", async (req) => {
    const { id } = parametros.parse(req.params);
    return atualizarCentral(db, id, central.parse(req.body), new Date(agora()));
  });

  app.put("/api/config", async (req) =>
    atualizarConfig(db, config.parse(req.body), new Date(agora())),
  );
}
