import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { CAMINHO_PADRAO } from "./db/conexao.js";

const RAIZ = fileURLToPath(new URL("../..", import.meta.url));
const ARQUIVO_ENV = resolve(RAIZ, ".env");

export interface ConfigAuth {
  hashCodigo: string;
  segredoSessao: string;
}

export interface Ambiente {
  porta: number;
  host: string;
  trustProxy: false | string;
  caminhoBanco: string;
  /** null quando as variáveis faltam ou são inválidas: a área administrativa fica desligada. */
  auth: ConfigAuth | null;
  avisos: string[];
}

/** Carrega o .env da raiz, se existir. Variáveis já definidas no sistema têm prioridade. */
export function carregarArquivoEnv(): void {
  if (existsSync(ARQUIVO_ENV)) process.loadEnvFile(ARQUIVO_ENV);
}

/**
 * Só aceita endereços do proxy. "true" deixaria qualquer visitante forjar o próprio IP,
 * e um número de saltos é ignorado pelo Fastify; ambos furariam o limite de tentativas.
 */
function lerTrustProxy(valor: string | undefined): false | string {
  const v = valor?.trim() ?? "";
  if (v === "" || v === "false") return false;
  if (v === "true" || /^\d+$/.test(v)) {
    throw new Error(
      'TRUST_PROXY deve ser "false" ou os endereços do proxy (ex.: loopback ou 10.0.0.0/8).',
    );
  }
  return v;
}

export function lerAmbiente(env: NodeJS.ProcessEnv = process.env): Ambiente {
  const avisos: string[] = [];
  const hashCodigo = env.ADMIN_CODE_HASH?.trim() ?? "";
  const segredoSessao = env.SESSION_SECRET?.trim() ?? "";

  if (!/^\$2[aby]\$\d{2}\$[./A-Za-z0-9]{53}$/.test(hashCodigo)) {
    avisos.push("ADMIN_CODE_HASH ausente ou inválido (gere com: npm run gerar-hash).");
  }
  if (segredoSessao.length < 32) {
    avisos.push("SESSION_SECRET ausente ou com menos de 32 caracteres.");
  }

  const porta = Number(env.PORT || 3000);
  if (!Number.isInteger(porta) || porta < 0 || porta > 65535) {
    throw new Error(`PORT inválida: ${env.PORT}`);
  }

  return {
    porta,
    host: env.HOST || "0.0.0.0",
    trustProxy: lerTrustProxy(env.TRUST_PROXY),
    // Caminho relativo vale a partir da raiz do projeto.
    caminhoBanco: env.DB_PATH ? resolve(RAIZ, env.DB_PATH) : CAMINHO_PADRAO,
    auth: avisos.length === 0 ? { hashCodigo, segredoSessao } : null,
    avisos,
  };
}
