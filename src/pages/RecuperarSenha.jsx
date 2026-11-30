import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { toast } from 'sonner';
import ThemeToggleButton from '../components/ThemeToggleButton';
import { forgotPassword, verifyPin, resetPassword } from '../services/api';

const COOLDOWN_REENVIO_SEGUNDOS = 30;

export default function RecuperarSenha() {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);

  const [form, setForm] = useState({
    email: '',
    pin: '',
    password: '',
    confirmPassword: '',
  });

  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);

  useEffect(() => {
    if (resendCooldown <= 0) return undefined;

    const timer = setInterval(() => {
      setResendCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);

    return () => clearInterval(timer);
  }, [resendCooldown]);

  async function handleSendPin(event) {
    event.preventDefault();
    setError('');
    setMessage('');

    const email = form.email.trim();
    if (!email) {
      setError('Informe seu e-mail.');
      return;
    }

    setIsLoading(true);
    try {
      const resposta = await forgotPassword({ email });
      setMessage(
        resposta?.mensagem || 'Se o e-mail estiver cadastrado, enviaremos um PIN de recuperação.'
      );
      setResendCooldown(COOLDOWN_REENVIO_SEGUNDOS);
      setStep(2);
    } catch (err) {
      setError(err.message || 'Erro ao solicitar código de recuperação.');
    } finally {
      setIsLoading(false);
    }
  }

  async function handleResendPin() {
    if (resendCooldown > 0 || isLoading) return;

    const email = form.email.trim();
    if (!email) {
      setStep(1);
      return;
    }

    setError('');
    setMessage('');
    setIsLoading(true);

    try {
      const resposta = await forgotPassword({ email });
      setMessage(resposta?.mensagem || 'Novo PIN enviado para o e-mail informado.');
      setResendCooldown(COOLDOWN_REENVIO_SEGUNDOS);
    } catch (err) {
      setError(err.message || 'Erro ao reenviar o código.');
    } finally {
      setIsLoading(false);
    }
  }

  async function handleVerifyPin(event) {
    event.preventDefault();
    setError('');
    setMessage('');

    if (form.pin.length !== 6) {
      setError('O PIN deve ter 6 dígitos.');
      return;
    }

    setIsLoading(true);
    try {
      const resposta = await verifyPin({
        email: form.email.trim(),
        pin: form.pin,
      });
      setMessage(resposta?.mensagem || 'PIN validado com sucesso.');
      setStep(3);
    } catch (err) {
      setError(err.message || 'PIN inválido ou expirado.');
    } finally {
      setIsLoading(false);
    }
  }

  async function handleResetPassword(event) {
    event.preventDefault();
    setError('');
    setMessage('');

    if (form.password.length < 6) {
      setError('A nova senha deve ter pelo menos 6 caracteres.');
      return;
    }

    if (form.password !== form.confirmPassword) {
      setError('As senhas não são iguais.');
      return;
    }

    setIsLoading(true);
    try {
      const resposta = await resetPassword({
        email: form.email.trim(),
        pin: form.pin,
        nova_senha: form.password,
      });
      const mensagemSucesso =
        resposta?.mensagem || 'Senha redefinida com sucesso. Faça login com sua nova senha.';
      toast.success(mensagemSucesso);
      navigate('/login', { replace: true });
    } catch (err) {
      setError(err.message || 'Erro ao redefinir a senha.');
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-teal-50 via-white to-orange-50 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950 flex items-center justify-center p-5 transition-colors duration-200">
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
            Recuperar senha<span className="text-brand-orange">.</span>
          </h1>
          <p className="text-gray-400 dark:text-slate-400 text-sm mt-2">
            Informe seu e-mail para receber um PIN de recuperação.
          </p>
        </div>

        <div className="flex items-center justify-between mb-6">
          {[1, 2, 3].map((item) => (
            <div
              key={item}
              className={`h-2 flex-1 rounded-full mx-1 ${
                step >= item ? 'bg-brand-teal' : 'bg-gray-100 dark:bg-slate-800'
              }`}
            />
          ))}
        </div>

        {error && (
          <div className="bg-red-50 dark:bg-red-950/40 text-red-600 dark:text-red-300 border border-red-100 dark:border-red-900/50 text-sm font-bold p-3 rounded-xl mb-4">
            {error}
          </div>
        )}

        {message && (
          <div className="bg-teal-50 dark:bg-teal-950/40 text-brand-teal dark:text-teal-300 border border-teal-100 dark:border-teal-900/50 text-sm font-bold p-3 rounded-xl mb-4">
            {message}
          </div>
        )}

        {step === 1 && (
          <form onSubmit={handleSendPin} className="space-y-4">
            <div>
              <label className="block text-sm font-bold text-gray-700 dark:text-slate-300 mb-1">
                E-mail
              </label>
              <input
                required
                type="email"
                disabled={isLoading}
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="w-full px-4 py-3 border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white rounded-xl outline-none focus:ring-2 focus:ring-teal-100 dark:focus:ring-teal-900/50 disabled:opacity-60"
                placeholder="seu@email.com"
              />
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="btn-tactile w-full bg-brand-teal text-white py-3 rounded-xl font-black shadow hover:bg-teal-700 transition disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {isLoading ? 'Enviando PIN...' : 'Enviar PIN'}
            </button>
          </form>
        )}

        {step === 2 && (
          <form onSubmit={handleVerifyPin} className="space-y-4">
            <div>
              <label className="block text-sm font-bold text-gray-700 dark:text-slate-300 mb-1">
                PIN recebido no e-mail
              </label>
              <input
                required
                maxLength={6}
                disabled={isLoading}
                inputMode="numeric"
                value={form.pin}
                onChange={(e) =>
                  setForm({
                    ...form,
                    pin: e.target.value.replace(/\D/g, ''),
                  })
                }
                className="w-full px-4 py-3 border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white rounded-xl outline-none focus:ring-2 focus:ring-teal-100 dark:focus:ring-teal-900/50 tracking-[0.5em] text-center font-black disabled:opacity-60"
                placeholder="000000"
              />
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="btn-tactile w-full bg-brand-teal text-white py-3 rounded-xl font-black shadow hover:bg-teal-700 transition disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {isLoading ? 'Verificando PIN...' : 'Verificar PIN'}
            </button>

            <div className="flex items-center justify-between gap-2 pt-1 text-sm">
              <button
                type="button"
                disabled={resendCooldown > 0 || isLoading}
                onClick={handleResendPin}
                className="font-bold text-brand-teal dark:text-teal-400 hover:underline disabled:text-gray-400 dark:disabled:text-slate-500 disabled:no-underline disabled:cursor-not-allowed"
              >
                {resendCooldown > 0
                  ? `Reenviar código (${resendCooldown}s)`
                  : 'Reenviar código'}
              </button>

              <button
                type="button"
                disabled={isLoading}
                onClick={() => {
                  setError('');
                  setMessage('');
                  setStep(1);
                }}
                className="text-gray-400 dark:text-slate-400 font-bold hover:underline disabled:opacity-60"
              >
                Alterar e-mail
              </button>
            </div>
          </form>
        )}

        {step === 3 && (
          <form onSubmit={handleResetPassword} className="space-y-4">
            <div>
              <label className="block text-sm font-bold text-gray-700 dark:text-slate-300 mb-1">
                Nova senha
              </label>
              <input
                required
                type="password"
                disabled={isLoading}
                value={form.password}
                onChange={(e) =>
                  setForm({ ...form, password: e.target.value })
                }
                className="w-full px-4 py-3 border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white rounded-xl outline-none focus:ring-2 focus:ring-teal-100 dark:focus:ring-teal-900/50 disabled:opacity-60"
                placeholder="Mínimo 6 caracteres"
              />
            </div>

            <div>
              <label className="block text-sm font-bold text-gray-700 dark:text-slate-300 mb-1">
                Confirmar nova senha
              </label>
              <input
                required
                type="password"
                disabled={isLoading}
                value={form.confirmPassword}
                onChange={(e) =>
                  setForm({ ...form, confirmPassword: e.target.value })
                }
                className="w-full px-4 py-3 border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white rounded-xl outline-none focus:ring-2 focus:ring-teal-100 dark:focus:ring-teal-900/50 disabled:opacity-60"
                placeholder="Digite novamente"
              />
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="btn-tactile w-full bg-brand-orange text-white py-3 rounded-xl font-black shadow hover:bg-orange-700 transition disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {isLoading ? 'Redefinindo senha...' : 'Redefinir senha'}
            </button>
          </form>
        )}

        <p className="text-center text-sm text-gray-500 dark:text-slate-400 mt-6">
          Lembrou sua senha?{' '}
          <Link to="/login" className="text-brand-teal dark:text-teal-400 font-black hover:underline">
            Fazer login
          </Link>
        </p>
      </div>
    </div>
  );
}
