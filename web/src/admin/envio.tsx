import { useState } from "react";
import { ErroApi, mensagemDe } from "../api";

export interface Aviso {
  texto: string;
  erro: boolean;
}

/** Controla o envio de uma ação do painel: ocupado, mensagem e sessão expirada. */
export function useEnvio(aoSessaoExpirar: () => void) {
  const [enviando, setEnviando] = useState(false);
  const [aviso, setAviso] = useState<Aviso | null>(null);

  async function enviar(acao: () => Promise<unknown>, sucesso: string): Promise<boolean> {
    setEnviando(true);
    setAviso(null);
    try {
      await acao();
      setAviso({ texto: sucesso, erro: false });
      return true;
    } catch (e) {
      if (e instanceof ErroApi && e.status === 401) aoSessaoExpirar();
      setAviso({ texto: mensagemDe(e), erro: true });
      return false;
    } finally {
      setEnviando(false);
    }
  }

  return { enviando, aviso, setAviso, enviar };
}

export function Mensagem({ aviso }: { aviso: Aviso | null }) {
  return (
    <span className={aviso?.erro ? "msg err" : "msg"} role="status">
      {aviso?.texto}
    </span>
  );
}
