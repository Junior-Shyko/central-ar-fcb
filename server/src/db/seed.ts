import type { Banco } from "./conexao.js";

const NOMES = ["Primeira", "Segunda", "Terceira", "Quarta", "Quinta"].map((n) => `${n} central de ar`);

/**
 * Dados iniciais da campanha. Não faz nada (e devolve false) se o banco já tiver dados,
 * para nunca sobrescrever lançamentos reais.
 */
export function semear(db: Banco): boolean {
  return db
    .transaction(() => {
      if (db.prepare("SELECT 1 FROM centrais LIMIT 1").get()) return false;

      const inserirCentral = db.prepare(`
        INSERT INTO centrais
          (id, ordem, nome, meta_centavos, valor_ponto_centavos, prestacao_contas, sorteio)
        VALUES (@ordem, @ordem, @nome, 500000, 1000, @prestacaoContas, @sorteio)
      `);
      NOMES.forEach((nome, i) => {
        inserirCentral.run({
          ordem: i + 1,
          nome,
          prestacaoContas: i === 0 ? "2026-12-13" : null,
          sorteio: i === 0 ? "2026-12-20" : null,
        });
      });

      db.prepare(
        `INSERT INTO config (id, central_atual_id, prazo_geral, atualizado_em)
         VALUES (1, 1, 'fevereiro', ?)`,
      ).run(new Date().toISOString());

      db.prepare(
        `INSERT INTO lancamentos (central_id, data, pontos, avulso_centavos, lancado_por)
         VALUES (1, '2026-11-30', 30, 0, 'Seed')`,
      ).run();

      return true;
    })
    .immediate();
}
