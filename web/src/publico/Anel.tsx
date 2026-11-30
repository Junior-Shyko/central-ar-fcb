import { porcento } from "../formato";

const RAIO = 150;
const VOLTA = 2 * Math.PI * RAIO;

export function Anel({ percentual, prazo }: { percentual: number; prazo: string }) {
  const arco = (VOLTA * percentual) / 100;
  const angulo = (percentual / 100) * 2 * Math.PI - Math.PI / 2;
  const x = 190 + RAIO * Math.cos(angulo);
  const y = 190 + RAIO * Math.sin(angulo);

  return (
    <div className="ring">
      <svg viewBox="0 0 380 380" role="img" aria-label={`${porcento(percentual)} da meta alcançado`}>
        <circle cx="190" cy="190" r="186" fill="#171c1f" stroke="#2c353a" strokeWidth="2" />
        <circle cx="190" cy="190" r={RAIO} fill="none" stroke="#2b3439" strokeWidth="30" />
        {percentual > 0 && (
          <circle
            cx="190"
            cy="190"
            r={RAIO}
            fill="none"
            stroke="#f2561d"
            strokeWidth="30"
            strokeLinecap="round"
            strokeDasharray={`${arco.toFixed(1)} ${VOLTA.toFixed(1)}`}
            transform="rotate(-90 190 190)"
          />
        )}
        <circle cx={x.toFixed(1)} cy={y.toFixed(1)} r="15" fill="#f2561d" />
        <circle cx="190" cy="190" r="134" fill="#14181b" />
      </svg>
      <div className="center">
        <div className="pct num">{porcento(percentual)}</div>
        <div className="ach">ALCANÇADO</div>
        <div className="due">Meta até {prazo}</div>
      </div>
    </div>
  );
}
