import { FUSO } from "../../server/src/dominio/datas";

/** R$ 20.000 · R$ 10,50 (centavos só aparecem quando existem). */
export function brl(centavos: number): string {
  const casas = centavos % 100 === 0 ? 0 : 2;
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
    minimumFractionDigits: casas,
    maximumFractionDigits: casas,
  })
    .format(centavos / 100)
    .replace(/ /g, " ");
}

/** Uma casa decimal, sempre arredondando para baixo: 100% só quando a meta é atingida. */
export function porcento(valor: number): string {
  const truncado = Math.floor(valor * 10 + 1e-7) / 10;
  return `${truncado.toLocaleString("pt-BR", { maximumFractionDigits: 1 })}%`;
}

export function inteiro(valor: number): string {
  return valor.toLocaleString("pt-BR");
}

/** AAAA-MM-DD → dd/mm */
export function diaMes(iso: string | null): string {
  if (!iso) return "a definir";
  const [, mes, dia] = iso.split("-");
  return `${dia}/${mes}`;
}

/** Instante ISO → "30/11 às 14:42" no fuso de Fortaleza. */
export function dataHora(iso: string): string {
  const quando = new Date(iso);
  const dia = quando.toLocaleDateString("pt-BR", { timeZone: FUSO, day: "2-digit", month: "2-digit" });
  const hora = quando.toLocaleTimeString("pt-BR", { timeZone: FUSO, hour: "2-digit", minute: "2-digit" });
  return `${dia} às ${hora}`;
}

/**
 * Converte o que foi digitado em reais para centavos, sem passar por ponto flutuante.
 * Aceita "1.234,56", "1234,5", "1.234", "12.50" e sinal de menos. Devolve null se não entender.
 */
export function lerReais(texto: string): number | null {
  let t = texto.replace(/R\$|\s/g, "");
  const sinal = t.startsWith("-") ? -1 : 1;
  if (sinal < 0) t = t.slice(1);

  const partes =
    /^(\d{1,3}(?:\.\d{3})+|\d+)(?:,(\d{1,2}))?$/.exec(t) ??
    // Ponto como separador decimal, comum em alguns teclados.
    /^(\d+)\.(\d{1,2})$/.exec(t);
  if (!partes) return null;

  const reais = Number(partes[1]!.replace(/\./g, ""));
  const centavos = Number((partes[2] ?? "").padEnd(2, "0"));
  const total = reais * 100 + centavos;
  return Number.isSafeInteger(total) ? (total === 0 ? 0 : sinal * total) : null;
}

/** Centavos → texto para preencher um campo: "5.000,00" */
export function campoReais(centavos: number): string {
  return (centavos / 100).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}
