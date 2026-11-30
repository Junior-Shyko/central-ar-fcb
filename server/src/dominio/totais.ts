// Cálculo dos totais, usado pela API e pela prévia do painel administrativo.
// Só aritmética de inteiros em centavos; este arquivo não pode depender de nada do Node.
import type {
  Central,
  CentralResumo,
  PontoHistorico,
  Soma,
  SomaDiaria,
  StatusCentral,
  Totais,
} from "./tipos.js";

export function percentual(parte: number, todo: number): number {
  if (todo <= 0) return 0;
  return Math.min(100, Math.max(0, (parte / todo) * 100));
}

export function arrecadado(central: Central, soma: Soma): number {
  return soma.pontos * central.valorPontoCentavos + soma.avulsoCentavos;
}

export function calcularCentral(central: Central, soma: Soma, centralAtualId: number): CentralResumo {
  const total = arrecadado(central, soma);
  const falta = Math.max(0, central.metaCentavos - total);
  let status: StatusCentral = central.id === centralAtualId ? "andamento" : "proxima";
  // "Concluída" depende só de ter atingido a meta.
  if (total >= central.metaCentavos) status = "concluida";

  return {
    ...central,
    pontos: soma.pontos,
    avulsoCentavos: soma.avulsoCentavos,
    rifaCentavos: soma.pontos * central.valorPontoCentavos,
    arrecadadoCentavos: total,
    faltaCentavos: falta,
    pontosFaltam: Math.ceil(falta / central.valorPontoCentavos),
    percentual: percentual(total, central.metaCentavos),
    status,
  };
}

/** O excedente de uma central conta no total geral. */
export function calcularTotais(centrais: CentralResumo[]): Totais {
  const meta = centrais.reduce((s, c) => s + c.metaCentavos, 0);
  const total = centrais.reduce((s, c) => s + c.arrecadadoCentavos, 0);
  return {
    metaCentavos: meta,
    arrecadadoCentavos: total,
    faltaCentavos: Math.max(0, meta - total),
    percentual: percentual(total, meta),
  };
}

/** Total acumulado da campanha ao fim de cada dia que teve lançamento. */
export function calcularHistorico(centrais: Central[], somas: SomaDiaria[]): PontoHistorico[] {
  const valorPonto = new Map(centrais.map((c) => [c.id, c.valorPontoCentavos]));
  const porDia = new Map<string, number>();

  for (const s of somas) {
    const valor = valorPonto.get(s.centralId);
    if (valor === undefined) continue;
    porDia.set(s.data, (porDia.get(s.data) ?? 0) + s.pontos * valor + s.avulsoCentavos);
  }

  let acumulado = 0;
  return [...porDia.keys()].sort().map((data) => {
    acumulado += porDia.get(data)!;
    return { data, totalCentavos: acumulado };
  });
}
