import { useEffect, useRef, useState } from "react";
import type { Resumo } from "../../../server/src/dominio/tipos";
import { pedir } from "../api";
import { ConfigCentrais } from "./ConfigCentrais";
import { ConfigGeral } from "./ConfigGeral";
import { Mensagem, useEnvio } from "./envio";
import { Lancamento } from "./Lancamento";
import { Lista } from "./Lista";

interface Props {
  resumo: Resumo;
  aoMudar: () => void;
  aoSair: () => void;
  aoSessaoExpirar: () => void;
}

export function Painel({ resumo, aoMudar, aoSair, aoSessaoExpirar }: Props) {
  const [versao, setVersao] = useState(0);
  const caixa = useRef<HTMLDivElement>(null);
  const { enviando, aviso, enviar } = useEnvio(aoSessaoExpirar);

  useEffect(() => {
    caixa.current?.scrollIntoView({ behavior: "smooth" });
  }, []);

  function salvou() {
    setVersao((v) => v + 1);
    aoMudar();
  }

  async function sair() {
    if (await enviar(() => pedir("/api/logout", "POST"), "Até logo.")) aoSair();
  }

  const comum = { resumo, aoSessaoExpirar };

  return (
    <div className="admin" ref={caixa}>
      <div className="cabeca">
        <div>
          <div className="label" style={{ color: "var(--cyan)" }}>
            Somente administradores financeiros
          </div>
          <h2>Atualizar arrecadação</h2>
        </div>
        <div className="actions">
          <Mensagem aviso={aviso} />
          <button type="button" disabled={enviando} onClick={() => void sair()}>
            Sair
          </button>
        </div>
      </div>
      <Lancamento {...comum} aoSalvar={salvou} />
      <Lista {...comum} versao={versao} aoMudar={salvou} />
      <ConfigCentrais {...comum} aoSalvar={salvou} />
      <ConfigGeral {...comum} aoSalvar={salvou} />
    </div>
  );
}
