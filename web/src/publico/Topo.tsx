import { dataHora } from "../formato";

export function Topo({ atualizadoEm }: { atualizadoEm: string }) {
  return (
    <header className="top">
      <div className="brand">
        <i />
        <div>
          <b>FAMÍLIA CAMPO DE BOAZ</b>
          <span>Serrinha • Fortaleza</span>
        </div>
      </div>
      <span className="badge">Atualizado {dataHora(atualizadoEm)}</span>
    </header>
  );
}
