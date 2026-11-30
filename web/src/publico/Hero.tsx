import { Anel } from "./Anel";

export function Hero({ percentual, prazo }: { percentual: number; prazo: string }) {
  return (
    <div className="hero">
      <div>
        <p className="eyebrow">Projeto Climatização</p>
        <h1>
          Propósito<em>do Ar</em>
        </h1>
        <div className="rule" />
        <p className="lead">
          Juntos, vamos tornar nossa casa mais <strong>acolhedora, confortável e preparada para servir.</strong>
        </p>
      </div>
      <div className="ringbox">
        <Anel percentual={percentual} prazo={prazo} />
      </div>
    </div>
  );
}
