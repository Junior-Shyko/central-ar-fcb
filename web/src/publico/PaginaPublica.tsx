import type { ReactNode } from "react";
import type { Resumo } from "../../../server/src/dominio/tipos";
import { BarraGeral } from "./BarraGeral";
import { Centrais } from "./Centrais";
import { Evolucao } from "./Evolucao";
import { Faixa } from "./Faixa";
import { Hero } from "./Hero";
import { MetaAtual } from "./MetaAtual";
import { Topo } from "./Topo";

interface Props {
  resumo: Resumo;
  /** Painel administrativo, quando aberto: fica entre o gráfico e o rodapé. */
  children?: ReactNode;
  textoBotaoAdmin: string;
  aoClicarAdmin: () => void;
  /** Só informado com a área administrativa aberta (sessão válida). */
  aoBaixarRelatorio?: () => void;
}

export function PaginaPublica({
  resumo,
  children,
  textoBotaoAdmin,
  aoClicarAdmin,
  aoBaixarRelatorio,
}: Props) {
  const atual = resumo.centrais.find((c) => c.id === resumo.centralAtualId);
  return (
    <div className="wrap">
      <Topo atualizadoEm={resumo.atualizadoEm} />
      <main>
        <Hero percentual={resumo.totais.percentual} prazo={resumo.prazoGeral} />
        <Faixa totais={resumo.totais} quantidade={resumo.centrais.length} />
        <BarraGeral resumo={resumo} />
        {atual && <MetaAtual central={atual} />}
        <Centrais centrais={resumo.centrais} />
        <Evolucao historico={resumo.historico} />
        {children}
      </main>
      <footer>
        <span>Igreja Família Campo de Boaz · Projeto Climatização</span>
        <span style={{ display: "flex", gap: 20 }}>
          <button type="button" className="admin-link" onClick={aoClicarAdmin}>
            {textoBotaoAdmin}
          </button>
          {aoBaixarRelatorio && (
            <button
              type="button"
              className="admin-link"
              onClick={aoBaixarRelatorio}
            >
              Baixar relatório
            </button>
          )}
        </span>
      </footer>
    </div>
  );
}
