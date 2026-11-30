import { percentual } from "../../../server/src/dominio/totais";
import type { Resumo } from "../../../server/src/dominio/tipos";
import { porcento } from "../formato";

/** Barra do total geral, dividida na proporção da meta de cada central. */
export function BarraGeral({ resumo }: { resumo: Resumo }) {
  const { centrais, totais } = resumo;
  let acumulado = 0;
  const trechos = centrais.map((c) => {
    acumulado += c.metaCentavos;
    const fim = percentual(acumulado, totais.metaCentavos);
    return { central: c, fim, meio: fim - percentual(c.metaCentavos, totais.metaCentavos) / 2 };
  });

  return (
    <>
      <div className="label">Progresso da meta</div>
      <div
        className="bar"
        role="progressbar"
        aria-label="Progresso da meta"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Number(totais.percentual.toFixed(1))}
      >
        {trechos.slice(0, -1).map((t) => (
          <span key={t.central.id} className="tick" style={{ left: `${t.fim}%` }} />
        ))}
        <span className="fill" style={{ width: `${totais.percentual}%` }} />
        <span className="knob" style={{ left: `max(22px, ${totais.percentual}%)` }} />
      </div>
      <div className="marks">
        {trechos.map((t) => (
          <span key={t.central.id} style={{ left: `${t.meio}%` }}>
            {t.central.ordem}ª central
          </span>
        ))}
      </div>
      <div className="bar-legend num">
        <span>{porcento(totais.percentual)}</span>
        <span>100%</span>
      </div>
    </>
  );
}
