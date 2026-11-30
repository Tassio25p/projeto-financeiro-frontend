// O prefixo /api mantém o cookie HttpOnly como same-site via proxy (Vite em dev e Vercel em produção).
const API_URL = import.meta.env.VITE_API_URL || '/api';

// Flag não sensível que evita disparar /usuarios/me (e acordar o Render no cold start) na tela de login quando deslogado.
export const SESSION_HINT_KEY = 'has_session';
export const CACHE_DATA_KEY = 'financas-app-data-v2';

const PUBLIC_ROUTES = ['/', '/login', '/registro', '/recuperar-senha'];
const AUTH_LOGIN_ENDPOINTS = ['/auth/login', '/auth/google'];

export function hasSessionHint() {
  return localStorage.getItem(SESSION_HINT_KEY) === '1';
}

export function markSessionActive() {
  localStorage.setItem(SESSION_HINT_KEY, '1');
  localStorage.removeItem('token');
  localStorage.removeItem(CACHE_DATA_KEY);
  localStorage.removeItem('financas-auth');
  window.dispatchEvent(new Event('auth-changed'));
}

export function clearSessionStorage() {
  localStorage.removeItem(SESSION_HINT_KEY);
  localStorage.removeItem('token');
  localStorage.removeItem(CACHE_DATA_KEY);
  localStorage.removeItem('financas-auth');
  sessionStorage.clear();
  window.dispatchEvent(new Event('auth-changed'));
}

export function defaultHeaders() {
  return {
    'Content-Type': 'application/json',
  };
}

export async function request(endpoint, options = {}) {
  const url = `${API_URL}${endpoint}`;
  const ehFormData = options.body instanceof FormData;

  const headers = {
    ...(ehFormData ? {} : defaultHeaders()),
    ...options.headers,
  };

  const response = await fetch(url, {
    ...options,
    headers,
    credentials: 'include',
  });

  if (response.status === 401 && !AUTH_LOGIN_ENDPOINTS.includes(endpoint)) {
    const tinhaDadosSessao = Boolean(
      localStorage.getItem(SESSION_HINT_KEY) || localStorage.getItem(CACHE_DATA_KEY)
    );

    localStorage.removeItem(SESSION_HINT_KEY);
    localStorage.removeItem('token');
    localStorage.removeItem(CACHE_DATA_KEY);

    if (tinhaDadosSessao) {
      window.dispatchEvent(new Event('auth-changed'));
    }

    if (!PUBLIC_ROUTES.includes(window.location.pathname)) {
      window.location.replace('/login');
    }
  }

  const contentType = response.headers.get('content-type');
  let payload = null;

  if (contentType && contentType.includes('application/json')) {
    payload = await response.json();
  }

  if (!response.ok) {
    const mensagemErro =
      payload?.detail ||
      (response.status === 429
        ? 'Muitas tentativas em sequência. Aguarde um minuto e tente novamente.'
        : payload?.error) ||
      'Erro ao comunicar com a API.';
    const erro = new Error(mensagemErro);
    erro.status = response.status;
    throw erro;
  }

  if (contentType && contentType.includes('text/html')) {
    throw new Error(
      'Resposta inesperada do servidor (HTML em vez de JSON). Verifique a configuração do proxy /api.'
    );
  }

  return payload;
}
