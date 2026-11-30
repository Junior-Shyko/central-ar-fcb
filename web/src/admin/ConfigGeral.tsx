import { useState, type FormEvent } from "react";
import type { Resumo } from "../../../server/src/dominio/tipos";
import { pedir } from "../api";
import { Mensagem, useEnvio } from "./envio";

interface Props {
  resumo: Resumo;
  aoSalvar: () => void;
  aoSessaoExpirar: () => void;
}

export function ConfigGeral({ resumo, aoSalvar, aoSessaoExpirar }: Props) {
  // null = não mexido, mostra o que está salvo.
  const [atual, setAtual] = useState<number | null>(null);
  const [prazo, setPrazo] = useState<string | null>(null);
  const { enviando, aviso, setAviso, enviar } = useEnvio(aoSessaoExpirar);

  async function salvar(evento: FormEvent) {
    evento.preventDefault();
    const prazoGeral = prazo ?? resumo.prazoGeral;
    if (!prazoGeral.trim()) {
      setAviso({ texto: "Informe o prazo geral.", erro: true });
      return;
    }
    const salvo = await enviar(
      () =>
        pedir("/api/config", "PUT", { centralAtualId: atual ?? resumo.centralAtualId, prazoGeral }),
      "Meta atual e prazo salvos.",
    );
    if (salvo) aoSalvar();
  }

  return (
    <form className="bloco" onSubmit={salvar} onChange={() => setAviso(null)} noValidate>
      <h3 className="label">Meta atual e prazo</h3>
      <div className="grid">
        <div className="f">
          <label htmlFor="g-atual">Meta atual (aparece em destaque)</label>
          <select id="g-atual" value={atual ?? resumo.centralAtualId} onChange={(e) => setAtual(Number(e.target.value))}>
            {resumo.centrais.map((c) => (
              <option key={c.id} value={c.id}>
                {c.nome}
              </option>
            ))}
          </select>
        </div>
        <div className="f">
          <label htmlFor="g-prazo">Prazo geral (texto do anel)</label>
          <input id="g-prazo" type="text" maxLength={30} value={prazo ?? resumo.prazoGeral} onChange={(e) => setPrazo(e.target.value)} />
          <span className="h">Aparece como “Meta até …”</span>
        </div>
      </div>
      <div className="actions">
        <button type="submit" className="primary" disabled={enviando}>
          {enviando ? "Salvando…" : "Salvar"}
        </button>
        <Mensagem aviso={aviso} />
      </div>
    </form>
  );
}
