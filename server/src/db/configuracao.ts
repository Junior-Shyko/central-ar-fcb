import type { Central, Configuracao } from "../dominio/tipos.js";
import { ErroHttp } from "../erros.js";
import type { Banco } from "./conexao.js";
import { buscarCentral, lerConfig, marcarAtualizacao } from "./consultas.js";

export type DadosCentral = Omit<Central, "id" | "ordem">;
export type DadosConfig = Omit<Configuracao, "atualizadoEm">;

export function atualizarCentral(db: Banco, id: number, dados: DadosCentral, agora: Date): Central {
  return db
    .transaction(() => {
      const { changes } = db
        .prepare(
          `UPDATE centrais
              SET nome = @nome,
                  meta_centavos = @metaCentavos,
                  valor_ponto_centavos = @valorPontoCentavos,
                  prestacao_contas = @prestacaoContas,
                  sorteio = @sorteio
            WHERE id = @id`,
        )
        .run({ ...dados, id });
      if (changes === 0) throw new ErroHttp(404, "Central não encontrada.");
      marcarAtualizacao(db, agora);
      return buscarCentral(db, id)!;
    })
    .immediate();
}

export function atualizarConfig(db: Banco, dados: DadosConfig, agora: Date): Configuracao {
  return db
    .transaction(() => {
      if (!buscarCentral(db, dados.centralAtualId)) throw new ErroHttp(400, "Central não encontrada.");
      db.prepare(
        "UPDATE config SET central_atual_id = @centralAtualId, prazo_geral = @prazoGeral WHERE id = 1",
      ).run(dados);
      marcarAtualizacao(db, agora);
      return lerConfig(db)!;
    })
    .immediate();
}
