import { describe, expect, it } from "vitest";
import type { Resumo } from "../../../server/src/dominio/tipos";
import { dadosRelatorio, montarSvg } from "./relatorio";

const central = (id: number, rifa: number, avulso: number) =>
  ({ id, rifaCentavos: rifa, avulsoCentavos: avulso }) as Resumo["centrais"][number];

describe("relatório em imagem", () => {
  const resumo = {
    atualizadoEm: "2026-12-01T02:05:00Z",
    totais: { metaCentavos: 8_000_000, arrecadadoCentavos: 2_000_000, faltaCentavos: 6_000_000, percentual: 25 },
    centrais: [central(1, 1_000_000, 300_000), central(2, 500_000, 200_000)],
  } as Resumo;

  it("soma rifa e avulso das centrais", () => {
    const d = dadosRelatorio(resumo);
    expect(d.rifaCentavos).toBe(1_500_000);
    expect(d.avulsoCentavos).toBe(500_000);
  });

  it("mostra os cinco itens em reais e porcentagem", () => {
    const svg = montarSvg(dadosRelatorio(resumo));
    for (const t of ["25%", "R$ 20.000", "R$ 60.000", "R$ 15.000", "R$ 5.000"]) expect(svg).toContain(t);
  });
});
