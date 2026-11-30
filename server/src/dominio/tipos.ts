// Tipos compartilhados com o frontend. Este arquivo não pode depender de nada do Node.

export interface Central {
  id: number;
  ordem: number;
  nome: string;
  metaCentavos: number;
  valorPontoCentavos: number;
  /** AAAA-MM-DD */
  prestacaoContas: string | null;
  /** AAAA-MM-DD */
  sorteio: string | null;
}

export interface Soma {
  pontos: number;
  avulsoCentavos: number;
}

export interface SomaDiaria extends Soma {
  centralId: number;
  data: string;
}

export interface Configuracao {
  centralAtualId: number;
  prazoGeral: string;
  /** ISO 8601 em UTC */
  atualizadoEm: string;
}

export type StatusCentral = "concluida" | "andamento" | "proxima";

export interface CentralResumo extends Central, Soma {
  rifaCentavos: number;
  arrecadadoCentavos: number;
  faltaCentavos: number;
  pontosFaltam: number;
  /** 0 a 100 */
  percentual: number;
  status: StatusCentral;
}

export interface Totais {
  metaCentavos: number;
  arrecadadoCentavos: number;
  faltaCentavos: number;
  /** 0 a 100 */
  percentual: number;
}

export interface PontoHistorico {
  data: string;
  totalCentavos: number;
}

export interface Resumo extends Configuracao {
  totais: Totais;
  centrais: CentralResumo[];
  historico: PontoHistorico[];
}

export interface Lancamento extends Soma {
  id: number;
  centralId: number;
  data: string;
  observacao: string;
  lancadoPor: string;
  criadoEm: string;
  excluidoEm: string | null;
  excluidoPor: string | null;
}
