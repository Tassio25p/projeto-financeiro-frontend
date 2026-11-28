import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { toast } from 'sonner';
import { useFinance } from '../context/FinanceContext';
import ThemeToggleButton from '../components/ThemeToggleButton';
import { loginUser, registerUser, loginWithGoogleApi, GOOGLE_CLIENT_ID } from '../services/api';

export default function Registro() {
  const navigate = useNavigate();
  const { updateUser, refreshUser } = useFinance();

  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    monthlyIncome: '',
    password: '',
    confirmPassword: '',
  });

  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // Captura o token retornado na URL após o redirecionamento do Google OAuth
  useEffect(() => {
    async function handleOAuthRedirect() {
      const hash = window.location.hash;
      if (hash && hash.includes('access_token')) {
        const params = new URLSearchParams(hash.substring(1));
        const accessToken = params.get('access_token');

        if (accessToken) {
          window.history.replaceState(null, '', window.location.pathname);
          setLoading(true);
          setError('');

          try {
            await loginWithGoogleApi(accessToken);
            toast.success('Cadastro com Google realizado com sucesso!');

            const userData = await refreshUser();
            if (!userData) {
              throw new Error('Não foi possível carregar os dados da sessão.');
            }

            if (!userData.configuracao_inicial_concluida) {
              navigate('/configuracao-inicial');
              return;
            }

            navigate('/dashboard');
          } catch (err) {
            setError(err.message || 'Erro ao cadastrar com o Google.');
            toast.error(err.message || 'Erro ao cadastrar com o Google.');
          } finally {
            setLoading(false);
          }
        }
      }
    }

    handleOAuthRedirect();
  }, [navigate, refreshUser]);

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setLoading(true);

    try {
      if (form.password !== form.confirmPassword) {
        throw new Error('As senhas não são iguais.');
      }

      if (form.password.length < 6) {
        throw new Error('A senha deve ter pelo menos 6 caracteres.');
      }

      await registerUser({
        nome: form.name,
        email: form.email,
        telefone: form.phone || null,
        senha: form.password,
      });

      await loginUser({
        email: form.email,
        senha: form.password,
      });

      updateUser({
        name: form.name,
        email: form.email,
        phone: form.phone,
      });

      navigate('/configuracao-inicial');
    } catch (err) {
      setError(err.message || 'Erro ao criar conta.');
    } finally {
      setLoading(false);
    }
  }

  function handleGoogleRedirect() {
    const redirectUri = encodeURIComponent(`${window.location.origin}/registro`);
    const googleAuthUrl = `https://accounts.google.com/o/oauth2/v2/auth?client_id=${GOOGLE_CLIENT_ID}&redirect_uri=${redirectUri}&response_type=token&scope=openid%20email%20profile&prompt=select_account`;
    window.location.href = googleAuthUrl;
  }


  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50 via-white to-teal-50 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950 flex items-center justify-center p-5 transition-colors duration-200">
      <ThemeToggleButton />
      <div className="w-full max-w-md bg-white dark:bg-slate-900 rounded-3xl shadow-xl border border-gray-100 dark:border-slate-800 p-8">
        <div className="mb-4">
          <Link
            to="/"
            className="btn-tactile inline-flex items-center gap-1.5 text-xs font-bold text-gray-500 dark:text-slate-400 hover:text-brand-teal dark:hover:text-teal-400 transition"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Voltar para o início
          </Link>
        </div>
        <div className="text-center mb-8">
          <h1 className="text-4xl font-black text-brand-teal dark:text-teal-400">
            Criar conta<span className="text-brand-orange">.</span>
          </h1>
          <p className="text-gray-400 dark:text-slate-400 text-sm mt-2">
            Comece a organizar sua vida financeira.
          </p>
        </div>

        <button
          type="button"
          onClick={handleGoogleRedirect}
          disabled={loading}
          className="w-full flex items-center justify-center gap-3 bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 py-3 px-4 rounded-xl font-bold text-gray-700 dark:text-slate-100 hover:bg-gray-50 dark:hover:bg-slate-700/80 shadow-sm transition group mb-5 disabled:opacity-60"
        >

          <svg className="w-5 h-5" viewBox="0 0 24 24">
            <path
              fill="#4285F4"
              d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
            />
            <path
              fill="#34A853"
              d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
            />
            <path
              fill="#FBBC05"
              d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
            />
            <path
              fill="#EA4335"
              d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
            />
          </svg>
          <span>Cadastrar com o Google</span>
        </button>



        <div className="flex items-center gap-3 mb-5">
          <div className="h-px bg-gray-200 dark:bg-slate-800 flex-1" />
          <span className="text-xs text-gray-400 dark:text-slate-500 font-bold">ou</span>
          <div className="h-px bg-gray-200 dark:bg-slate-800 flex-1" />
        </div>

        {error && (
          <div className="bg-red-50 dark:bg-red-950/40 text-red-600 dark:text-red-300 border border-red-100 dark:border-red-900/50 text-sm font-bold p-3 rounded-xl mb-4">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-bold text-gray-700 dark:text-slate-300 mb-1">
              Nome
            </label>
            <input
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full px-4 py-3 border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white rounded-xl outline-none focus:ring-2 focus:ring-teal-100 dark:focus:ring-teal-900/50"
              placeholder="Seu nome"
            />
          </div>

          <div>
            <label className="block text-sm font-bold text-gray-700 dark:text-slate-300 mb-1">
              E-mail
            </label>
            <input
              required
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="w-full px-4 py-3 border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white rounded-xl outline-none focus:ring-2 focus:ring-teal-100 dark:focus:ring-teal-900/50"
              placeholder="seu@email.com"
            />
          </div>

          <div>
            <label className="block text-sm font-bold text-gray-700 dark:text-slate-300 mb-1">
              Telefone
            </label>
            <input
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              className="w-full px-4 py-3 border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white rounded-xl outline-none focus:ring-2 focus:ring-teal-100 dark:focus:ring-teal-900/50"
              placeholder="(18) 99999-9999"
            />
          </div>
          <div>
            <label className="block text-sm font-bold text-gray-700 dark:text-slate-300 mb-1">
              Senha
            </label>
            <input
              required
              type="password"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              className="w-full px-4 py-3 border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white rounded-xl outline-none focus:ring-2 focus:ring-teal-100 dark:focus:ring-teal-900/50"
              placeholder="Mínimo 6 caracteres"
            />
          </div>

          <div>
            <label className="block text-sm font-bold text-gray-700 dark:text-slate-300 mb-1">
              Confirmar senha
            </label>
            <input
              required
              type="password"
              value={form.confirmPassword}
              onChange={(e) =>
                setForm({ ...form, confirmPassword: e.target.value })
              }
              className="w-full px-4 py-3 border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white rounded-xl outline-none focus:ring-2 focus:ring-teal-100 dark:focus:ring-teal-900/50"
              placeholder="Digite a senha novamente"
            />
          </div>

          <button
            disabled={loading}
            className="w-full bg-brand-orange text-white py-3 rounded-xl font-black shadow hover:bg-orange-700 transition disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {loading ? 'Criando conta...' : 'Criar conta'}
          </button>
        </form>

        <p className="text-center text-sm text-gray-500 dark:text-slate-400 mt-6">
          Já tem conta?{' '}
          <Link
            to="/login"
            className="text-brand-teal dark:text-teal-400 font-black hover:underline"
          >
            Fazer login
          </Link>
        </p>
      </div>
    </div>
  );
}