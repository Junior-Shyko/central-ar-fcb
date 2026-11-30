import { createInterface } from "node:readline";
import { Writable } from "node:stream";
import bcrypt from "bcryptjs";

const MINIMO = 6;

/** Lê as linhas digitadas sem mostrá-las na tela. O código nunca vai para o histórico do terminal. */
function criarLeitor() {
  const mudo = new Writable({ write: (_pedaco, _codificacao, fim) => fim() });
  const leitor = createInterface({
    input: process.stdin,
    output: mudo,
    terminal: Boolean(process.stdin.isTTY),
  });
  const linhas = leitor[Symbol.asyncIterator]();
  leitor.on("SIGINT", () => process.exit(130));

  return {
    async perguntar(pergunta: string): Promise<string> {
      process.stderr.write(pergunta);
      const { value } = await linhas.next();
      process.stderr.write("\n");
      return value ?? "";
    },
    fechar: () => leitor.close(),
  };
}

function falhar(mensagem: string): never {
  console.error(mensagem);
  process.exit(1);
}

const leitor = criarLeitor();
const codigo = await leitor.perguntar("Digite o código de acesso: ");
if ([...codigo].length < MINIMO) falhar(`Use pelo menos ${MINIMO} caracteres.`);
if (bcrypt.truncates(codigo)) falhar("Código longo demais (máximo de 72 bytes).");
if ((await leitor.perguntar("Repita o código: ")) !== codigo) falhar("Os códigos não são iguais.");
leitor.fechar();

console.error("Copie a linha abaixo para o arquivo .env:\n");
console.log(`ADMIN_CODE_HASH='${await bcrypt.hash(codigo, 12)}'`);
