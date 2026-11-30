import { calcularCentral, calcularHistorico, calcularTotais } from "../dominio/totais.js";
import type { Central, Configuracao, Resumo, Soma, SomaDiaria } from "../dominio/tipos.js";
import type { Banco } from "./conexao.js";

const SELECT_CENTRAIS = `
  SELECT id, ordem, nome,
         meta_centavos        AS metaCentavos,
         valor_ponto_centavos AS valorPontoCentavos,
         prestacao_contas     AS prestacaoContas,
         sorteio
    FROM centrais`;

export function listarCentrais(db: Banco): Central[] {
  return db.prepare(`${SELECT_CENTRAIS} ORDER BY ordem`).all() as Central[];
}

export function buscarCentral(db: Banco, id: number): Central | undefined {
  return db.prepare(`${SELECT_CENTRAIS} WHERE id = ?`).get(id) as Central | undefined;
}

export function lerConfig(db: Banco): Configuracao | undefined {
  return db
    .prepare(
      `SELECT central_atual_id AS centralAtualId,
              prazo_geral      AS prazoGeral,
              atualizado_em    AS atualizadoEm
         FROM config WHERE id = 1`,
    )
    .get() as Configuracao | undefined;
}

export function somaDaCentral(db: Banco, centralId: number): Soma {
  return db
    .prepare(
      `SELECT COALESCE(SUM(pontos), 0)          AS pontos,
              COALESCE(SUM(avulso_centavos), 0) AS avulsoCentavos
         FROM lancamentos
        WHERE central_id = ? AND excluido_em IS NULL`,
    )
    .get(centralId) as Soma;
}

function somasDiarias(db: Banco): SomaDiaria[] {
  return db
    .prepare(
      `SELECT central_id AS centralId, data,
              SUM(pontos)          AS pontos,
              SUM(avulso_centavos) AS avulsoCentavos
         FROM lancamentos
        WHERE excluido_em IS NULL
        GROUP BY central_id, data`,
    )
    .all() as SomaDiaria[];
}

/** Tudo o que a página pública precisa. null se o banco ainda não foi semeado. */
export function montarResumo(db: Banco): Resumo | null {
  // Transação: todas as leituras enxergam o mesmo estado do banco.
  return db.transaction((): Resumo | null => {
    const config = lerConfig(db);
    if (!config) return null;
    const centrais = listarCentrais(db);
    const calculadas = centrais.map((c) =>
      calcularCentral(c, somaDaCentral(db, c.id), config.centralAtualId),
    );
    return {
      ...config,
      totais: calcularTotais(calculadas),
      centrais: calculadas,
      historico: calcularHistorico(centrais, somasDiarias(db)),
    };
  })();
}

/** Chamada por toda escrita, dentro da mesma transação. */
export function marcarAtualizacao(db: Banco, agora: Date): void {
  db.prepare("UPDATE config SET atualizado_em = ? WHERE id = 1").run(agora.toISOString());
}
