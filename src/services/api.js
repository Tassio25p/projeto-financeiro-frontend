// URL base da API.
// No desenvolvimento local acessa diretamente o backend local (http://127.0.0.1:8000).
// Em produção na Vercel utiliza o proxy reverso (/api) para tornar cookies First-Party.
const API_URL = import.meta.env.DEV
  ? 'http://127.0.0.1:8000'
  : (import.meta.env.VITE_API_URL || '/api');



// Remove dados da sessão e realiza logout via API
export async function removeToken() {
  try {
    await logoutApi();
  } catch {
    // Ignora falhas de rede durante logout
  }
  localStorage.removeItem('token');
  localStorage.removeItem('financas-app-data-v2');
  localStorage.removeItem('financas-auth');
  sessionStorage.clear();
  window.dispatchEvent(new Event('auth-changed'));
}

export function logoutApi() {
  return request('/auth/logout', {
    method: 'POST',
    headers: getHeaders(),
  });
}

// Monta os headers padrão das requisições
function getHeaders() {
  const token = localStorage.getItem('token');
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

// Função genérica para fazer requisições enviando o cabeçalho Authorization Bearer
export async function request(endpoint, options = {}) {
  const token = localStorage.getItem('token');
  const url = `${API_URL}${endpoint}`;

  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  };

  const response = await fetch(url, {
    ...options,
    headers,
    credentials: 'include',
  });

  const contentType = response.headers.get('content-type');

  let data = null;

  if (contentType && contentType.includes('application/json')) {
    data = await response.json();
  }

  if (!response.ok) {
    const message = data?.detail || 'Erro ao comunicar com a API.';
    throw new Error(message);
  }

  return data;
}

// ==========================
// AUTENTICAÇÃO
// ==========================

// Client ID do Google OAuth 2.0
export const GOOGLE_CLIENT_ID = '122505319139-lvkr0ht69ub8il4fefuc9mou7nahe5tm.apps.googleusercontent.com';

export function registerUser(payload) {
  return request('/auth/register', {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify(payload),
  });
}

export async function loginUser(payload) {
  const data = await request('/auth/login', {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify(payload),
  });

  if (data?.access_token) {
    localStorage.setItem('token', data.access_token);
  }

  localStorage.removeItem('financas-app-data-v2');
  localStorage.removeItem('financas-auth');
  window.dispatchEvent(new Event('auth-changed'));

  return data;
}

export async function loginWithGoogleApi(credential) {
  const data = await request('/auth/google', {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify({ credential }),
  });

  if (data?.access_token) {
    localStorage.setItem('token', data.access_token);
  }

  localStorage.removeItem('financas-app-data-v2');
  localStorage.removeItem('financas-auth');
  window.dispatchEvent(new Event('auth-changed'));

  return data;
}

export function getCurrentUser() {
  return request('/usuarios/me', {
    method: 'GET',
    headers: getHeaders(),
  });
}

export function forgotPassword(payload) {

  return request('/auth/forgot-password', {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify(payload),
  });
}

export function verifyPin(payload) {
  return request('/auth/verify-pin', {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify(payload),
  });
}

export function resetPassword(payload) {
  return request('/auth/reset-password', {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify(payload),
  });
}

// ==========================
// CATEGORIAS
// ==========================

// Lista todas as categorias do usuário logado
export function getCategories() {
  return request('/categorias/', {
    method: 'GET',
    headers: getHeaders(true),
  });
}

// Cria uma nova categoria para o usuário logado
export function createCategory(payload) {
  return request('/categorias/', {
    method: 'POST',
    headers: getHeaders(true),
    body: JSON.stringify(payload),
  });
}

// Atualiza uma categoria existente
export function updateCategoryApi(id, payload) {
  return request(`/categorias/${id}`, {
    method: 'PUT',
    headers: getHeaders(true),
    body: JSON.stringify(payload),
  });
}

// Exclui uma categoria
export function deleteCategoryApi(id) {
  return request(`/categorias/${id}`, {
    method: 'DELETE',
    headers: getHeaders(true),
  });
}

// ==========================
// TRANSAÇÕES
// ==========================

// Lista todas as transações do usuário logado
export function getTransactions() {
  return request('/transacoes/', {
    method: 'GET',
    headers: getHeaders(true),
  });
}

// Cria uma nova transação
export function createTransaction(payload) {
  return request('/transacoes/', {
    method: 'POST',
    headers: getHeaders(true),
    body: JSON.stringify(payload),
  });
}

// Atualiza uma transação existente
export function updateTransactionApi(id, payload) {
  return request(`/transacoes/${id}`, {
    method: 'PUT',
    headers: getHeaders(true),
    body: JSON.stringify(payload),
  });
}

// Exclui uma transação
export function deleteTransactionApi(id) {
  return request(`/transacoes/${id}`, {
    method: 'DELETE',
    headers: getHeaders(true),
  });
}

// Alterna status da transação (pago vs pendente)
export function toggleTransactionStatusApi(id) {
  return request(`/transacoes/${id}/toggle-status`, {
    method: 'PATCH',
    headers: getHeaders(true),
  });
}


// ==========================
// USUÁRIO
// ==========================

export function updateCurrentUser(payload) {
  return request('/usuarios/me', {
    method: 'PUT',
    headers: getHeaders(true),
    body: JSON.stringify(payload),
  });
}

export async function salvarConfiguracaoInicialApi(dados) {
  return await request('/usuarios/configuracao-inicial', {
    method: 'PUT',
    headers: getHeaders(),
    body: JSON.stringify(dados),
  });
}

export function atualizarSenhaApi(payload) {
  return request('/usuarios/senha', {
    method: 'PUT',
    headers: getHeaders(true),
    body: JSON.stringify({
      senha_atual: payload.senhaAtual || null,
      nova_senha: payload.novaSenha,
    }),
  });
}

// ==========================
// DASHBOARD
// ==========================

// Busca resumo financeiro real do usuário logado
export function getDashboardSummary() {
  return request('/dashboard/resumo', {
    method: 'GET',
    headers: getHeaders(true),
  });
}

// ==========================
// METAS FINANCEIRAS
// ==========================

export function getGoals() {
  return request('/metas/', {
    method: 'GET',
    headers: getHeaders(true),
  });
}

export function createGoal(payload) {
  return request('/metas/', {
    method: 'POST',
    headers: getHeaders(true),
    body: JSON.stringify(payload),
  });
}

export function updateGoalApi(id, payload) {
  return request(`/metas/${id}`, {
    method: 'PUT',
    headers: getHeaders(true),
    body: JSON.stringify(payload),
  });
}

export function deleteGoalApi(id) {
  return request(`/metas/${id}`, {
    method: 'DELETE',
    headers: getHeaders(true),
  });
}

// ==========================
// ORÇAMENTOS
// ==========================

export function getBudgets() {
  return request('/orcamentos/', {
    method: 'GET',
    headers: getHeaders(true),
  });
}

export function createBudget(payload) {
  return request('/orcamentos/', {
    method: 'POST',
    headers: getHeaders(true),
    body: JSON.stringify(payload),
  });
}

export function updateBudgetApi(id, payload) {
  return request(`/orcamentos/${id}`, {
    method: 'PUT',
    headers: getHeaders(true),
    body: JSON.stringify(payload),
  });
}

export function deleteBudgetApi(id) {
  return request(`/orcamentos/${id}`, {
    method: 'DELETE',
    headers: getHeaders(true),
  });
}