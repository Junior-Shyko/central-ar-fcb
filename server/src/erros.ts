/** Erro com mensagem segura para mostrar a quem usa a API. */
export class ErroHttp extends Error {
  constructor(
    readonly status: number,
    mensagem: string,
  ) {
    super(mensagem);
  }
}
