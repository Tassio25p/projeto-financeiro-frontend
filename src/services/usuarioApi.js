import { defaultHeaders, request } from './httpClient';

export function getCurrentUser() {
  return request('/usuarios/me', {
    method: 'GET',
    headers: defaultHeaders(),
  });
}

export function updateCurrentUser(dadosUsuario) {
  return request('/usuarios/me', {
    method: 'PUT',
    headers: defaultHeaders(),
    body: JSON.stringify(dadosUsuario),
  });
}

export async function salvarConfiguracaoInicialApi(dadosConfiguracao) {
  return await request('/usuarios/configuracao-inicial', {
    method: 'PUT',
    headers: defaultHeaders(),
    body: JSON.stringify(dadosConfiguracao),
  });
}

export function atualizarSenhaApi(dadosSenha) {
  return request('/usuarios/senha', {
    method: 'PUT',
    headers: defaultHeaders(),
    body: JSON.stringify({
      senha_atual: dadosSenha.senhaAtual || null,
      nova_senha: dadosSenha.novaSenha,
    }),
  });
}
