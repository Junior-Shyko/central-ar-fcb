import { useEffect, useState, type FormEvent } from "react";
import type { Lancamento, Resumo } from "../../../server/src/dominio/tipos";
import { ErroApi, mensagemDe, pedir } from "../api";
import { brl, dataHora, diaMes, inteiro } from "../formato";
import { Mensagem, useEnvio } from "./envio";
import { guardarNome, lerNome } from "./nome";

interface Props {
  resumo: Resumo;
  /** Muda sempre que algo foi salvo, para recarregar a lista. */
  versao: number;
  aoMudar: () => void;
  aoSessaoExpirar: () => void;
}

interface Pagina {
  itens: Lancamento[];
  temMais: boolean;
}

export function Lista({ resumo, versao, aoMudar, aoSessaoExpirar }: Props) {
  const [limite, setLimite] = useState(10);
  const [pagina, setPagina] = useState<Pagina | null>(null);
  const [erro, setErro] = useState("");
  const [confirmando, setConfirmando] = useState<number | null>(null);
  const [nome, setNome] = useState(lerNome);
  const { enviando, aviso, setAviso, enviar } = useEnvio(aoSessaoExpirar);

  useEffect(() => {
    let atual = true;
    pedir<Pagina>(`/api/lancamentos?limite=${limite}`)
      .then((p) => {
        if (!atual) return;
        setPagina(p);
        setErro("");
      })
      .catch((e: unknown) => {
        if (!atual) return;
        if (e instanceof ErroApi && e.status === 401) aoSessaoExpirar();
        setErro(mensagemDe(e));
      });
    return () => {
      atual = false;
    };
    // aoSessaoExpirar não muda o que é buscado.
  }, [limite, versao]);

  const nomeDaCentral = (id: number) => resumo.centrais.find((c) => c.id === id)?.nome ?? "Central";

  function pedirConfirmacao(id: number) {
    setAviso(null);
    setNome(lerNome());
    setConfirmando(id);
  }

  async function excluir(evento: FormEvent, id: number) {
    evento.preventDefault();
    if (!nome.trim()) {
      setAviso({ texto: "Informe seu nome para excluir.", erro: true });
      return;
    }
    const ok = await enviar(
      () => pedir(`/api/lancamentos/${id}`, "DELETE", { excluidoPor: nome }),
      "Lançamento excluído.",
    );
    if (!ok) return;
    guardarNome(nome.trim());
    setConfirmando(null);
    aoMudar();
  }

  return (
    <div className="bloco">
      <h3 className="label">Últimos lançamentos</h3>
      {erro && <p className="msg err">{erro}</p>}
      {!pagina && !erro && <p className="note">Carregando…</p>}
      {pagina?.itens.length === 0 && <p className="note">Nenhum lançamento ainda.</p>}

      <ul className="lista">
        {pagina?.itens.map((l) => (
          <li key={l.id} className={l.excluidoEm ? "excluido" : undefined}>
            <div className="linha">
              <div className="info">
                <div className="quando num">
                  <b>{diaMes(l.data)}</b> · {nomeDaCentral(l.centralId)}
                </div>
                <div className="valores num">{descrever(l)}</div>
                <div className="meta">
                  Por {l.lancadoPor} em {dataHora(l.criadoEm)}
                  {l.observacao && ` · ${l.observacao}`}
                </div>
                {l.excluidoEm && (
                  <div className="meta marca">
                    Excluído por {l.excluidoPor} em {dataHora(l.excluidoEm)}
                  </div>
                )}
              </div>
              {!l.excluidoEm && confirmando !== l.id && (
                <button type="button" className="pequeno" onClick={() => pedirConfirmacao(l.id)}>
                  Excluir
                </button>
              )}
            </div>

            {confirmando === l.id && (
              <form className="confirma" onSubmit={(e) => void excluir(e, l.id)}>
                <p>Excluir este lançamento? Ele deixa de contar nos totais e fica registrado como excluído.</p>
                <div className="f">
                  <label htmlFor={`ex-${l.id}`}>Seu nome</label>
                  <input id={`ex-${l.id}`} type="text" maxLength={60} autoFocus value={nome} onChange={(e) => setNome(e.target.value)} />
                </div>
                <div className="actions">
                  <button type="submit" className="primary" disabled={enviando}>
                    {enviando ? "Excluindo…" : "Confirmar exclusão"}
                  </button>
                  <button type="button" disabled={enviando} onClick={() => setConfirmando(null)}>
                    Cancelar
                  </button>
                </div>
              </form>
            )}
          </li>
        ))}
      </ul>

      <div className="actions">
        {pagina?.temMais && limite < 500 && (
          <button type="button" className="pequeno" onClick={() => setLimite((n) => Math.min(500, n + 20))}>
            Mostrar mais
          </button>
        )}
        <Mensagem aviso={aviso} />
      </div>
    </div>
  );
}

function descrever(l: Lancamento): string {
  const sinal = (v: number) => (v < 0 ? "−" : "+");
  const partes: string[] = [];
  if (l.pontos !== 0) {
    const n = Math.abs(l.pontos);
    partes.push(`${sinal(l.pontos)}${inteiro(n)} ${n === 1 ? "ponto" : "pontos"}`);
  }
  if (l.avulsoCentavos !== 0) {
    partes.push(`${sinal(l.avulsoCentavos)}${brl(Math.abs(l.avulsoCentavos))} de oferta`);
  }
  return partes.join(" · ");
}
