// Relatório em imagem (PNG 1920x1080) para o datashow. Gerado no navegador: SVG → canvas → PNG.
import type { Resumo } from "../../../server/src/dominio/tipos";
import { brl, dataHora, porcento } from "../formato";

const L = 1920;
const A = 1080;
const DISPLAY = `Archivo, "Arial Black", "Helvetica Neue", Arial, sans-serif`;
const TEXTO = `Inter, system-ui, "Segoe UI", Roboto, Arial, sans-serif`;

export interface DadosRelatorio {
  metaCentavos: number;
  arrecadadoCentavos: number;
  faltaCentavos: number;
  percentual: number;
  rifaCentavos: number;
  avulsoCentavos: number;
  atualizadoEm: string;
}

/** Rifa e avulso não vêm somados na API: soma-se a partir das centrais. */
export function dadosRelatorio(resumo: Resumo): DadosRelatorio {
  const soma = (campo: "rifaCentavos" | "avulsoCentavos") =>
    resumo.centrais.reduce((s, c) => s + c[campo], 0);
  return {
    ...resumo.totais,
    rifaCentavos: soma("rifaCentavos"),
    avulsoCentavos: soma("avulsoCentavos"),
    atualizadoEm: resumo.atualizadoEm,
  };
}

export function montarSvg(d: DadosRelatorio): string {
  const cx = 500;
  const cy = 610;
  const r = 270;
  const esp = 70;
  const raioMedio = r - esp / 2;
  const circ = 2 * Math.PI * raioMedio;
  const preenchido = (Math.min(100, Math.max(0, d.percentual)) / 100) * circ;

  const cartao = (y: number, rotulo: string, valor: string, cor: string) => `
    <rect x="1000" y="${y}" width="820" height="190" rx="24" fill="#1e2529" stroke="#2c353a" stroke-width="2"/>
    <rect x="1000" y="${y}" width="14" height="190" rx="7" fill="${cor}"/>
    <text x="1054" y="${y + 66}" fill="#c3ccd1" font-family='${TEXTO}' font-size="38" font-weight="700" letter-spacing="4">${rotulo}</text>
    <text x="1054" y="${y + 150}" fill="${cor}" font-family='${DISPLAY}' font-size="88" font-weight="900">${valor}</text>`;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${L}" height="${A}" viewBox="0 0 ${L} ${A}">
  <rect width="${L}" height="${A}" fill="#14181b"/>
  <circle cx="1760" cy="-80" r="380" fill="#f2561d" fill-opacity="0.14"/>
  <rect x="80" y="70" width="12" height="76" rx="6" fill="#f2561d"/>
  <text x="116" y="106" fill="#f4f6f7" font-family='${DISPLAY}' font-size="40" font-weight="800" letter-spacing="5">FAMÍLIA CAMPO DE BOAZ</text>
  <text x="116" y="146" fill="#c3ccd1" font-family='${TEXTO}' font-size="30">Projeto Climatização · Propósito do Ar</text>
  <text x="1840" y="106" text-anchor="end" fill="#c3ccd1" font-family='${TEXTO}' font-size="30">Atualizado ${dataHora(d.atualizadoEm)}</text>
  <text x="1840" y="146" text-anchor="end" fill="#c3ccd1" font-family='${TEXTO}' font-size="30">Meta total: ${brl(d.metaCentavos)}</text>

  <circle cx="${cx}" cy="${cy}" r="${raioMedio}" fill="none" stroke="#2b3439" stroke-width="${esp}"/>
  <circle cx="${cx}" cy="${cy}" r="${raioMedio}" fill="none" stroke="#f2561d" stroke-width="${esp}"
    stroke-linecap="butt" stroke-dasharray="${preenchido.toFixed(2)} ${circ.toFixed(2)}" transform="rotate(-90 ${cx} ${cy})"/>
  <text x="${cx}" y="${cy + 30}" text-anchor="middle" fill="#f4f6f7" font-family='${DISPLAY}' font-size="120" font-weight="900">${porcento(d.percentual)}</text>
  <text x="${cx}" y="${cy + 90}" text-anchor="middle" fill="#c3ccd1" font-family='${TEXTO}' font-size="36" font-weight="700" letter-spacing="4">DA META</text>
  ${cartao(210, "ARRECADADO", brl(d.arrecadadoCentavos), "#5fd39a")}
  ${cartao(430, "FALTA", brl(d.faltaCentavos), "#ff8a5b")}
  ${cartao(650, "EM PONTOS DE RIFA", brl(d.rifaCentavos), "#7fd8e8")}
  ${cartao(870, "EM PONTOS AVULSOS", brl(d.avulsoCentavos), "#7fd8e8")}
</svg>`;
}

export async function gerarPng(resumo: Resumo): Promise<Blob> {
  const svg = montarSvg(dadosRelatorio(resumo));
  // data: e não blob: — a CSP do servidor (img-src 'self' data:) bloqueia blob: em imagens.
  const img = new Image();
  img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  await img.decode();
  const canvas = document.createElement("canvas");
  canvas.width = L;
  canvas.height = A;
  canvas.getContext("2d")!.drawImage(img, 0, 0, L, A);
  return await new Promise<Blob>((ok, falha) =>
    canvas.toBlob((b) => (b ? ok(b) : falha(new Error("Não foi possível gerar a imagem."))), "image/png"),
  );
}

export async function baixarRelatorio(resumo: Resumo): Promise<void> {
  const png = await gerarPng(resumo);
  const url = URL.createObjectURL(png);
  const a = document.createElement("a");
  a.href = url;
  a.download = `relatorio-proposito-do-ar-${new Date().toISOString().slice(0, 10)}.png`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
