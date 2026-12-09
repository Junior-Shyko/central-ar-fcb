import { useCallback, useEffect, useState } from "react";
import type { Resumo } from "../../server/src/dominio/tipos";
import { ModalCodigo } from "./admin/ModalCodigo";
import { Painel } from "./admin/Painel";
import { baixarRelatorio } from "./admin/relatorio";
import { buscarResumo, mensagemDe, pedir } from "./api";
import { PaginaPublica } from "./publico/PaginaPublica";

export function App() {
  const [resumo, setResumo] = useState<Resumo | null>(null);
  const [erro, setErro] = useState("");
  const [painelAberto, setPainelAberto] = useState(false);
  const [modal, setModal] = useState<{ motivo?: string } | null>(null);

  const carregar = useCallback(async () => {
    try {
      setResumo(await buscarResumo());
      setErro("");
    } catch (e) {
      setErro(mensagemDe(e));
    }
  }, []);

  useEffect(() => {
    void carregar();
  }, [carregar]);

  async function clicarAdmin() {
    if (painelAberto) {
      setPainelAberto(false);
      return;
    }
    // Com a sessão ainda válida, não pede o código de novo.
    const { autenticado } = await pedir<{ autenticado: boolean }>("/api/sessao").catch(() => ({
      autenticado: false,
    }));
    if (autenticado) setPainelAberto(true);
    else setModal({});
  }

  if (!resumo) {
    return (
      <div className="estado" role="status">
        {erro ? (
          <>
            <p>{erro}</p>
            <button type="button" onClick={() => void carregar()}>
              Tentar de novo
            </button>
          </>
        ) : (
          <p>Carregando…</p>
        )}
      </div>
    );
  }

  return (
    <>
      <PaginaPublica
        resumo={resumo}
        textoBotaoAdmin={painelAberto ? "Fechar área administrativa" : "Área administrativa"}
        aoClicarAdmin={() => void clicarAdmin()}
        aoBaixarRelatorio={
          painelAberto
            ? () => void baixarRelatorio(resumo).catch((e) => setErro(mensagemDe(e)))
            : undefined
        }
      >
        {erro && (
          <p className="msg err" role="alert">
            Não foi possível atualizar os números na tela: {erro}{" "}
            <button type="button" className="admin-link" onClick={() => void carregar()}>
              Tentar de novo
            </button>
          </p>
        )}
        {painelAberto && (
          <Painel
            resumo={resumo}
            aoMudar={() => void carregar()}
            aoSair={() => setPainelAberto(false)}
            // O painel continua montado para não perder o que foi digitado.
            aoSessaoExpirar={() => setModal({ motivo: "Sua sessão expirou. Entre de novo para continuar." })}
          />
        )}
      </PaginaPublica>
      {modal && (
        <ModalCodigo
          motivo={modal.motivo}
          aoEntrar={() => {
            setModal(null);
            setPainelAberto(true);
          }}
          aoCancelar={() => {
            setModal(null);
            setPainelAberto(false);
          }}
        />
      )}
    </>
  );
}
