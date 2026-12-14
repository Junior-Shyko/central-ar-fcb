import { readFileSync } from "node:fs";
import Database from "better-sqlite3";
import { describe, expect, it } from "vitest";
import { migrar } from "../src/db/conexao.js";

const MIGRATIONS = new URL("../migrations/", import.meta.url);

describe("migration 002: quinta central", () => {
  it("em banco com dados, cria a central 5 e preserva lançamentos e configuração", () => {
    const db = new Database(":memory:");
    db.pragma("foreign_keys = ON");
    // Estado de produção: só a migration 001 aplicada, com dados.
    db.exec("CREATE TABLE schema_migrations (nome TEXT PRIMARY KEY, aplicada_em TEXT NOT NULL DEFAULT '')");
    db.exec(readFileSync(new URL("001_inicial.sql", MIGRATIONS), "utf8"));
    db.prepare("INSERT INTO schema_migrations (nome) VALUES ('001_inicial.sql')").run();
    for (let i = 1; i <= 4; i++) {
      db.prepare(
        "INSERT INTO centrais (id, ordem, nome, meta_centavos, valor_ponto_centavos) VALUES (?, ?, ?, 500000, 1000)",
      ).run(i, i, `Central ${i}`);
    }
    db.prepare("INSERT INTO config (id, central_atual_id, prazo_geral, atualizado_em) VALUES (1, 2, 'fev', 'x')").run();
    db.prepare("INSERT INTO lancamentos (central_id, data, pontos, lancado_por) VALUES (1, '2026-11-30', 30, 'A')").run();

    migrar(db);

    expect(db.prepare("SELECT id, ordem, meta_centavos FROM centrais ORDER BY id").all()).toHaveLength(5);
    expect(db.prepare("SELECT meta_centavos FROM centrais WHERE id = 5").get()).toEqual({ meta_centavos: 500000 });
    expect(db.prepare("SELECT pontos FROM lancamentos").all()).toEqual([{ pontos: 30 }]);
    expect(db.prepare("SELECT central_atual_id FROM config").get()).toEqual({ central_atual_id: 2 });
    expect(db.pragma("foreign_key_check")).toEqual([]);
    // As FKs continuam apontando para a tabela nova.
    expect(() =>
      db.prepare("INSERT INTO lancamentos (central_id, data, pontos, lancado_por) VALUES (5, '2026-12-01', 1, 'B')").run(),
    ).not.toThrow();
    expect(() =>
      db.prepare("INSERT INTO lancamentos (central_id, data, pontos, lancado_por) VALUES (99, '2026-12-01', 1, 'B')").run(),
    ).toThrow();
  });
});
