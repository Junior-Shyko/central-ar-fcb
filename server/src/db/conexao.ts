import { mkdirSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import Database from "better-sqlite3";

export type Banco = Database.Database;

// Funciona tanto em src/db (desenvolvimento) quanto em dist/db (produção).
const PASTA_SERVER = fileURLToPath(new URL("../..", import.meta.url));
const PASTA_MIGRATIONS = join(PASTA_SERVER, "migrations");
export const CAMINHO_PADRAO = join(PASTA_SERVER, "data", "campanha.db");

/** Abre o banco (criando o arquivo se preciso) e aplica as migrations pendentes. */
export function abrirBanco(caminho: string = CAMINHO_PADRAO): Banco {
  if (caminho !== ":memory:") mkdirSync(dirname(caminho), { recursive: true });
  const db = new Database(caminho);
  db.pragma("journal_mode = WAL");
  db.pragma("foreign_keys = ON");
  db.pragma("busy_timeout = 5000");
  migrar(db);
  return db;
}

export function migrar(db: Banco): void {
  db.exec(`CREATE TABLE IF NOT EXISTS schema_migrations (
    nome        TEXT PRIMARY KEY,
    aplicada_em TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
  ) STRICT`);

  const arquivos = readdirSync(PASTA_MIGRATIONS)
    .filter((nome) => nome.endsWith(".sql"))
    .sort();

  const jaAplicada = db.prepare("SELECT 1 FROM schema_migrations WHERE nome = ?");
  const registrar = db.prepare("INSERT INTO schema_migrations (nome) VALUES (?)");

  // O SQLite só muda foreign_keys fora de transação. Com ele desligado, uma migration pode
  // recriar uma tabela (DROP + RENAME); as chaves são conferidas antes de confirmar.
  const fkLigado = db.pragma("foreign_keys", { simple: true }) === 1;
  for (const nome of arquivos) {
    if (jaAplicada.get(nome)) continue;
    if (fkLigado) db.pragma("foreign_keys = OFF");
    try {
      db.transaction(() => {
        if (jaAplicada.get(nome)) return;
        db.exec(readFileSync(join(PASTA_MIGRATIONS, nome), "utf8"));
        const violacoes = db.pragma("foreign_key_check") as unknown[];
        if (violacoes.length > 0) throw new Error(`Migration ${nome} deixou chaves estrangeiras inválidas.`);
        registrar.run(nome);
      }).immediate();
    } finally {
      if (fkLigado) db.pragma("foreign_keys = ON");
    }
  }
}
