// Lembra o nome de quem lança neste aparelho, para não digitar toda vez.
const CHAVE = "proposito-do-ar:lancado-por";

export function lerNome(): string {
  try {
    return localStorage.getItem(CHAVE) ?? "";
  } catch {
    return "";
  }
}

export function guardarNome(nome: string): void {
  try {
    localStorage.setItem(CHAVE, nome);
  } catch {
    // Navegação privada pode bloquear o armazenamento.
  }
}
