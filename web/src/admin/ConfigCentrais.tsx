import { useState, type FormEvent } from "react";
import type { CentralResumo, Resumo } from "../../../server/src/dominio/tipos";
import { pedir } from "../api";
import { brl, campoReais, inteiro, lerReais } from "../formato";
import { Mensagem, useEnvio } from "./envio";
import { simular } from "./previa";

interface Props {
  resumo: Resumo;
  aoSalvar: () => void;
  aoSessaoExpirar: () => void;
}

export function ConfigCentrais({ resumo, aoSalvar, aoSessaoExpirar }: Props) {
  const [escolhida, setEscolhida] = useState<number | null>(null);
  const envio = useEnvio(aoSessaoExpirar);
  const central = resumo.centrais.find((c) => c.id === (escolhida ?? resumo.centralAtualId))!;
  // Recria o formulário quando a central escolhida (ou o que está salvo nela) muda.
  const chave = JSON.stringify([
    central.id,
    central.nome,
    central.metaCentavos,
    central.valorPontoCentavos,
    central.prestacaoContas,
    central.sorteio,
  ]);

  return (
    <div className="bloco">
      <h3 className="label">Configuração das centrais</h3>
      <div className="grid">
        <div className="f">
          <label htmlFor="c-qual">Central que você está editando</label>
          <select
            id="c-qual"
            value={central.id}
            onChange={(e) => {
              envio.setAviso(null);
              setEscolhida(Number(e.target.value));
            }}
          >
            {resumo.centrais.map((c) => (
              <option key={c.id} value={c.id}>
                {c.nome}
              </option>
            ))}
          </select>
        </div>
      </div>
      <Formulario key={chave} central={central} resumo={resumo} envio={envio} aoSalvar={aoSalvar} />
    </div>
  );
}

function Formulario({
  central,
  resumo,
  envio,
  aoSalvar,
}: {
  central: CentralResumo;
  resumo: Resumo;
  envio: ReturnType<typeof useEnvio>;
  aoSalvar: () => void;
}) {
  const [nome, setNome] = useState(central.nome);
  const [meta, setMeta] = useState(campoReais(central.metaCentavos));
  const [valor, setValor] = useState(campoReais(central.valorPontoCentavos));
  const [prestacao, setPrestacao] = useState(central.prestacaoContas ?? "");
  const [sorteio, setSorteio] = useState(central.sorteio ?? "");

  const metaCentavos = lerReais(meta);
  const valorPontoCentavos = lerReais(valor);
  const mudouValor =
    valorPontoCentavos !== null &&
    valorPontoCentavos > 0 &&
    valorPontoCentavos !== central.valorPontoCentavos &&
    central.pontos !== 0;
  const previa = mudouValor ? simular(resumo, central.id, { valorPontoCentavos }) : null;

  async function salvar(evento: FormEvent) {
    evento.preventDefault();
    const problema = !nome.trim()
      ? "Informe o nome da central."
      : metaCentavos === null || metaCentavos <= 0
        ? "Meta: digite um valor maior que zero."
        : valorPontoCentavos === null || valorPontoCentavos <= 0
          ? "Valor do ponto: digite um valor maior que zero."
          : null;
    if (problema) {
      envio.setAviso({ texto: problema, erro: true });
      return;
    }
    const salvo = await envio.enviar(
      () =>
        pedir(`/api/centrais/${central.id}`, "PUT", {
          nome,
          metaCentavos,
          valorPontoCentavos,
          prestacaoContas: prestacao || null,
          sorteio: sorteio || null,
        }),
      "Central salva.",
    );
    if (salvo) aoSalvar();
  }

  return (
    <form onSubmit={salvar} onChange={() => envio.setAviso(null)} noValidate>
      <div className="grid">
        <div className="f">
          <label htmlFor="c-nome">Nome da central</label>
          <input id="c-nome" type="text" maxLength={60} value={nome} onChange={(e) => setNome(e.target.value)} />
        </div>
        <div className="f">
          <label htmlFor="c-meta">Meta desta central (R$)</label>
          <input id="c-meta" type="text" inputMode="decimal" value={meta} onChange={(e) => setMeta(e.target.value)} />
        </div>
        <div className="f">
          <label htmlFor="c-valor">Valor do ponto (R$)</label>
          <input id="c-valor" type="text" inputMode="decimal" value={valor} onChange={(e) => setValor(e.target.value)} />
        </div>
        <div className="f">
          <label htmlFor="c-prestacao">Prestação de contas até</label>
          <input id="c-prestacao" type="date" value={prestacao} onChange={(e) => setPrestacao(e.target.value)} />
        </div>
        <div className="f">
          <label htmlFor="c-sorteio">Data do sorteio</label>
          <input id="c-sorteio" type="date" value={sorteio} onChange={(e) => setSorteio(e.target.value)} />
        </div>
      </div>

      {previa && (
        <p className="alerta num" role="alert">
          <b>Atenção:</b> mudar o valor do ponto recalcula os {inteiro(central.pontos)} pontos já vendidos. A rifa
          desta central passa de <b>{brl(central.rifaCentavos)}</b> para <b>{brl(previa.central.rifaCentavos)}</b> e o
          total da campanha, de <b>{brl(resumo.totais.arrecadadoCentavos)}</b> para{" "}
          <b>{brl(previa.totais.arrecadadoCentavos)}</b>. O gráfico de evolução também muda.
        </p>
      )}

      <div className="actions">
        <button type="submit" className="primary" disabled={envio.enviando}>
          {envio.enviando ? "Salvando…" : "Salvar central"}
        </button>
        <Mensagem aviso={envio.aviso} />
      </div>
    </form>
  );
}
