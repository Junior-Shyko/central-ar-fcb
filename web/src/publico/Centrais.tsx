import type { CentralResumo, StatusCentral } from "../../../server/src/dominio/tipos";
import { brl } from "../formato";

const STATUS: Record<StatusCentral, { classe: string; texto: string }> = {
  concluida: { classe: "done", texto: "Concluída" },
  andamento: { classe: "now", texto: "Em andamento" },
  proxima: { classe: "next", texto: "Próxima" },
};

export function Centrais({ centrais }: { centrais: CentralResumo[] }) {
  return (
    <section style={{ paddingTop: 0 }}>
      <div className="label">Uma central de cada vez</div>
      <h2>As {centrais.length} centrais de ar</h2>
      <div className="units">
        {centrais.map((c) => {
          const { classe, texto } = STATUS[c.status];
          return (
            <div key={c.id} className={`unit ${classe}`}>
              <span className="n num">{c.ordem}</span>
              <div className="t">{c.nome}</div>
              <span className={`pill ${classe}`}>{texto}</span>
              <div className="mini">
                <i style={{ width: `${c.percentual}%` }} />
              </div>
              <div className="m num">
                <b>{brl(c.arrecadadoCentavos)}</b> de {brl(c.metaCentavos)}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
