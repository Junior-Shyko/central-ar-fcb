import { describe, expect, it } from "vitest";
import { atualizarCentral } from "../src/db/configuracao.js";
import { abrirBanco } from "../src/db/conexao.js";
import { listarCentrais, montarResumo } from "../src/db/consultas.js";
import { criarLancamento, excluirLancamento, type NovoLancamento } from "../src/db/lancamentos.js";
import { semear } from "../src/db/seed.js";
import { dataValida, hojeEmFortaleza } from "../src/dominio/datas.js";
import { calcularCentral, calcularHistorico, calcularTotais } from "../src/dominio/totais.js";
import type { Central } from "../src/dominio/tipos.js";

const central: Central = {
  id: 1,
  ordem: 1,
  nome: "Primeira",
  metaCentavos: 500_000,
  valorPontoCentavos: 1_000,
  prestacaoContas: null,
  sorteio: null,
};
const soma = (pontos: number, avulsoCentavos = 0) => ({ pontos, avulsoCentavos });

describe("cálculo de uma central", () => {
  it("arrecadado = pontos × valor do ponto + avulsos", () => {
    const c = calcularCentral(central, soma(36, 46_000), 1);
    expect(c.rifaCentavos).toBe(36_000);
    expect(c.arrecadadoCentavos).toBe(82_000);
    expect(c.faltaCentavos).toBe(418_000);
    expect(c.pontosFaltam).toBe(418);
    expect(c.percentual).toBeCloseTo(16.4);
  });

  it("arredonda para cima os pontos que faltam", () => {
    expect(calcularCentral(central, soma(0, 499_001), 1).pontosFaltam).toBe(1);
    expect(calcularCentral(central, soma(30, 5), 1).pontosFaltam).toBe(470);
  });

  it("só é concluída quando atinge a meta, mesmo que não seja a atual", () => {
    expect(calcularCentral(central, soma(499, 999), 1).status).toBe("andamento");
    expect(calcularCentral(central, soma(500), 1).status).toBe("concluida");
    expect(calcularCentral(central, soma(500), 2).status).toBe("concluida");
    // Anterior à atual, mas sem atingir a meta
    expect(calcularCentral(central, soma(100), 2).status).toBe("proxima");
  });

  it("não passa de 100% nem fica com falta negativa", () => {
    const c = calcularCentral(central, soma(600), 1);
    expect(c.percentual).toBe(100);
    expect(c.faltaCentavos).toBe(0);
    expect(c.pontosFaltam).toBe(0);
  });
});

describe("totais e histórico", () => {
  const cinco = [1, 2, 3, 4, 5].map((id) => ({ ...central, id, ordem: id }));

  it("conta o excedente de uma central no total geral", () => {
    const totais = calcularTotais(
      cinco.map((c) => calcularCentral(c, soma(c.id === 1 ? 600 : 0), 2)),
    );
    expect(totais).toEqual({
      metaCentavos: 2_500_000,
      arrecadadoCentavos: 600_000,
      faltaCentavos: 1_900_000,
      percentual: 24,
    });
  });

  it("acumula por dia, em ordem de data, somando centrais com valores de ponto diferentes", () => {
    const centrais = [central, { ...central, id: 2, ordem: 2, valorPontoCentavos: 2_000 }];
    expect(
      calcularHistorico(centrais, [
        { centralId: 1, data: "2026-12-02", ...soma(1, 50) },
        { centralId: 1, data: "2026-11-30", ...soma(30) },
        { centralId: 2, data: "2026-12-02", ...soma(3) },
        { centralId: 1, data: "2026-12-05", ...soma(-1) },
      ]),
    ).toEqual([
      { data: "2026-11-30", totalCentavos: 30_000 },
      { data: "2026-12-02", totalCentavos: 37_050 },
      { data: "2026-12-05", totalCentavos: 36_050 },
    ]);
  });
});

describe("totais calculados a partir do banco", () => {
  const agora = new Date("2026-11-30T15:00:00Z");
  const novo = (dados: Partial<NovoLancamento>): NovoLancamento => ({
    centralId: 1,
    data: "2026-11-30",
    pontos: 0,
    avulsoCentavos: 0,
    observacao: "",
    lancadoPor: "Teste",
    ...dados,
  });
  const banco = () => {
    const db = abrirBanco(":memory:");
    semear(db);
    return db;
  };

  it("o seed começa em R$ 300 de R$ 25.000", () => {
    const resumo = montarResumo(banco())!;
    expect(resumo.totais.arrecadadoCentavos).toBe(30_000);
    expect(resumo.totais.metaCentavos).toBe(2_500_000);
    expect(resumo.totais.percentual).toBe(1.2);
    expect(resumo.centrais[0]).toMatchObject({
      pontos: 30,
      prestacaoContas: "2026-12-13",
      sorteio: "2026-12-20",
      status: "andamento",
    });
    expect(resumo.prazoGeral).toBe("fevereiro");
    expect(resumo.historico).toEqual([{ data: "2026-11-30", totalCentavos: 30_000 }]);
  });

  it("o seed não repete lançamentos se rodar de novo", () => {
    const db = banco();
    expect(semear(db)).toBe(false);
    expect(montarResumo(db)!.totais.arrecadadoCentavos).toBe(30_000);
  });

  it("soma correções negativas", () => {
    const db = banco();
    criarLancamento(db, novo({ pontos: -5, avulsoCentavos: 10_000 }), agora);
    expect(montarResumo(db)!.centrais[0]).toMatchObject({ pontos: 25, arrecadadoCentavos: 35_000 });
  });

  it("ignora lançamentos excluídos, mas mantém o registro", () => {
    const db = banco();
    const { id } = criarLancamento(db, novo({ avulsoCentavos: 46_000 }), agora);
    excluirLancamento(db, id, "Ana", agora);

    const resumo = montarResumo(db)!;
    expect(resumo.totais.arrecadadoCentavos).toBe(30_000);
    expect(resumo.historico).toEqual([{ data: "2026-11-30", totalCentavos: 30_000 }]);
    expect(db.prepare("SELECT excluido_por, excluido_em FROM lancamentos WHERE id = ?").get(id)).toEqual({
      excluido_por: "Ana",
      excluido_em: agora.toISOString(),
    });
  });

  it("recusa o que deixaria uma central negativa, sem gravar nada", () => {
    const db = banco();
    expect(() => criarLancamento(db, novo({ pontos: -31 }), agora)).toThrow(/pontos negativos/);
    expect(() => criarLancamento(db, novo({ avulsoCentavos: -1 }), agora)).toThrow(/avulsas negativas/);

    // Excluir a entrada que sustenta uma correção também é recusado.
    criarLancamento(db, novo({ pontos: -10 }), agora);
    expect(() => excluirLancamento(db, 1, "Ana", agora)).toThrow(/pontos negativos/);
    expect(montarResumo(db)!.centrais[0]!.pontos).toBe(20);
    expect(db.prepare("SELECT COUNT(*) AS n FROM lancamentos").get()).toEqual({ n: 2 });
  });

  it("mudar o valor do ponto recalcula os pontos já vendidos", () => {
    const db = banco();
    const { id, ordem, ...dados } = listarCentrais(db)[0]!;
    atualizarCentral(db, id, { ...dados, valorPontoCentavos: 2_000 }, agora);
    expect(montarResumo(db)!.totais.arrecadadoCentavos).toBe(60_000);
    expect(ordem).toBe(1);
  });
});

describe("datas em Fortaleza", () => {
  it("usa o dia de Fortaleza, não o de UTC", () => {
    expect(hojeEmFortaleza(new Date("2026-12-01T02:59:00Z"))).toBe("2026-11-30");
    expect(hojeEmFortaleza(new Date("2026-12-01T03:00:00Z"))).toBe("2026-12-01");
  });

  it("recusa datas inexistentes", () => {
    expect(dataValida("2028-02-29")).toBe(true);
    expect(dataValida("2026-02-29")).toBe(false);
    expect(dataValida("30/11/2026")).toBe(false);
  });
});
