export const MAX_ERROS = 5;
export const JANELA_MS = 15 * 60 * 1000;

export type Tentativa = { liberada: true; devolver: () => void } | { liberada: false; esperarMs: number };

/**
 * No máximo 5 códigos errados a cada 15 minutos por IP (janela deslizante, em memória).
 * A tentativa é contada antes de conferir o código e devolvida se ele estiver certo;
 * assim, vários pedidos simultâneos não passam juntos do limite.
 */
export function criarLimite(agora: () => number) {
  const porIp = new Map<string, number[]>();

  const recentes = (ip: string, limiteInferior: number) =>
    (porIp.get(ip) ?? []).filter((instante) => instante > limiteInferior);

  return {
    tentar(ip: string): Tentativa {
      const instante = agora();
      const corte = instante - JANELA_MS;

      // Evita que a memória cresça sem fim com IPs antigos.
      if (porIp.size > 1000) {
        for (const chave of porIp.keys()) {
          if (recentes(chave, corte).length === 0) porIp.delete(chave);
        }
      }

      const lista = recentes(ip, corte);
      if (lista.length >= MAX_ERROS) {
        porIp.set(ip, lista);
        return { liberada: false, esperarMs: lista[0]! + JANELA_MS - instante };
      }
      lista.push(instante);
      porIp.set(ip, lista);

      return {
        liberada: true,
        devolver: () => {
          const atual = porIp.get(ip);
          const posicao = atual?.indexOf(instante) ?? -1;
          if (posicao >= 0) atual!.splice(posicao, 1);
        },
      };
    },
  };
}
