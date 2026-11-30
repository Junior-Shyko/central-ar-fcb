import type { Lancamento } from "../dominio/tipos.js";
import { ErroHttp } from "../erros.js";
import type { Banco } from "./conexao.js";
import { buscarCentral, marcarAtualizacao, somaDaCentral } from "./consultas.js";

const SELECT_LANCAMENTOS = `
  SELECT id,
         central_id      AS centralId,
         data, pontos,
         avulso_centavos AS avulsoCentavos,
         observacao,
         lancado_por     AS lancadoPor,
         criado_em       AS criadoEm,
         excluido_em     AS excluidoEm,
         excluido_por    AS excluidoPor
    FROM lancamentos`;

export type NovoLancamento = Pick<
  Lancamento,
  "centralId" | "data" | "pontos" | "avulsoCentavos" | "observacao" | "lancadoPor"
>;

/** Os mais recentes primeiro, incluindo os excluídos (marcados). */
export function listarLancamentos(db: Banco, limite: number): { itens: Lancamento[]; temMais: boolean } {
  const linhas = db
    .prepare(`${SELECT_LANCAMENTOS} ORDER BY criado_em DESC, id DESC LIMIT ?`)
    .all(limite + 1) as Lancamento[];
  return { itens: linhas.slice(0, limite), temMais: linhas.length > limite };
}

function buscarLancamento(db: Banco, id: number): Lancamento | undefined {
  return db.prepare(`${SELECT_LANCAMENTOS} WHERE id = ?`).get(id) as Lancamento | undefined;
}

/** Correções negativas e exclusões nunca podem deixar uma central abaixo de zero. */
function conferirSaldo(db: Banco, centralId: number): void {
  const { pontos, avulsoCentavos } = somaDaCentral(db, centralId);
  if (pontos < 0) {
    throw new ErroHttp(409, "Essa operação deixaria a central com pontos negativos.");
  }
  if (avulsoCentavos < 0) {
    throw new ErroHttp(409, "Essa operação deixaria a central com ofertas avulsas negativas.");
  }
}

export function criarLancamento(db: Banco, novo: NovoLancamento, agora: Date): Lancamento {
  return db
    .transaction(() => {
      if (!buscarCentral(db, novo.centralId)) throw new ErroHttp(400, "Central não encontrada.");
      const { lastInsertRowid } = db
        .prepare(
          `INSERT INTO lancamentos
             (central_id, data, pontos, avulso_centavos, observacao, lancado_por, criado_em)
           VALUES
             (@centralId, @data, @pontos, @avulsoCentavos, @observacao, @lancadoPor, @criadoEm)`,
        )
        .run({ ...novo, criadoEm: agora.toISOString() });
      conferirSaldo(db, novo.centralId);
      marcarAtualizacao(db, agora);
      return buscarLancamento(db, Number(lastInsertRowid))!;
    })
    .immediate();
}

/** Exclusão lógica: o registro fica no banco, com quem excluiu e quando. */
export function excluirLancamento(db: Banco, id: number, excluidoPor: string, agora: Date): Lancamento {
  return db
    .transaction(() => {
      const atual = buscarLancamento(db, id);
      if (!atual) throw new ErroHttp(404, "Lançamento não encontrado.");
      if (atual.excluidoEm) throw new ErroHttp(409, "Este lançamento já foi excluído.");
      db.prepare("UPDATE lancamentos SET excluido_em = ?, excluido_por = ? WHERE id = ?").run(
        agora.toISOString(),
        excluidoPor,
        id,
      );
      conferirSaldo(db, atual.centralId);
      marcarAtualizacao(db, agora);
      return buscarLancamento(db, id)!;
    })
    .immediate();
}
