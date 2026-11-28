import {
  clearSessionStorage,
  defaultHeaders,
  markSessionActive,
  request,
} from './httpClient';

export const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID || '';

export function registerUser(dadosUsuario) {
  return request('/auth/register', {
    method: 'POST',
    headers: defaultHeaders(),
    body: JSON.stringify(dadosUsuario),
  });
}

export async function loginUser(credenciais) {
  const resposta = await request('/auth/login', {
    method: 'POST',
    headers: defaultHeaders(),
    body: JSON.stringify(credenciais),
  });

  markSessionActive();
  return resposta;
}

export async function loginWithGoogleApi(credential) {
  const resposta = await request('/auth/google', {
    method: 'POST',
    headers: defaultHeaders(),
    body: JSON.stringify({ credential }),
  });

  markSessionActive();
  return resposta;
}

export function logoutApi() {
  return request('/auth/logout', {
    method: 'POST',
    headers: defaultHeaders(),
  });
}

export async function removeToken() {
  try {
    await logoutApi();
  } catch {
    // Ignora falhas de rede durante logout para garantir limpeza local da sessão
  }
  clearSessionStorage();
}

export function forgotPassword(dadosEmail) {
  return request('/auth/forgot-password', {
    method: 'POST',
    headers: defaultHeaders(),
    body: JSON.stringify(dadosEmail),
  });
}

export function verifyPin(dadosPin) {
  return request('/auth/verify-pin', {
    method: 'POST',
    headers: defaultHeaders(),
    body: JSON.stringify(dadosPin),
  });
}

export function resetPassword(dadosRedefinicao) {
  return request('/auth/reset-password', {
    method: 'POST',
    headers: defaultHeaders(),
    body: JSON.stringify(dadosRedefinicao),
  });
}
