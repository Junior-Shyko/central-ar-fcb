import { describe, expect, it } from "vitest";
import { montar, sessao } from "./apoio.js";

const lancamento = {
  centralId: 1,
  data: "2026-11-30",
  pontos: 6,
  avulsoCentavos: 46_000,
  observacao: "Culto da manhã",
  lancadoPor: "Ana",
};
const central = {
  nome: "Primeira central de ar",
  metaCentavos: 500_000,
  valorPontoCentavos: 1_000,
  prestacaoContas: "2026-12-13",
  sorteio: null,
};

describe("rotas administrativas", () => {
  it("exigem sessão", async () => {
    const { app, db } = await montar();
    const chamadas = [
      { method: "GET", url: "/api/lancamentos" },
      { method: "POST", url: "/api/lancamentos", payload: lancamento },
      { method: "DELETE", url: "/api/lancamentos/1", payload: { excluidoPor: "X" } },
      { method: "PUT", url: "/api/centrais/1", payload: central },
      { method: "PUT", url: "/api/config", payload: { centralAtualId: 2, prazoGeral: "março" } },
    ] as const;
    const antes = db.prepare("SELECT total_changes() AS n").get();

    for (const chamada of chamadas) {
      expect((await app.inject(chamada)).statusCode, `${chamada.method} ${chamada.url}`).toBe(401);
    }
    expect(db.prepare("SELECT total_changes() AS n").get()).toEqual(antes);
  });

  it("lança, atualiza o resumo e o horário, lista e exclui logicamente", async () => {
    const { app, relogio } = await montar();
    const headers = await sessao(app);
    relogio.agora += 60_000;

    const criado = await app.inject({ method: "POST", url: "/api/lancamentos", headers, payload: lancamento });
    expect(criado.statusCode).toBe(201);

    let resumo = (await app.inject({ url: "/api/resumo" })).json();
    expect(resumo.totais.arrecadadoCentavos).toBe(82_000);
    expect(resumo.atualizadoEm).toBe(new Date(relogio.agora).toISOString());
    // A página pública não expõe nomes nem observações.
    expect(JSON.stringify(resumo)).not.toContain("Culto da manhã");
    expect(JSON.stringify(resumo)).not.toContain("Ana");

    relogio.agora += 60_000;
    const excluido = await app.inject({
      method: "DELETE",
      url: `/api/lancamentos/${criado.json().id}`,
      headers,
      payload: { excluidoPor: "Bia" },
    });
    expect(excluido.statusCode).toBe(200);

    resumo = (await app.inject({ url: "/api/resumo" })).json();
    expect(resumo.totais.arrecadadoCentavos).toBe(30_000);
    expect(resumo.atualizadoEm).toBe(new Date(relogio.agora).toISOString());

    const lista = (await app.inject({ url: "/api/lancamentos", headers })).json();
    expect(lista.itens).toHaveLength(2);
    expect(lista.itens.find((l: { id: number }) => l.id === criado.json().id)).toMatchObject({
      excluidoPor: "Bia",
    });

    const repetido = await app.inject({
      method: "DELETE",
      url: `/api/lancamentos/${criado.json().id}`,
      headers,
      payload: { excluidoPor: "Bia" },
    });
    expect(repetido.statusCode).toBe(409);
  });

  it("valida as entradas", async () => {
    const { app } = await montar();
    const headers = await sessao(app);
    const post = (mudanca: object) =>
      app.inject({ method: "POST", url: "/api/lancamentos", headers, payload: { ...lancamento, ...mudanca } });

    const invalidos = [
      { pontos: 1.5 },
      { pontos: "3" },
      { avulsoCentavos: 10.5 },
      { pontos: 0, avulsoCentavos: 0 },
      { data: "2026-02-30" },
      { data: "2026-12-01" }, // futuro
      { lancadoPor: "   " },
      { centralId: 9 },
      { observacao: "x".repeat(301) },
      { pontos: -100 }, // saldo negativo (409)
    ];
    for (const mudanca of invalidos) {
      const resposta = await post(mudanca);
      expect([400, 409], JSON.stringify(mudanca)).toContain(resposta.statusCode);
      expect(resposta.json().erro).toEqual(expect.any(String));
    }

    const put = (url: string, payload: object) => app.inject({ method: "PUT", url, headers, payload });
    expect((await put("/api/centrais/1", { ...central, metaCentavos: 0 })).statusCode).toBe(400);
    expect((await put("/api/centrais/1", { ...central, sorteio: "" })).statusCode).toBe(400);
    expect((await put("/api/centrais/9", central)).statusCode).toBe(404);
    expect((await put("/api/config", { centralAtualId: 9, prazoGeral: "março" })).statusCode).toBe(400);
    expect((await put("/api/config", { centralAtualId: 1, prazoGeral: "" })).statusCode).toBe(400);

    const resumo = (await app.inject({ url: "/api/resumo" })).json();
    expect(resumo.totais.arrecadadoCentavos).toBe(30_000);
  });

  it("salva a configuração das centrais, a meta atual e o prazo", async () => {
    const { app } = await montar();
    const headers = await sessao(app);

    await app.inject({
      method: "PUT",
      url: "/api/centrais/2",
      headers,
      payload: { ...central, nome: "Central do salão", metaCentavos: 600_000 },
    });
    await app.inject({
      method: "PUT",
      url: "/api/config",
      headers,
      payload: { centralAtualId: 2, prazoGeral: "março" },
    });

    const resumo = (await app.inject({ url: "/api/resumo" })).json();
    expect(resumo).toMatchObject({ centralAtualId: 2, prazoGeral: "março" });
    expect(resumo.totais.metaCentavos).toBe(2_100_000);
    expect(resumo.centrais[1]).toMatchObject({ nome: "Central do salão", status: "andamento" });
    expect(resumo.centrais[0].status).toBe("proxima");
  });
});
