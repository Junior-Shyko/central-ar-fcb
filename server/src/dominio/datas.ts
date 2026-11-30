// Datas no fuso da campanha. Usado também pelo frontend.

export const FUSO = "America/Fortaleza";

/** Data de hoje em Fortaleza, no formato AAAA-MM-DD. */
export function hojeEmFortaleza(agora: Date = new Date()): string {
  const partes = new Intl.DateTimeFormat("en-US", {
    timeZone: FUSO,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(agora);
  const parte = (tipo: Intl.DateTimeFormatPartTypes) => partes.find((p) => p.type === tipo)!.value;
  return `${parte("year")}-${parte("month")}-${parte("day")}`;
}

/** Aceita apenas AAAA-MM-DD de uma data que existe no calendário. */
export function dataValida(texto: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(texto)) return false;
  const d = new Date(`${texto}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === texto;
}
