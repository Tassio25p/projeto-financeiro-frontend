import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { CACHE_DATA_KEY, SESSION_HINT_KEY, hasSessionHint } from '../services/httpClient';
import { getCurrentUser } from '../services/usuarioApi';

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
  const inFlightAuthRef = useRef(null);

  const refreshUser = useCallback(async () => {
    if (!hasSessionHint()) {
      setUser(initialUser);
      setIsAuthenticated(false);
      setIsAuthLoading(false);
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
        return usuarioApi;
      } catch {
        localStorage.removeItem(SESSION_HINT_KEY);
        setUser(initialUser);
        setIsAuthenticated(false);
        return null;
      } finally {
        setIsAuthLoading(false);
        inFlightAuthRef.current = null;
      }
    })();

    inFlightAuthRef.current = requestPromise;
    return requestPromise;
  }, []);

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
  }, []);

  const value = useMemo(
    () => ({
      user,
      isAuthenticated,
      isAuthLoading,
      refreshUser,
      updateUser,
      resetData,
    }),
    [user, isAuthenticated, isAuthLoading, refreshUser, updateUser, resetData]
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
