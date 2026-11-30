import { abrirBanco } from "../src/db/conexao.js";
import { semear } from "../src/db/seed.js";
import { carregarArquivoEnv, lerAmbiente } from "../src/env.js";

carregarArquivoEnv();
const { caminhoBanco } = lerAmbiente();
const db = abrirBanco(caminhoBanco);

console.log(
  semear(db)
    ? `Dados iniciais gravados em ${caminhoBanco}`
    : `O banco ${caminhoBanco} já tem dados. Nada foi alterado.`,
);
db.close();
