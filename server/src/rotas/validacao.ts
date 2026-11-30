import { z } from "zod";
import { dataValida } from "../dominio/datas.js";

export const data = (rotulo: string) =>
  z.string({ error: `${rotulo}: informe uma data.` }).refine(dataValida, `${rotulo}: data inválida.`);

export const texto = (rotulo: string, maximo: number) =>
  z
    .string({ error: `${rotulo}: preencha este campo.` })
    .trim()
    .min(1, `${rotulo}: preencha este campo.`)
    .max(maximo, `${rotulo}: use no máximo ${maximo} caracteres.`);

export const inteiro = (rotulo: string, minimo: number, maximo: number) =>
  z
    .number({ error: `${rotulo}: informe um número.` })
    .int(`${rotulo}: use um número inteiro.`)
    .min(minimo, `${rotulo}: valor abaixo do permitido.`)
    .max(maximo, `${rotulo}: valor acima do permitido.`);

export const corpo = <T extends z.ZodRawShape>(campos: T) =>
  z.object(campos, { error: "Dados inválidos." });

/** Identificador vindo da URL. */
export const parametros = z.object({
  id: z.coerce
    .number({ error: "Identificador inválido." })
    .int("Identificador inválido.")
    .positive("Identificador inválido."),
});
