import type { Totais } from "../../../server/src/dominio/tipos";
import { brl, porcento } from "../formato";

export function Faixa({ totais, quantidade }: { totais: Totais; quantidade: number }) {
  return (
    <div className="stats">
      <div className="stat">
        <div className="label">Nossa meta</div>
        <div className="v num">{brl(totais.metaCentavos)}</div>
        <div className="s c-cyan">{quantidade} centrais de ar</div>
      </div>
      <div className="stat">
        <div className="label">Arrecadado</div>
        <div className="v num">{brl(totais.arrecadadoCentavos)}</div>
        <div className="s c-orange">{porcento(totais.percentual)} já alcançado</div>
      </div>
      <div className="stat">
        <div className="label">Ainda falta</div>
        <div className="v num">{brl(totais.faltaCentavos)}</div>
        <div className="s c-cyan">{totais.faltaCentavos > 0 ? "Vamos avançar juntos" : "Meta alcançada"}</div>
      </div>
    </div>
  );
}
