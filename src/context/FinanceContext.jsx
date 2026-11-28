import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';
import { CACHE_DATA_KEY, SESSION_HINT_KEY, hasSessionHint } from '../services/httpClient';
import { getCurrentUser } from '../services/usuarioApi';
import { getGamificacaoResumo, registrarCheckinDiario } from '../services/financasApi';

const initialUser = {
  name: '',
  email: '',
  phone: '',
  photoUrl: '',
  monthlyIncome: 0,
  initialBalance: 0,
  setupCompleted: false,
  hasPassword: true,
};

const FinanceContext = createContext(null);

function loadCachedUser() {
  try {
    const saved = localStorage.getItem(CACHE_DATA_KEY);
    if (!saved) return initialUser;
    const parsed = JSON.parse(saved);
    return { ...initialUser, ...(parsed.user || {}) };
  } catch {
    return initialUser;
  }
}

function persistCachedUser(usuario) {
  localStorage.setItem(CACHE_DATA_KEY, JSON.stringify({ user: usuario }));
}

function mapUsuarioFromApi(usuarioApi) {
  return {
    name: usuarioApi.nome || '',
    email: usuarioApi.email || '',
    phone: usuarioApi.telefone || '',
    photoUrl: usuarioApi.foto_url || '',
    monthlyIncome: Number(usuarioApi.renda_mensal || 0),
    initialBalance: Number(usuarioApi.saldo_inicial || 0),
    setupCompleted: Boolean(usuarioApi.configuracao_inicial_concluida),
    hasPassword: Boolean(usuarioApi.tem_senha),
  };
}

export function FinanceProvider({ children }) {
  const [user, setUser] = useState(loadCachedUser);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isAuthLoading, setIsAuthLoading] = useState(() => hasSessionHint());
  const [transacoesVersion, setTransacoesVersion] = useState(0);
  const [gamificacao, setGamificacao] = useState(null);
  const [checkinLoading, setCheckinLoading] = useState(false);
  const inFlightAuthRef = useRef(null);
  const nivelConhecidoRef = useRef(null);

  const refreshGamificacao = useCallback(async ({ notificarSubida = true } = {}) => {
    if (!hasSessionHint()) {
      nivelConhecidoRef.current = null;
      setGamificacao(null);
      return null;
    }

    try {
      const resumo = await getGamificacaoResumo();
      const nivelAnterior = nivelConhecidoRef.current;
      if (notificarSubida && nivelAnterior !== null && resumo.nivel > nivelAnterior) {
        toast.success(`Você subiu para o Nível ${resumo.nivel} · ${resumo.titulo_nivel}!`);
      }
      nivelConhecidoRef.current = resumo.nivel;
      setGamificacao(resumo);
      return resumo;
    } catch {
      return null;
    }
  }, []);

  const executarCheckinDiario = useCallback(async () => {
    if (!hasSessionHint() || checkinLoading) return null;

    setCheckinLoading(true);
    try {
      const resposta = await registrarCheckinDiario();
      if (resposta?.resumo) {
        nivelConhecidoRef.current = resposta.resumo.nivel;
        setGamificacao(resposta.resumo);
      }

      if (resposta?.ja_realizado_hoje) {
        toast.info('O radar de hoje já foi conferido!');
      } else {
        toast.success(`+${resposta?.xp_ganho || 15} XP · Radar do dia conferido!`);
        if (resposta?.subiu_nivel && resposta?.resumo) {
          toast.success(
            `Novo nível alcançado: Nv. ${resposta.resumo.nivel} · ${resposta.resumo.titulo_nivel}!`
          );
        }
      }
      return resposta;
    } catch (err) {
      toast.error(err.message || 'Erro ao registrar check-in diário.');
      return null;
    } finally {
      setCheckinLoading(false);
    }
  }, [checkinLoading]);

  const refreshUser = useCallback(async () => {
    if (!hasSessionHint()) {
      setUser(initialUser);
      setIsAuthenticated(false);
      setIsAuthLoading(false);
      nivelConhecidoRef.current = null;
      setGamificacao(null);
      return null;
    }

    // Deduplica chamadas simultâneas (ex.: StrictMode ou evento auth-changed + login) em uma única ida a /usuarios/me.
    if (inFlightAuthRef.current) {
      return inFlightAuthRef.current;
    }

    const requestPromise = (async () => {
      setIsAuthLoading(true);
      try {
        const usuarioApi = await getCurrentUser();
        const usuarioNormalizado = mapUsuarioFromApi(usuarioApi);

        setUser(usuarioNormalizado);
        persistCachedUser(usuarioNormalizado);
        setIsAuthenticated(true);
        void refreshGamificacao({ notificarSubida: false });
        return usuarioApi;
      } catch {
        localStorage.removeItem(SESSION_HINT_KEY);
        setUser(initialUser);
        setIsAuthenticated(false);
        nivelConhecidoRef.current = null;
        setGamificacao(null);
        return null;
      } finally {
        setIsAuthLoading(false);
        inFlightAuthRef.current = null;
      }
    })();

    inFlightAuthRef.current = requestPromise;
    return requestPromise;
  }, [refreshGamificacao]);

  useEffect(() => {
    if (hasSessionHint()) {
      void refreshUser();
    }

    const handleAuthChange = () => {
      void refreshUser();
    };

    window.addEventListener('auth-changed', handleAuthChange);
    return () => {
      window.removeEventListener('auth-changed', handleAuthChange);
    };
  }, [refreshUser]);

  useEffect(() => {
    if (transacoesVersion > 0 && isAuthenticated) {
      const timer = setTimeout(() => {
        void refreshGamificacao({ notificarSubida: true });
      }, 0);
      return () => clearTimeout(timer);
    }
    return undefined;
  }, [transacoesVersion, isAuthenticated, refreshGamificacao]);

  const updateUser = useCallback((camposAtualizados) => {
    setUser((usuarioAtual) => {
      const proximoUsuario = { ...usuarioAtual, ...camposAtualizados };
      persistCachedUser(proximoUsuario);
      return proximoUsuario;
    });
  }, []);

  const resetData = useCallback(() => {
    persistCachedUser(initialUser);
    setUser(initialUser);
    nivelConhecidoRef.current = null;
    setGamificacao(null);
  }, []);

  const notificarAtualizacaoTransacoes = useCallback(() => {
    setTransacoesVersion((versaoAtual) => versaoAtual + 1);
  }, []);

  const value = useMemo(
    () => ({
      user,
      isAuthenticated,
      isAuthLoading,
      transacoesVersion,
      gamificacao,
      checkinLoading,
      refreshUser,
      refreshGamificacao,
      executarCheckinDiario,
      updateUser,
      resetData,
      notificarAtualizacaoTransacoes,
    }),
    [
      user,
      isAuthenticated,
      isAuthLoading,
      transacoesVersion,
      gamificacao,
      checkinLoading,
      refreshUser,
      refreshGamificacao,
      executarCheckinDiario,
      updateUser,
      resetData,
      notificarAtualizacaoTransacoes,
    ]
  );

  return <FinanceContext.Provider value={value}>{children}</FinanceContext.Provider>;
}

export function useFinance() {
  const context = useContext(FinanceContext);
  if (!context) {
    throw new Error('useFinance deve ser usado dentro do FinanceProvider');
  }
  return context;
}
