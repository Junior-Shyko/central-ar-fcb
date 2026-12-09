import { percentual } from "../../../server/src/dominio/totais";
import type { CentralResumo } from "../../../server/src/dominio/tipos";
import { brl, diaMes, inteiro, porcento } from "../formato";

export function MetaAtual({ central }: { central: CentralResumo }) {
  const naRifa = percentual(central.rifaCentavos, central.metaCentavos);
  const nosAvulsos = Math.max(0, central.percentual - naRifa);
  const faltam = central.pontosFaltam;

  return (
    <section>
      <div className="current">
        <div>
          <div className="label" style={{ color: "var(--orange-soft)" }}>
            Meta atual ·{" "}
            {central.status === "concluida"
              ? "meta alcançada"
              : "rifa em andamento"}
          </div>
          <h2>{central.nome.toUpperCase()}</h2>
          <div className="big num">
            {brl(central.arrecadadoCentavos)}{" "}
            <span className="of" style={{ fontSize: "1rem" }}>
              de {brl(central.metaCentavos)}
            </span>
          </div>
          <div className="bar two" style={{ height: 16 }}>
            <span
              className="fill"
              style={{ width: `${naRifa}%`, minWidth: 0 }}
            />
            <span
              className="fill b"
              style={{
                left: `${naRifa}%`,
                width: `${nosAvulsos}%`,
                minWidth: 0,
              }}
            />
          </div>
          <div className="split num">
            <span>
              <i className="dot" style={{ background: "var(--orange)" }} />
              Rifa <b>{brl(central.rifaCentavos)}</b>
            </span>
            <span>
              <i className="dot" style={{ background: "var(--cyan)" }} />
              Ofertas avulsas <b>{brl(central.avulsoCentavos)}</b>
            </span>
            <span>
              <b>{porcento(central.percentual)}</b> desta central
            </span>
          </div>
          <div className="facts">
            <Fato
              rotulo="Valor do ponto"
              valor={brl(central.valorPontoCentavos)}
            />
            <Fato
              rotulo="Pontos vendidos"
              valor={inteiro(central.pontos)}
              apoio={
                faltam === 0
                  ? "meta alcançada"
                  : faltam === 1
                    ? "falta 1 ponto"
                    : `faltam ${inteiro(faltam)} pontos`
              }
            />
            <Fato
              rotulo="Prestação de contas"
              valor={
                central.prestacaoContas
                  ? `até ${diaMes(central.prestacaoContas)}`
                  : "a definir"
              }
            />
            <Fato rotulo="Sorteio" valor={diaMes(central.sorteio)} />
          </div>
        </div>
        <figure className="pix">
          <img src="/qrcode.jpeg" alt="QR Code do Pix para contribuir" />
          <figcaption>
            <b>Contribua pelo Pix</b>
            <span>Aponte a câmera do celular para o QR Code</span>
          </figcaption>
        </figure>
      </div>
    </section>
  );
}

function Fato({
  rotulo,
  valor,
  apoio,
}: {
  rotulo: string;
  valor: string;
  apoio?: string;
}) {
  return (
    <div className="fact">
      <div className="label">{rotulo}</div>
      <div className="v num">{valor}</div>
      {apoio && <div className="h num">{apoio}</div>}
    </div>
  );
}
