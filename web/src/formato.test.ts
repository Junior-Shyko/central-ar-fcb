import { describe, expect, it } from "vitest";
import { brl, campoReais, dataHora, diaMes, lerReais, porcento } from "./formato";

describe("formatos em português", () => {
  it("reais, porcentagem e datas", () => {
    expect(brl(2_000_000)).toBe("R$ 20.000");
    expect(brl(1_050)).toBe("R$ 10,50");
    expect(porcento(1.5)).toBe("1,5%");
    expect(porcento(99.99)).toBe("99,9%");
    expect(porcento(100)).toBe("100%");
    expect(diaMes("2026-12-13")).toBe("13/12");
    expect(diaMes(null)).toBe("a definir");
    expect(dataHora("2026-12-01T02:05:00Z")).toBe("30/11 às 23:05");
  });

  it("lê valores digitados direto em centavos", () => {
    const casos: [string, number | null][] = [
      ["50", 5_000],
      ["50,5", 5_050],
      ["0,29", 29],
      ["1.234,56", 123_456],
      ["1.234", 123_400],
      ["12.50", 1_250],
      ["R$ 5.000,00", 500_000],
      ["-20", -2_000],
      ["0", 0],
      ["", null],
      ["abc", null],
      ["1,234", null],
      ["1,2,3", null],
      ["12.3456", null],
    ];
    for (const [texto, esperado] of casos) expect(lerReais(texto), texto).toBe(esperado);
    expect(lerReais(campoReais(123_456_789))).toBe(123_456_789);
  });
});
