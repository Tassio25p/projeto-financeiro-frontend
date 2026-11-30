import { useEffect, useRef, useState } from 'react';

function prefereMovimentoReduzido() {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Anima suavemente um valor numérico até o alvo usando requestAnimationFrame.
 * Quando desabilitado (ex.: Modo Privacidade ativo ou prefers-reduced-motion),
 * retorna o valor alvo diretamente sem animar.
 */
export function useCountUp(valorAlvo, duracao = 450, desabilitado = false) {
  const alvoNumerico = Number(valorAlvo || 0);
  const reduzido = prefereMovimentoReduzido();
  const [valorExibido, setValorExibido] = useState(alvoNumerico);
  const valorAnteriorRef = useRef(alvoNumerico);

  useEffect(() => {
    if (desabilitado || reduzido) {
      valorAnteriorRef.current = alvoNumerico;
      return;
    }

    const valorInicial = valorAnteriorRef.current;
    if (valorInicial === alvoNumerico) {
      return;
    }

    let frameId = null;
    let inicio = null;

    function animar(timestamp) {
      if (inicio === null) inicio = timestamp;
      const progressoBruto = Math.min(1, (timestamp - inicio) / duracao);
      const progressoSuave = 1 - Math.pow(1 - progressoBruto, 3);
      const proximoValor = valorInicial + (alvoNumerico - valorInicial) * progressoSuave;

      setValorExibido(proximoValor);

      if (progressoBruto < 1) {
        frameId = requestAnimationFrame(animar);
      } else {
        valorAnteriorRef.current = alvoNumerico;
      }
    }

    frameId = requestAnimationFrame(animar);
    return () => {
      if (frameId !== null) {
        cancelAnimationFrame(frameId);
      }
      valorAnteriorRef.current = alvoNumerico;
    };
  }, [alvoNumerico, duracao, desabilitado, reduzido]);

  return desabilitado || reduzido ? alvoNumerico : valorExibido;
}
