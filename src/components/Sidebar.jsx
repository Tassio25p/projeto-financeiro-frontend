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
  EyeOff
} from 'lucide-react';
import { removeToken } from '../services/api';
import { useTheme } from '../context/ThemeContext';
import { usePrivacy } from '../context/PrivacyContext';

const links = [
  { path: '/', label: 'Dashboard', icon: LayoutDashboard },
  { path: '/transacoes', label: 'Transações', icon: ArrowLeftRight },
  { path: '/categorias', label: 'Categorias', icon: Tag },
  { path: '/resumo', label: 'Resumo', icon: PieChart },
  { path: '/metas', label: 'Metas', icon: Target },
  { path: '/orcamentos', label: 'Orçamentos', icon: Wallet },
  { path: '/perfil', label: 'Meu Perfil', icon: User },
];

export default function Sidebar() {
  const location = useLocation();
  const navigate = useNavigate();
  const { isDark, toggleTheme } = useTheme();
  const { isPrivate, togglePrivacy } = usePrivacy();

  function handleLogout() {
    removeToken();
    localStorage.removeItem('financas-auth');
    localStorage.removeItem('financas-app-data-v2');
    navigate('/login');
  }

  const isActive = (path) => {
    if (path === '/') return location.pathname === '/';
    return location.pathname.startsWith(path);
  };

  return (
    <aside className="w-full md:w-64 bg-white dark:bg-slate-900 shadow-xl border-r border-gray-100 dark:border-slate-800 flex flex-col transition-colors duration-200">
      <div className="p-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black text-teal-600 dark:text-teal-400 tracking-tight">
            Finanças<span className="text-orange-500">.</span>
          </h1>
          <p className="text-xs text-gray-400 dark:text-slate-400 font-semibold mt-0.5">
            Controle financeiro pessoal
          </p>
        </div>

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
      </div>

      <nav className="flex-1 px-4 space-y-1.5 mt-2">
        {links.map((link) => {
          const Icon = link.icon;
          const active = isActive(link.path);
          return (
            <Link
              key={link.path}
              to={link.path}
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
          className="flex items-center justify-between w-full px-4 py-2.5 rounded-xl text-sm font-medium text-gray-700 dark:text-slate-200 bg-gray-50 dark:bg-slate-800 hover:bg-gray-100 dark:hover:bg-slate-700/80 transition border border-gray-200 dark:border-slate-700"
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
          className="flex items-center justify-center gap-2 w-full p-3 text-red-600 dark:text-red-400 rounded-xl hover:bg-red-50 dark:hover:bg-red-950/30 transition font-bold text-sm"
        >
          <LogOut className="w-4 h-4" />
          Sair
        </button>
      </div>
    </aside>
  );
}
