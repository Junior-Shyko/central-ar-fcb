import { criarApp, PASTA_WEB } from "./app.js";
import { abrirBanco } from "./db/conexao.js";
import { carregarArquivoEnv, lerAmbiente } from "./env.js";

carregarArquivoEnv();
const ambiente = lerAmbiente();
const db = abrirBanco(ambiente.caminhoBanco);

const app = await criarApp({
  db,
  auth: ambiente.auth,
  trustProxy: ambiente.trustProxy,
  pastaWeb: PASTA_WEB,
  logger: true,
});

for (const aviso of ambiente.avisos) app.log.warn(`Área administrativa desligada: ${aviso}`);

for (const sinal of ["SIGINT", "SIGTERM"] as const) {
  process.once(sinal, () => {
    void app.close().finally(() => {
      db.close();
      process.exit(0);
    });
  });
}

await app.listen({ port: ambiente.porta, host: ambiente.host });
