import { useEffect, useRef, useState, type FormEvent } from "react";
import { mensagemDe, pedir } from "../api";

interface Props {
  /** Explicação extra, por exemplo quando a sessão expira. */
  motivo?: string;
  aoEntrar: () => void;
  aoCancelar: () => void;
}

export function ModalCodigo({ motivo, aoEntrar, aoCancelar }: Props) {
  const janela = useRef<HTMLDialogElement>(null);
  const campo = useRef<HTMLInputElement>(null);
  const [codigo, setCodigo] = useState("");
  const [erro, setErro] = useState("");
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    const dialogo = janela.current!;
    if (!dialogo.open) dialogo.showModal();
    campo.current?.focus();
    return () => dialogo.close();
  }, []);

  async function entrar(evento: FormEvent) {
    evento.preventDefault();
    if (!codigo) {
      setErro("Digite o código de acesso.");
      return;
    }
    setEnviando(true);
    setErro("");
    try {
      await pedir("/api/auth", "POST", { codigo });
      aoEntrar();
    } catch (e) {
      setErro(mensagemDe(e));
      setEnviando(false);
      campo.current?.select();
    }
  }

  return (
    <dialog
      ref={janela}
      className="modal"
      aria-labelledby="modal-titulo"
      // Fecha pelo Esc. O teste de "open" ignora o fechamento da própria limpeza do efeito.
      onClose={(e) => {
        if (!e.currentTarget.open) aoCancelar();
      }}
    >
      <form onSubmit={entrar} noValidate>
        <div className="label" style={{ color: "var(--cyan)" }}>
          Área administrativa
        </div>
        <h2 id="modal-titulo">Código de acesso</h2>
        {motivo && <p className="note">{motivo}</p>}
        <div className="f">
          <label htmlFor="codigo">Digite o código</label>
          <input
            ref={campo}
            id="codigo"
            type="password"
            autoComplete="current-password"
            value={codigo}
            onChange={(e) => setCodigo(e.target.value)}
          />
        </div>
        <p className="msg err" role="alert">
          {erro}
        </p>
        <div className="actions">
          <button type="submit" className="primary" disabled={enviando}>
            {enviando ? "Conferindo…" : "Entrar"}
          </button>
          <button type="button" onClick={aoCancelar}>
            Cancelar
          </button>
        </div>
      </form>
    </dialog>
  );
}
