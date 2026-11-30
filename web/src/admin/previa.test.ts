import { describe, expect, it } from "vitest";
import { lerDelta } from "./previa";

describe("valores do lançamento", () => {
  it("trata campos vazios, correções e erros de digitação", () => {
    expect(lerDelta("", "50,00", false)).toEqual({ pontos: 0, avulsoCentavos: 5_000 });
    expect(lerDelta("3", "", true)).toEqual({ pontos: -3, avulsoCentavos: 0 });
    expect(lerDelta("-3", "-1", true)).toEqual({ pontos: -3, avulsoCentavos: -100 });
    expect(lerDelta("-3", "", false)).toEqual({ pontos: -3, avulsoCentavos: 0 });
    expect(lerDelta("1,5", "", false)).toMatch(/Pontos/);
    expect(lerDelta("", "dez", false)).toMatch(/Oferta/);
  });
});
