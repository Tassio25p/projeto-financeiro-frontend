import { defaultHeaders, request } from './httpClient';

// Categorias
export function getCategories() {
  return request('/categorias/', {
    method: 'GET',
    headers: defaultHeaders(),
  });
}

export function createCategory(dadosCategoria) {
  return request('/categorias/', {
    method: 'POST',
    headers: defaultHeaders(),
    body: JSON.stringify(dadosCategoria),
  });
}

export function updateCategoryApi(categoriaId, dadosCategoria) {
  return request(`/categorias/${categoriaId}`, {
    method: 'PUT',
    headers: defaultHeaders(),
    body: JSON.stringify(dadosCategoria),
  });
}

export function deleteCategoryApi(categoriaId) {
  return request(`/categorias/${categoriaId}`, {
    method: 'DELETE',
    headers: defaultHeaders(),
  });
}

// Transações
export function getTransactions() {
  return request('/transacoes/', {
    method: 'GET',
    headers: defaultHeaders(),
  });
}

export function createTransaction(dadosTransacao) {
  return request('/transacoes/', {
    method: 'POST',
    headers: defaultHeaders(),
    body: JSON.stringify(dadosTransacao),
  });
}

export function updateTransactionApi(transacaoId, dadosTransacao, escopo = 'apenas_esta') {
  const query = escopo ? `?escopo=${encodeURIComponent(escopo)}` : '';
  return request(`/transacoes/${transacaoId}${query}`, {
    method: 'PUT',
    headers: defaultHeaders(),
    body: JSON.stringify(dadosTransacao),
  });
}

export function deleteTransactionApi(transacaoId, escopo = 'apenas_esta') {
  const query = escopo ? `?escopo=${encodeURIComponent(escopo)}` : '';
  return request(`/transacoes/${transacaoId}${query}`, {
    method: 'DELETE',
    headers: defaultHeaders(),
  });
}

export const updateTransaction = updateTransactionApi;
export const deleteTransaction = deleteTransactionApi;

export function toggleTransactionStatusApi(transacaoId) {
  return request(`/transacoes/${transacaoId}/toggle-status`, {
    method: 'PATCH',
    headers: defaultHeaders(),
  });
}

// Dashboard
export function getDashboardSummary() {
  return request('/dashboard/resumo', {
    method: 'GET',
    headers: defaultHeaders(),
  });
}

export function getProjecaoFluxo(meses = 6) {
  return request(`/dashboard/projecao?meses=${meses}`, {
    method: 'GET',
    headers: defaultHeaders(),
  });
}

// Metas financeiras
export function getGoals() {
  return request('/metas/', {
    method: 'GET',
    headers: defaultHeaders(),
  });
}

export function createGoal(dadosMeta) {
  return request('/metas/', {
    method: 'POST',
    headers: defaultHeaders(),
    body: JSON.stringify(dadosMeta),
  });
}

export function updateGoalApi(metaId, dadosMeta) {
  return request(`/metas/${metaId}`, {
    method: 'PUT',
    headers: defaultHeaders(),
    body: JSON.stringify(dadosMeta),
  });
}

export function deleteGoalApi(metaId) {
  return request(`/metas/${metaId}`, {
    method: 'DELETE',
    headers: defaultHeaders(),
  });
}

// Orçamentos
export function getBudgets() {
  return request('/orcamentos/', {
    method: 'GET',
    headers: defaultHeaders(),
  });
}

export function createBudget(dadosOrcamento) {
  return request('/orcamentos/', {
    method: 'POST',
    headers: defaultHeaders(),
    body: JSON.stringify(dadosOrcamento),
  });
}

export function updateBudgetApi(orcamentoId, dadosOrcamento) {
  return request(`/orcamentos/${orcamentoId}`, {
    method: 'PUT',
    headers: defaultHeaders(),
    body: JSON.stringify(dadosOrcamento),
  });
}

export function deleteBudgetApi(orcamentoId) {
  return request(`/orcamentos/${orcamentoId}`, {
    method: 'DELETE',
    headers: defaultHeaders(),
  });
}

// Importação de Extratos (CSV e OFX)
export function previewImportacaoExtrato(arquivo) {
  const formData = new FormData();
  formData.append('arquivo', arquivo);

  return request('/transacoes/importar/preview', {
    method: 'POST',
    body: formData,
  });
}

export function confirmarImportacaoExtrato(itens) {
  return request('/transacoes/importar/confirmar', {
    method: 'POST',
    headers: defaultHeaders(),
    body: JSON.stringify({ itens }),
  });
}

// Gamificação (Radar Vivo)
export function getGamificacaoResumo() {
  return request('/gamificacao/resumo', {
    method: 'GET',
    headers: defaultHeaders(),
  });
}

export function registrarCheckinDiario() {
  return request('/gamificacao/checkin', {
    method: 'POST',
    headers: defaultHeaders(),
  });
}
