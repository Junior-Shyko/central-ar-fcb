import { useLayoutEffect, useRef, useState } from "react";
import type { PontoHistorico } from "../../../server/src/dominio/tipos";
import { brl, diaMes } from "../formato";

export function Evolucao({ historico }: { historico: PontoHistorico[] }) {
  return (
    <section style={{ paddingTop: 0 }}>
      <div className="label">Dia a dia</div>
      <h2>Evolução da arrecadação</h2>
      <div className="chart">
        {historico.length >= 2 ? (
          <Grafico historico={historico} />
        ) : (
          <p className="empty">
            {historico[0] ? (
              <>
                O gráfico de evolução aparece a partir do segundo dia de lançamentos. Até agora:{" "}
                <b className="num">{brl(historico[0].totalCentavos)}</b>.
              </>
            ) : (
              "Ainda não há lançamentos."
            )}
          </p>
        )}
      </div>
    </section>
  );
}

// Topos "redondos" do eixo vertical, em centavos.
const TOPOS = [100_000, 250_000, 500_000, 1_000_000, 2_000_000];

function Grafico({ historico }: { historico: PontoHistorico[] }) {
  const caixa = useRef<HTMLDivElement>(null);
  const [largura, setLargura] = useState(900);

  // Desenha na largura real da tela, para o texto não encolher no celular.
  useLayoutEffect(() => {
    const el = caixa.current!;
    const medir = () => setLargura(Math.max(240, Math.round(el.clientWidth)));
    medir();
    const observador = new ResizeObserver(medir);
    observador.observe(el);
    return () => observador.disconnect();
  }, []);

  const W = largura;
  const H = W < 500 ? 220 : 260;
  const esq = 68;
  const dir = 12;
  const cima = 16;
  const baixo = 34;

  const maximo = Math.max(...historico.map((p) => p.totalCentavos));
  const topo = TOPOS.find((t) => t >= maximo * 1.1) ?? Math.ceil((maximo * 1.1) / 500_000) * 500_000;
  const tempo = (iso: string) => new Date(`${iso}T00:00:00Z`).getTime();
  const inicio = tempo(historico[0]!.data);
  const duracao = Math.max(1, tempo(historico.at(-1)!.data) - inicio);
  const x = (iso: string) => esq + ((tempo(iso) - inicio) / duracao) * (W - esq - dir);
  const y = (centavos: number) => cima + (1 - Math.max(0, centavos) / topo) * (H - cima - baixo);

  const linha = historico
    .map((p, i) => `${i ? "L" : "M"}${x(p.data).toFixed(1)} ${y(p.totalCentavos).toFixed(1)}`)
    .join(" ");
  const area = `${linha} L${x(historico.at(-1)!.data).toFixed(1)} ${y(0)} L${esq} ${y(0)} Z`;
  const ultimo = historico.at(-1)!;

  const meio = historico[Math.floor(historico.length / 2)]!;
  const cabeMeio = historico.length > 2 && x(meio.data) - esq > 60 && W - dir - x(meio.data) > 60;
  const rotulos = [
    { ponto: historico[0]!, ancora: "start" as const },
    ...(cabeMeio ? [{ ponto: meio, ancora: "middle" as const }] : []),
    { ponto: ultimo, ancora: "end" as const },
  ];

  return (
    <div ref={caixa}>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        role="img"
        aria-label={`Evolução do valor arrecadado por dia: de ${brl(historico[0]!.totalCentavos)} em ${diaMes(
          historico[0]!.data,
        )} para ${brl(ultimo.totalCentavos)} em ${diaMes(ultimo.data)}`}
      >
        <defs>
          <linearGradient id="area" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor="#f2561d" stopOpacity=".35" />
            <stop offset="1" stopColor="#f2561d" stopOpacity="0" />
          </linearGradient>
        </defs>
        {[0, 1, 2, 3, 4].map((i) => {
          const valor = (topo / 4) * i;
          return (
            <g key={i}>
              <line x1={esq} x2={W - dir} y1={y(valor)} y2={y(valor)} stroke="#2c353a" />
              <text x={esq - 8} y={y(valor) + 4} textAnchor="end" fill="#6f7b82" fontSize="12">
                {brl(valor)}
              </text>
            </g>
          );
        })}
        {rotulos.map(({ ponto, ancora }) => (
          <text key={ancora} x={x(ponto.data)} y={H - 10} textAnchor={ancora} fill="#6f7b82" fontSize="12">
            {diaMes(ponto.data)}
          </text>
        ))}
        <path d={area} fill="url(#area)" />
        <path d={linha} fill="none" stroke="#f2561d" strokeWidth="3" strokeLinejoin="round" />
        <circle
          cx={x(ultimo.data)}
          cy={y(ultimo.totalCentavos)}
          r="7"
          fill="#7fd8e8"
          stroke="#f2561d"
          strokeWidth="3"
        />
      </svg>
    </div>
  );
}
