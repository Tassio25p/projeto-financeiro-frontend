import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  ArrowLeftRight,
  Tag,
  PieChart,
  Target,
  Wallet,
  User,
  LogOut,
  Sun,
  Moon,
  Eye,
  EyeOff,
  Plus,
  X,
  Flame,
  Award,
} from 'lucide-react';
import { removeToken } from '../services/api';
import { useTheme } from '../context/ThemeContext';
import { usePrivacy } from '../context/PrivacyContext';
import { useFinance } from '../context/FinanceContext';

const links = [
  { path: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { path: '/transacoes', label: 'Transações', icon: ArrowLeftRight },
  { path: '/categorias', label: 'Categorias', icon: Tag },
  { path: '/resumo', label: 'Resumo', icon: PieChart },
  { path: '/metas', label: 'Metas', icon: Target },
  { path: '/orcamentos', label: 'Orçamentos', icon: Wallet },
  { path: '/perfil', label: 'Meu Perfil', icon: User },
];

export default function Sidebar({
  isMobileOpen = false,
  onCloseMobile = () => {},
  onOpenQuickLaunch = () => {},
}) {
  const location = useLocation();
  const navigate = useNavigate();
  const { isDark, toggleTheme } = useTheme();
  const { isPrivate, togglePrivacy } = usePrivacy();
  const { gamificacao } = useFinance();

  async function handleLogout() {
    onCloseMobile();
    await removeToken();
    navigate('/login', { replace: true });
  }

  const isActive = (path) => {
    if (path === '/dashboard' && location.pathname === '/') return true;
    return location.pathname.startsWith(path);
  };

  return (
    <>
      {/* Backdrop escuro para o Drawer mobile */}
      {isMobileOpen && (
        <div
          onClick={onCloseMobile}
          aria-hidden="true"
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm md:hidden"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 w-72 md:static md:w-64 bg-white dark:bg-slate-900 shadow-xl border-r border-gray-100 dark:border-slate-800 flex flex-col transition-transform duration-200 ease-out md:translate-x-0 ${
          isMobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="p-6 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-black text-teal-600 dark:text-teal-400 tracking-tight">
              Finanças<span className="text-orange-500">.</span>
            </h1>
            <p className="text-xs text-gray-400 dark:text-slate-400 font-semibold mt-0.5">
              Controle financeiro pessoal
            </p>
          </div>

          <div className="flex items-center gap-2">
            {/* Botão Global de Privacidade */}
            <button
              type="button"
              onClick={togglePrivacy}
              title={isPrivate ? 'Mostrar valores' : 'Ocultar valores (Modo Privacidade)'}
              className={`p-2 rounded-xl border transition-all ${
                isPrivate
                  ? 'bg-amber-500/10 text-amber-600 border-amber-300 dark:border-amber-700/60 dark:text-amber-400'
                  : 'bg-gray-100 dark:bg-slate-800 text-gray-500 dark:text-slate-400 border-gray-200 dark:border-slate-700 hover:text-gray-800 dark:hover:text-white'
              }`}
            >
              {isPrivate ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>

            {/* Botão Fechar Drawer no Mobile */}
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Fechar menu"
              className="md:hidden p-2 rounded-xl bg-gray-100 dark:bg-slate-800 text-gray-500 dark:text-slate-300 hover:text-gray-800 dark:hover:text-white transition"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Botão de Lançamento Rápido Global */}
        <div className="px-4 mb-3 space-y-2.5">
          <button
            type="button"
            onClick={() => {
              onCloseMobile();
              onOpenQuickLaunch();
            }}
            className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-gradient-to-r from-orange-600 to-orange-500 hover:from-orange-700 hover:to-orange-600 text-white font-bold text-sm shadow-md shadow-orange-600/20 btn-tactile"
          >
            <Plus className="w-4 h-4" />
            <span>Lançamento Rápido</span>
          </button>

          {gamificacao && (
            <Link
              to="/dashboard"
              onClick={onCloseMobile}
              className="block p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700/80 hover:border-teal-400 dark:hover:border-teal-600 transition group"
            >
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <span className="inline-flex items-center gap-1.5 text-xs font-black text-slate-800 dark:text-slate-100 truncate">
                  <Award className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400 shrink-0" />
                  <span className="truncate">
                    Nv.{gamificacao.nivel} · {gamificacao.titulo_nivel}
                  </span>
                </span>
                <span className="inline-flex items-center gap-0.5 text-[11px] font-black text-orange-600 dark:text-orange-400 shrink-0 tabular-nums">
                  <Flame className="w-3 h-3" />
                  {gamificacao.sequencia_atual}d
                </span>
              </div>

              <div className="h-1.5 w-full rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                <div
                  className="h-full rounded-full bg-teal-600 dark:bg-teal-400 animate-bar-fill transition-all duration-500"
                  style={{ width: `${Math.min(100, Math.max(4, gamificacao.progresso_percentual || 0))}%` }}
                />
              </div>

              <div className="flex items-center justify-between mt-1 text-[10px] font-bold text-slate-500 dark:text-slate-400 tabular-nums">
                <span>
                  {gamificacao.xp_no_nivel_atual}/{gamificacao.xp_necessario_nivel} XP
                </span>
                <span>{gamificacao.checkin_hoje_feito ? 'Hoje OK' : 'Conferir hoje'}</span>
              </div>
            </Link>
          )}
        </div>

        <nav className="flex-1 px-4 space-y-1.5 overflow-y-auto">
          {links.map((link) => {
            const Icon = link.icon;
            const active = isActive(link.path);
            return (
              <Link
                key={link.path}
                to={link.path}
                onClick={onCloseMobile}
                className={`flex items-center gap-3 px-4 py-3 rounded-xl transition font-semibold text-sm ${
                  active
                    ? 'bg-teal-600 dark:bg-teal-500 text-white shadow-md shadow-teal-600/20'
                    : 'text-gray-600 dark:text-slate-400 hover:bg-gray-100 dark:hover:bg-slate-800 hover:text-teal-600 dark:hover:text-teal-400'
                }`}
              >
                <Icon className={`w-5 h-5 ${active ? 'text-white' : 'text-gray-400 dark:text-slate-400'}`} />
                <span>{link.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Controles do Rodapé */}
        <div className="p-4 border-t border-gray-100 dark:border-slate-800 space-y-2">
          {/* Toggle Dark Mode Sincronizado */}
          <button
            type="button"
            onClick={toggleTheme}
            title={isDark ? 'Clique para mudar para Modo Claro' : 'Clique para mudar para Modo Escuro'}
            className="flex items-center justify-between w-full px-4 py-2.5 rounded-xl text-sm font-medium text-gray-700 dark:text-slate-200 bg-gray-50 dark:bg-slate-800 hover:bg-gray-100 dark:hover:bg-slate-700/80 border border-gray-200 dark:border-slate-700 btn-tactile"
          >
            <span className="flex items-center gap-2">
              {isDark ? <Moon className="w-4 h-4 text-purple-400" /> : <Sun className="w-4 h-4 text-amber-500" />}
              <span>{isDark ? 'Modo Escuro' : 'Modo Claro'}</span>
            </span>
            <span className={`text-xs px-2 py-0.5 rounded-md font-bold uppercase ${
              isDark
                ? 'bg-purple-900/40 text-purple-300 border border-purple-800/60'
                : 'bg-amber-100 text-amber-800 border border-amber-200'
            }`}>
              {isDark ? 'Dark' : 'Light'}
            </span>
          </button>

          {/* Botão Sair */}
          <button
            type="button"
            onClick={handleLogout}
            className="flex items-center justify-center gap-2 w-full p-3 text-red-600 dark:text-red-400 rounded-xl hover:bg-red-50 dark:hover:bg-red-950/30 font-bold text-sm btn-tactile"
          >
            <LogOut className="w-4 h-4" />
            Sair
          </button>
        </div>
      </aside>
    </>
  );
}
