import bcrypt from "bcryptjs";
import { describe, expect, it } from "vitest";
import { AUTH, CODIGO, entrar, montar, sessao } from "./apoio.js";

const MINUTO = 60_000;
const HORA = 60 * MINUTO;

describe("login por código", () => {
  it("código certo abre sessão em cookie httpOnly, Secure e SameSite=Strict por 12 horas", async () => {
    const { app } = await montar();
    const resposta = await entrar(app);

    expect(resposta.statusCode).toBe(200);
    expect(resposta.cookies).toHaveLength(1);
    expect(resposta.cookies[0]).toMatchObject({
      name: "sessao",
      httpOnly: true,
      secure: true,
      sameSite: "Strict",
      path: "/",
      maxAge: 12 * 60 * 60,
    });
    // O código não aparece em lugar nenhum da resposta.
    expect(resposta.body + resposta.headers["set-cookie"]).not.toContain(CODIGO);
  });

  it("código errado responde 'Código incorreto' sem criar cookie", async () => {
    const { app } = await montar();
    const resposta = await entrar(app, "outro-codigo");

    expect(resposta.statusCode).toBe(401);
    expect(resposta.json()).toEqual({ erro: "Código incorreto" });
    expect(resposta.cookies).toHaveLength(0);
  });

  it("recusa entradas inválidas", async () => {
    const { app } = await montar();
    for (const payload of [{}, { codigo: "" }, { codigo: 123 }, { codigo: "a".repeat(73) }]) {
      const resposta = await app.inject({ method: "POST", url: "/api/auth", payload });
      expect(resposta.statusCode).toBe(400);
      expect(resposta.cookies).toHaveLength(0);
    }
  });

  it("não aceita um código longo que só coincide nos primeiros 72 bytes", async () => {
    const longo = "a".repeat(72);
    const { app } = await montar({ auth: { ...AUTH, hashCodigo: bcrypt.hashSync(longo, 4) } });
    expect((await entrar(app, `${longo}x`)).statusCode).toBe(400);
    expect((await entrar(app, longo)).statusCode).toBe(200);
  });

  it("fica desligado quando o servidor não está configurado", async () => {
    const { app } = await montar({ auth: null });
    expect((await entrar(app)).statusCode).toBe(503);
    expect((await app.inject({ url: "/api/lancamentos" })).statusCode).toBe(401);
    expect((await app.inject({ url: "/api/resumo" })).statusCode).toBe(200);
  });
});

describe("limite de tentativas", () => {
  const errar = async (app: Parameters<typeof entrar>[0], vezes: number, ip?: string) => {
    for (let i = 0; i < vezes; i++) expect((await entrar(app, "errado", ip)).statusCode).toBe(401);
  };

  it("bloqueia depois de 5 erros, até para o código certo", async () => {
    const { app } = await montar();
    await errar(app, 5);

    const bloqueada = await entrar(app);
    expect(bloqueada.statusCode).toBe(429);
    expect(bloqueada.headers["retry-after"]).toBe("900");
    expect(bloqueada.json().erro).toBe("Muitas tentativas. Tente de novo em 15 minutos.");
    expect(bloqueada.cookies).toHaveLength(0);
  });

  it("libera quando os 15 minutos passam, e não antes", async () => {
    const { app, relogio } = await montar();
    await errar(app, 5);

    relogio.agora += 15 * MINUTO - 1;
    expect((await entrar(app)).statusCode).toBe(429);
    relogio.agora += 1;
    expect((await entrar(app)).statusCode).toBe(200);
  });

  it("a janela é deslizante: nunca mais de 5 erros em 15 minutos", async () => {
    const { app, relogio } = await montar();
    await errar(app, 1);
    relogio.agora += 10 * MINUTO;
    await errar(app, 4);
    relogio.agora += 5 * MINUTO; // só o primeiro erro saiu da janela
    await errar(app, 1);
    expect((await entrar(app, "errado")).statusCode).toBe(429);
  });

  it("acertos não gastam o limite", async () => {
    const { app } = await montar();
    for (let i = 0; i < 8; i++) expect((await entrar(app)).statusCode).toBe(200);
    await errar(app, 4);
    expect((await entrar(app)).statusCode).toBe(200);
    await errar(app, 1);
    expect((await entrar(app)).statusCode).toBe(429);
  });

  it("é separado por IP", async () => {
    const { app } = await montar();
    await errar(app, 5, "10.0.0.1");
    expect((await entrar(app, CODIGO, "10.0.0.2")).statusCode).toBe(200);
  });

  it("vale também para pedidos simultâneos", async () => {
    const { app } = await montar();
    const respostas = await Promise.all(Array.from({ length: 20 }, () => entrar(app, "errado")));
    const status = respostas.map((r) => r.statusCode);
    expect(status.filter((s) => s === 401)).toHaveLength(5);
    expect(status.filter((s) => s === 429)).toHaveLength(15);
  });

  it("não pode ser burlado forjando X-Forwarded-For", async () => {
    const { app } = await montar();
    for (let i = 0; i < 5; i++) {
      await entrar(app, "errado", "10.0.0.1", { "x-forwarded-for": `203.0.113.${i}` });
    }
    const resposta = await entrar(app, CODIGO, "10.0.0.1", { "x-forwarded-for": "203.0.113.99" });
    expect(resposta.statusCode).toBe(429);
  });

  it("atrás de um proxy confiável, separa pelo IP do visitante", async () => {
    const { app } = await montar({ trustProxy: "loopback" });
    // O proxy acrescenta o IP real no fim; o começo é o que o visitante quiser inventar.
    const via = (codigo: string, cabecalho: string) =>
      entrar(app, codigo, "127.0.0.1", { "x-forwarded-for": cabecalho });

    for (let i = 0; i < 5; i++) await via("errado", `198.51.100.${i}, 203.0.113.7`);
    expect((await via(CODIGO, "198.51.100.200, 203.0.113.7")).statusCode).toBe(429);
    expect((await via(CODIGO, "203.0.113.8")).statusCode).toBe(200);
  });
});

describe("sessão", () => {
  const autenticado = async (app: Parameters<typeof entrar>[0], headers: Record<string, string>) =>
    (await app.inject({ url: "/api/sessao", headers })).json().autenticado;

  it("vale por 12 horas", async () => {
    const { app, relogio } = await montar();
    const headers = await sessao(app);

    relogio.agora += 12 * HORA - 1;
    expect(await autenticado(app, headers)).toBe(true);
    relogio.agora += 1;
    expect(await autenticado(app, headers)).toBe(false);
    expect((await app.inject({ url: "/api/lancamentos", headers })).statusCode).toBe(401);
  });

  it("recusa cookie sem assinatura ou adulterado", async () => {
    const { app, relogio } = await montar();
    const { cookie } = await sessao(app);
    const distante = relogio.agora + 1000 * HORA;

    expect(await autenticado(app, { cookie: `sessao=${distante}` })).toBe(false);
    expect(await autenticado(app, { cookie: cookie.replace(/=\d+/, `=${distante}`) })).toBe(false);
    expect(await autenticado(app, {})).toBe(false);
  });

  it("deixa de valer quando o código é trocado", async () => {
    const antigo = await montar();
    const headers = await sessao(antigo.app);
    const novo = await montar({ auth: { ...AUTH, hashCodigo: bcrypt.hashSync("novo-codigo", 4) } });

    expect(await autenticado(antigo.app, headers)).toBe(true);
    expect(await autenticado(novo.app, headers)).toBe(false);
  });

  it("sair apaga o cookie", async () => {
    const { app } = await montar();
    const resposta = await app.inject({ method: "POST", url: "/api/logout", headers: await sessao(app) });

    expect(resposta.statusCode).toBe(200);
    expect(resposta.cookies[0]).toMatchObject({ name: "sessao", value: "" });
    expect(resposta.cookies[0]!.expires!.getTime()).toBe(0);
  });
});
