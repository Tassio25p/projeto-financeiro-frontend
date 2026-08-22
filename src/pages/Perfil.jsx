import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { Lock, ShieldCheck, KeyRound } from 'lucide-react';
import { useFinance } from '../context/FinanceContext';
import { usePrivacy } from '../context/PrivacyContext';
import { removeToken, updateCurrentUser, getCurrentUser, getDashboardSummary, atualizarSenhaApi } from '../services/api';

export default function Perfil() {
  const navigate = useNavigate();
  const { user, updateUser } = useFinance();
  const { formatAmount } = usePrivacy();

  const [form, setForm] = useState({
    name: user?.name || '',
    email: user?.email || '',
    phone: user?.phone || '',
    monthlyIncome: user?.monthlyIncome || '',
    initialBalance: user?.initialBalance || '',
    photoUrl: user?.photoUrl || '',
  });

  const [hasPassword, setHasPassword] = useState(true);
  const [passwordForm, setPasswordForm] = useState({
    senhaAtual: '',
    novaSenha: '',
    confirmarNovaSenha: '',
  });
  const [savingPassword, setSavingPassword] = useState(false);

  const [currentBalance, setCurrentBalance] = useState(0);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    async function loadProfileData() {
      try {
        setLoading(true);
        const [userData, dashboardData] = await Promise.all([
          getCurrentUser(),
          getDashboardSummary(),
        ]);

        setForm({
          name: userData.nome || '',
          email: userData.email || '',
          phone: userData.telefone || '',
          monthlyIncome: userData.renda_mensal || '',
          initialBalance: userData.saldo_inicial || '',
          photoUrl: userData.foto_url || '',
        });

        setHasPassword(Boolean(userData.tem_senha));
        setCurrentBalance(Number(dashboardData.saldo || 0));
      } catch (error) {
        toast.error('Erro ao carregar dados do perfil.');
      } finally {
        setLoading(false);
      }
    }

    loadProfileData();
  }, []);

  async function handleSubmit(event) {
    event.preventDefault();
    setSaving(true);

    try {
      const updatedUser = await updateCurrentUser({
        nome: form.name,
        telefone: form.phone || null,
        foto_url: form.photoUrl || null,
        renda_mensal: Number(form.monthlyIncome || 0),
        saldo_inicial: Number(form.initialBalance || 0),
      });

      updateUser({
        name: updatedUser.nome,
        email: updatedUser.email,
        phone: updatedUser.telefone || '',
        photoUrl: updatedUser.foto_url || '',
        monthlyIncome: Number(updatedUser.renda_mensal || 0),
        initialBalance: Number(updatedUser.saldo_inicial || 0),
        setupCompleted: Boolean(updatedUser.configuracao_inicial_concluida),
      });

      const dashboardData = await getDashboardSummary();
      setCurrentBalance(Number(dashboardData.saldo || 0));

      toast.success('Perfil atualizado com sucesso!');
    } catch (error) {
      toast.error(error.message || 'Erro ao atualizar perfil.');
    } finally {
      setSaving(false);
    }
  }

  async function handlePasswordSubmit(e) {
    e.preventDefault();

    if (passwordForm.novaSenha !== passwordForm.confirmarNovaSenha) {
      toast.error('As novas senhas não coincidem.');
      return;
    }

    if (passwordForm.novaSenha.length < 6) {
      toast.error('A nova senha deve ter pelo menos 6 caracteres.');
      return;
    }

    if (hasPassword && !passwordForm.senhaAtual) {
      toast.error('Informe a senha atual.');
      return;
    }

    setSavingPassword(true);

    try {
      const res = await atualizarSenhaApi({
        senhaAtual: passwordForm.senhaAtual,
        novaSenha: passwordForm.novaSenha,
      });

      toast.success(res.mensagem || 'Senha atualizada com sucesso!');
      setHasPassword(true);
      setPasswordForm({ senhaAtual: '', novaSenha: '', confirmarNovaSenha: '' });
    } catch (error) {
      toast.error(error.message || 'Erro ao definir/alterar senha.');
    } finally {
      setSavingPassword(false);
    }
  }

  function handleLogout() {
    removeToken();
    navigate('/login');
  }

  return (
    <div className="space-y-8 max-w-6xl mx-auto">
      <div>
        <h2 className="text-3xl font-black text-gray-900 dark:text-white">Meu Perfil</h2>
        <p className="text-gray-500 dark:text-slate-400 text-sm mt-1">
          Gerencie seus dados pessoais, saldo inicial base e preferências de segurança.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <aside className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-gray-100 dark:border-slate-800 shadow-sm text-center flex flex-col justify-between">
          <div>
            <div className="w-28 h-28 rounded-full bg-teal-50 dark:bg-teal-950/40 text-teal-600 dark:text-teal-400 mx-auto flex items-center justify-center text-4xl font-black overflow-hidden border border-teal-200 dark:border-teal-800/40">
              {form.photoUrl ? (
                <img
                  src={form.photoUrl}
                  alt="Foto de perfil"
                  className="w-full h-full object-cover"
                />
              ) : (
                form.name?.charAt(0) || 'U'
              )}
            </div>

            <h3 className="text-xl font-black text-gray-900 dark:text-white mt-4">
              {form.name || 'Usuário'}
            </h3>

            <p className="text-gray-400 dark:text-slate-400 text-sm break-all">{form.email}</p>

            <div className="mt-6 bg-gray-50 dark:bg-slate-800/60 rounded-2xl p-4 border border-gray-100 dark:border-slate-700/50">
              <p className="text-xs font-black uppercase tracking-widest text-gray-400 dark:text-slate-400">
                Saldo total calculado
              </p>
              <p className="text-2xl font-black text-teal-600 dark:text-teal-400 mt-1">
                {formatAmount(currentBalance)}
              </p>
            </div>

            <div className="mt-3 bg-orange-50 dark:bg-orange-950/30 rounded-2xl p-4 border border-orange-100 dark:border-orange-900/30">
              <p className="text-xs font-black uppercase tracking-widest text-orange-500 dark:text-orange-400">
                Renda planejada
              </p>
              <p className="text-xl font-black text-orange-600 dark:text-orange-400 mt-1">
                {formatAmount(Number(form.monthlyIncome || 0))}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="mt-6 w-full bg-gray-900 dark:bg-slate-800 text-white dark:text-slate-200 px-5 py-3 rounded-xl font-bold hover:bg-gray-800 dark:hover:bg-slate-700 transition"
          >
            Sair da conta
          </button>
        </aside>

        <div className="lg:col-span-2 space-y-8">
          {/* Formulário Editar Informações */}
          <form
            onSubmit={handleSubmit}
            className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-gray-100 dark:border-slate-800 shadow-sm space-y-5"
          >
            <div>
              <h3 className="text-lg font-black text-gray-900 dark:text-white">
                Editar informações
              </h3>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-bold text-gray-700 dark:text-slate-300 mb-1">
                  Nome Completo
                </label>
                <input
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full px-4 py-2.5 border border-gray-200 dark:border-slate-700 rounded-xl outline-none bg-gray-50 dark:bg-slate-800 text-gray-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-sm font-bold text-gray-700 dark:text-slate-300 mb-1">
                  Telefone / WhatsApp
                </label>
                <input
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  placeholder="(00) 00000-0000"
                  className="w-full px-4 py-2.5 border border-gray-200 dark:border-slate-700 rounded-xl outline-none bg-gray-50 dark:bg-slate-800 text-gray-900 dark:text-white"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-bold text-gray-700 dark:text-slate-300 mb-1">
                E-mail Principal
              </label>
              <input
                required
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="w-full px-4 py-2.5 border border-gray-200 dark:border-slate-700 rounded-xl outline-none bg-gray-50 dark:bg-slate-800 text-gray-900 dark:text-white"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-bold text-gray-700 dark:text-slate-300 mb-1">
                  Saldo Inicial Base (R$)
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={form.initialBalance}
                  onChange={(e) => setForm({ ...form, initialBalance: e.target.value })}
                  placeholder="Ex: 1000.00"
                  className="w-full px-4 py-2.5 border border-gray-200 dark:border-slate-700 rounded-xl outline-none bg-gray-50 dark:bg-slate-800 text-gray-900 dark:text-white font-mono"
                />
                <p className="text-xs text-gray-400 dark:text-slate-400 mt-1">
                  Valor inicial antes das receitas/despesas acumuladas.
                </p>
              </div>

              <div>
                <label className="block text-sm font-bold text-gray-700 dark:text-slate-300 mb-1">
                  Renda Mensal Planejada (R$)
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={form.monthlyIncome}
                  onChange={(e) => setForm({ ...form, monthlyIncome: e.target.value })}
                  placeholder="Ex: 3500.00"
                  className="w-full px-4 py-2.5 border border-gray-200 dark:border-slate-700 rounded-xl outline-none bg-gray-50 dark:bg-slate-800 text-gray-900 dark:text-white font-mono"
                />
              </div>
            </div>

            <div className="pt-2">
              <button
                disabled={saving}
                className="bg-gradient-to-r from-teal-600 to-teal-500 text-white px-6 py-3 rounded-xl font-bold shadow-md hover:from-teal-700 hover:to-teal-600 transition disabled:opacity-60"
              >
                {saving ? 'Salvando...' : 'Salvar Perfil'}
              </button>
            </div>
          </form>

          {/* Card Gestão de Senha (Criar Senha de Acesso ou Alterar Senha) */}
          <form
            onSubmit={handlePasswordSubmit}
            className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-gray-100 dark:border-slate-800 shadow-sm space-y-5"
          >
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-orange-100 dark:bg-orange-950/50 text-orange-600 dark:text-orange-400">
                <KeyRound className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-lg font-black text-gray-900 dark:text-white">
                  {hasPassword ? 'Alterar Senha' : 'Criar Senha de Acesso'}
                </h3>
                <p className="text-xs text-gray-500 dark:text-slate-400">
                  {hasPassword
                    ? 'Mantenha sua conta segura alterando sua senha de acesso periodicamente.'
                    : 'Sua conta foi criada pelo Google. Defina uma senha para também conseguir entrar digitando e-mail e senha.'}
                </p>
              </div>
            </div>

            <div className="space-y-4">
              {hasPassword && (
                <div>
                  <label className="block text-sm font-bold text-gray-700 dark:text-slate-300 mb-1">
                    Senha Atual
                  </label>
                  <input
                    required={hasPassword}
                    type="password"
                    value={passwordForm.senhaAtual}
                    onChange={(e) => setPasswordForm({ ...passwordForm, senhaAtual: e.target.value })}
                    placeholder="••••••••"
                    className="w-full px-4 py-2.5 border border-gray-200 dark:border-slate-700 rounded-xl outline-none bg-gray-50 dark:bg-slate-800 text-gray-900 dark:text-white"
                  />
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-bold text-gray-700 dark:text-slate-300 mb-1">
                    Nova Senha
                  </label>
                  <input
                    required
                    type="password"
                    value={passwordForm.novaSenha}
                    onChange={(e) => setPasswordForm({ ...passwordForm, novaSenha: e.target.value })}
                    placeholder="Mínimo 6 caracteres"
                    className="w-full px-4 py-2.5 border border-gray-200 dark:border-slate-700 rounded-xl outline-none bg-gray-50 dark:bg-slate-800 text-gray-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block text-sm font-bold text-gray-700 dark:text-slate-300 mb-1">
                    Confirmar Nova Senha
                  </label>
                  <input
                    required
                    type="password"
                    value={passwordForm.confirmarNovaSenha}
                    onChange={(e) => setPasswordForm({ ...passwordForm, confirmarNovaSenha: e.target.value })}
                    placeholder="Repita a nova senha"
                    className="w-full px-4 py-2.5 border border-gray-200 dark:border-slate-700 rounded-xl outline-none bg-gray-50 dark:bg-slate-800 text-gray-900 dark:text-white"
                  />
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between pt-2">
              <button
                disabled={savingPassword}
                className="bg-gradient-to-r from-orange-600 to-orange-500 text-white px-6 py-3 rounded-xl font-bold shadow-md hover:from-orange-700 hover:to-orange-600 transition disabled:opacity-60"
              >
                {savingPassword
                  ? 'Salvando...'
                  : hasPassword
                    ? 'Alterar Senha'
                    : 'Criar Senha de Acesso'}
              </button>

              <button
                type="button"
                onClick={() => navigate('/recuperar-senha')}
                className="text-xs font-bold text-teal-600 dark:text-teal-400 hover:underline"
              >
                Esqueceu a senha? Recuperar via PIN
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
