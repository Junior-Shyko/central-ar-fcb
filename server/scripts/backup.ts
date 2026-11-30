import { existsSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import Database from "better-sqlite3";
import { carregarArquivoEnv, lerAmbiente } from "../src/env.js";

carregarArquivoEnv();
const { caminhoBanco } = lerAmbiente();

if (!existsSync(caminhoBanco)) {
  console.error(`Banco não encontrado: ${caminhoBanco}`);
  process.exit(1);
}

const pasta = join(dirname(caminhoBanco), "backups");
mkdirSync(pasta, { recursive: true });
const carimbo = new Date().toISOString().replace(/[:.]/g, "-");
const destino = join(pasta, `campanha-${carimbo}.db`);

// A cópia pela API do SQLite é consistente mesmo com o servidor no ar.
const db = new Database(caminhoBanco, { fileMustExist: true });
await db.backup(destino);
db.close();

console.log(`Backup salvo em ${destino}`);
