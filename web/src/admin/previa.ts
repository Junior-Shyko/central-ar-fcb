import { calcularCentral, calcularTotais } from "../../../server/src/dominio/totais";
import type { Central, Resumo, Soma } from "../../../server/src/dominio/tipos";
import { lerReais } from "../formato";

/** Como a central e o total ficam depois de uma mudança, com o mesmo cálculo do servidor. */
export function simular(resumo: Resumo, centralId: number, mudanca: Partial<Central>, delta?: Soma) {
  const centrais = resumo.centrais.map((c) =>
    c.id === centralId
      ? calcularCentral(
          { ...c, ...mudanca },
          {
            pontos: c.pontos + (delta?.pontos ?? 0),
            avulsoCentavos: c.avulsoCentavos + (delta?.avulsoCentavos ?? 0),
          },
          resumo.centralAtualId,
        )
      : c,
  );
  return { central: centrais.find((c) => c.id === centralId)!, totais: calcularTotais(centrais) };
}

/** Campo vazio vale zero. Numa correção, o que foi digitado é subtraído. */
export function lerDelta(pontos: string, avulso: string, correcao: boolean): Soma | string {
  const p = pontos.trim() === "" ? 0 : /^-?\d+$/.test(pontos.trim()) ? Number(pontos) : null;
  if (p === null) return "Pontos: digite um número inteiro.";
  const a = avulso.trim() === "" ? 0 : lerReais(avulso);
  if (a === null) return "Oferta avulsa: digite um valor como 50,00.";
  const aplicar = (v: number) => (correcao && v !== 0 ? -Math.abs(v) : v);
  return { pontos: aplicar(p), avulsoCentavos: aplicar(a) };
}
