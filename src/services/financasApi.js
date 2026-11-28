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

export function updateTransactionApi(transacaoId, dadosTransacao) {
  return request(`/transacoes/${transacaoId}`, {
    method: 'PUT',
    headers: defaultHeaders(),
    body: JSON.stringify(dadosTransacao),
  });
}

export function deleteTransactionApi(transacaoId) {
  return request(`/transacoes/${transacaoId}`, {
    method: 'DELETE',
    headers: defaultHeaders(),
  });
}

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
