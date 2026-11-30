import type { Resumo } from "../../server/src/dominio/tipos";

export class ErroApi extends Error {
  constructor(
    readonly status: number,
    mensagem: string,
  ) {
    super(mensagem);
  }
}

export async function pedir<T>(url: string, metodo = "GET", corpo?: unknown): Promise<T> {
  let resposta: Response;
  try {
    resposta = await fetch(url, {
      method: metodo,
      headers: corpo === undefined ? undefined : { "content-type": "application/json" },
      body: corpo === undefined ? undefined : JSON.stringify(corpo),
    });
  } catch {
    throw new ErroApi(0, "Sem conexão com o servidor. Confira a internet e tente de novo.");
  }
  const dados: unknown = await resposta.json().catch(() => null);
  if (!resposta.ok) {
    const mensagem = (dados as { erro?: string } | null)?.erro;
    throw new ErroApi(resposta.status, mensagem ?? "Não foi possível concluir agora.");
  }
  return dados as T;
}

export const buscarResumo = () => pedir<Resumo>("/api/resumo");

export function mensagemDe(erro: unknown): string {
  return erro instanceof Error ? erro.message : "Não foi possível concluir agora.";
}
