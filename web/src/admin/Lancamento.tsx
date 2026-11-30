import { useState, type FormEvent } from "react";
import { hojeEmFortaleza } from "../../../server/src/dominio/datas";
import type { Resumo } from "../../../server/src/dominio/tipos";
import { pedir } from "../api";
import { brl, inteiro, porcento } from "../formato";
import { Mensagem, useEnvio } from "./envio";
import { guardarNome, lerNome } from "./nome";
import { lerDelta, simular } from "./previa";

interface Props {
  resumo: Resumo;
  aoSalvar: () => void;
  aoSessaoExpirar: () => void;
}

export function Lancamento({ resumo, aoSalvar, aoSessaoExpirar }: Props) {
  const [escolhida, setEscolhida] = useState<number | null>(null);
  const [data, setData] = useState(() => hojeEmFortaleza());
  const [pontos, setPontos] = useState("");
  const [avulso, setAvulso] = useState("");
  const [correcao, setCorrecao] = useState(false);
  const [observacao, setObservacao] = useState("");
  const [lancadoPor, setLancadoPor] = useState(lerNome);
  const { enviando, aviso, setAviso, enviar } = useEnvio(aoSessaoExpirar);

  // Sem escolha manual, acompanha a meta atual.
  const centralId = escolhida ?? resumo.centralAtualId;
  const delta = lerDelta(pontos, avulso, correcao);
  const vazio = typeof delta !== "string" && delta.pontos === 0 && delta.avulsoCentavos === 0;
  const previa = typeof delta === "string" ? null : simular(resumo, centralId, {}, delta);
  const negativo = previa !== null && (previa.central.pontos < 0 || previa.central.avulsoCentavos < 0);

  async function salvar(evento: FormEvent) {
    evento.preventDefault();
    const problema =
      typeof delta === "string"
        ? delta
        : vazio
          ? "Informe pontos vendidos ou um valor de oferta."
          : negativo
            ? "A correção é maior do que o que a central tem."
            : !data
              ? "Informe a data."
              : !lancadoPor.trim()
                ? "Informe quem está lançando."
                : null;
    if (problema !== null || typeof delta === "string") {
      setAviso({ texto: problema!, erro: true });
      return;
    }

    const salvo = await enviar(
      () => pedir("/api/lancamentos", "POST", { centralId, data, ...delta, observacao, lancadoPor }),
      "Lançamento salvo. A página já mostra os novos números.",
    );
    if (!salvo) return;
    guardarNome(lancadoPor.trim());
    // Volta para hoje, para o próximo lançamento não sair com uma data antiga.
    setData(hojeEmFortaleza());
    setPontos("");
    setAvulso("");
    setObservacao("");
    setCorrecao(false);
    aoSalvar();
  }

  return (
    <form className="today" onSubmit={salvar} onChange={() => setAviso(null)} noValidate>
      <h3 className="label" style={{ color: "var(--orange-soft)" }}>
        Lançamento do dia
      </h3>
      <div className="grid">
        <div className="f">
          <label htmlFor="l-central">Central</label>
          <select id="l-central" value={centralId} onChange={(e) => setEscolhida(Number(e.target.value))}>
            {resumo.centrais.map((c) => (
              <option key={c.id} value={c.id}>
                {c.nome}
                {c.id === resumo.centralAtualId ? " (meta atual)" : ""}
              </option>
            ))}
          </select>
        </div>
        <div className="f">
          <label htmlFor="l-data">Data</label>
          <input id="l-data" type="date" value={data} max={hojeEmFortaleza()} onChange={(e) => setData(e.target.value)} />
        </div>
        <div className="f">
          <label htmlFor="l-por">Lançado por</label>
          <input id="l-por" type="text" maxLength={60} autoComplete="name" value={lancadoPor} onChange={(e) => setLancadoPor(e.target.value)} />
        </div>
        <div className="f">
          <label htmlFor="l-pontos">Pontos vendidos</label>
          <input id="l-pontos" type="text" inputMode="numeric" placeholder="0" value={pontos} onChange={(e) => setPontos(e.target.value)} />
        </div>
        <div className="f">
          <label htmlFor="l-avulso">Oferta avulsa (R$)</label>
          <input id="l-avulso" type="text" inputMode="decimal" placeholder="0,00" value={avulso} onChange={(e) => setAvulso(e.target.value)} />
          <span className="h">Valores fora da rifa</span>
        </div>
        <div className="f">
          <label htmlFor="l-obs">Observação (opcional)</label>
          <input id="l-obs" type="text" maxLength={300} value={observacao} onChange={(e) => setObservacao(e.target.value)} />
        </div>
      </div>

      <label className="check">
        <input type="checkbox" checked={correcao} onChange={(e) => setCorrecao(e.target.checked)} />
        É uma correção: subtrair estes valores
      </label>

      <p className="preview num" aria-live="polite">
        {previa === null ? (
          <span className="msg err">{delta as string}</span>
        ) : (
          <>
            {vazio ? "Agora" : "Depois de salvar"}: <b>{previa.central.nome}</b> fica com{" "}
            <b>{inteiro(previa.central.pontos)} pontos</b> ({brl(previa.central.rifaCentavos)}) +{" "}
            <b>{brl(previa.central.avulsoCentavos)}</b> avulsos = <b>{brl(previa.central.arrecadadoCentavos)}</b> (
            {porcento(previa.central.percentual)}). Total da campanha:{" "}
            {!vazio && <>{brl(resumo.totais.arrecadadoCentavos)} → </>}
            <b>{brl(previa.totais.arrecadadoCentavos)}</b> ({porcento(previa.totais.percentual)}).
            {negativo && <span className="msg err"> A correção é maior do que o que a central tem.</span>}
          </>
        )}
      </p>

      <div className="actions">
        <button type="submit" className="primary" disabled={enviando}>
          {enviando ? "Salvando…" : "Salvar lançamento"}
        </button>
        <Mensagem aviso={aviso} />
      </div>
    </form>
  );
}
