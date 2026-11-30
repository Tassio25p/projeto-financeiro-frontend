import { Suspense, lazy, useState } from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { Menu, Plus } from 'lucide-react';
import { Toaster } from 'sonner';
import { FinanceProvider, useFinance } from './context/FinanceContext';
import { ThemeProvider } from './context/ThemeContext';
import { PrivacyProvider } from './context/PrivacyContext';
import Sidebar from './components/Sidebar';
import PrivateRoute from './components/PrivateRoute';
import LancamentoRapidoModal from './components/LancamentoRapidoModal';

const Landing = lazy(() => import('./pages/Landing'));
const Dashboard = lazy(() => import('./pages/Dashboard'));
const Transacoes = lazy(() => import('./pages/Transacoes'));
const Categorias = lazy(() => import('./pages/Categorias'));
const ResumoConsumo = lazy(() => import('./pages/ResumoConsumo'));
const Metas = lazy(() => import('./pages/Metas'));
const Orcamentos = lazy(() => import('./pages/Orcamentos'));
const Perfil = lazy(() => import('./pages/Perfil'));
const Login = lazy(() => import('./pages/Login'));
const Registro = lazy(() => import('./pages/Registro'));
const RecuperarSenha = lazy(() => import('./pages/RecuperarSenha'));
const ConfiguracaoInicial = lazy(() => import('./pages/ConfiguracaoInicial'));

const PageLoader = (
  <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-slate-900">
    <div className="w-8 h-8 border-4 border-teal-500 border-t-transparent rounded-full animate-spin"></div>
  </div>
);

function AuthenticatedShell({ children }) {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isQuickLaunchOpen, setIsQuickLaunchOpen] = useState(false);

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-slate-50 dark:bg-gray-950 text-gray-800 dark:text-gray-100 transition-colors duration-200">
      {/* Cabeçalho mobile fixo e compacto */}
      <header className="sticky top-0 z-30 md:hidden bg-white/95 dark:bg-slate-900/95 backdrop-blur border-b border-gray-100 dark:border-slate-800 px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setIsMobileMenuOpen(true)}
            aria-label="Abrir menu"
            className="p-2 rounded-xl bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-slate-200 hover:bg-gray-200 dark:hover:bg-slate-700 transition"
          >
            <Menu className="w-5 h-5" />
          </button>
          <span className="text-xl font-black text-teal-600 dark:text-teal-400 tracking-tight">
            Finanças<span className="text-orange-500">.</span>
          </span>
        </div>

        <button
          type="button"
          onClick={() => setIsQuickLaunchOpen(true)}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-gradient-to-r from-orange-600 to-orange-500 text-white text-xs font-bold shadow-sm hover:from-orange-700 hover:to-orange-600 transition"
        >
          <Plus className="w-4 h-4" />
          <span>Novo</span>
        </button>
      </header>

      <Sidebar
        isMobileOpen={isMobileMenuOpen}
        onCloseMobile={() => setIsMobileMenuOpen(false)}
        onOpenQuickLaunch={() => setIsQuickLaunchOpen(true)}
      />

      <main className="flex-1 p-5 md:p-8 lg:p-10 w-full overflow-hidden">
        {children}
      </main>

      <LancamentoRapidoModal
        isOpen={isQuickLaunchOpen}
        onClose={() => setIsQuickLaunchOpen(false)}
      />
    </div>
  );
}

function HomeRoute() {
  const { isAuthenticated, isAuthLoading } = useFinance();

  if (isAuthLoading) {
    return PageLoader;
  }

  if (isAuthenticated) {
    return (
      <AuthenticatedShell>
        <Dashboard />
      </AuthenticatedShell>
    );
  }

  return <Landing />;
}

function App() {
  return (
    <ThemeProvider>
      <PrivacyProvider>
        <FinanceProvider>
          <Toaster richColors position="top-right" closeButton />
          <Router>
            <Suspense fallback={PageLoader}>
              <Routes>
                <Route path="/" element={<HomeRoute />} />
                <Route path="/login" element={<Login />} />
                <Route path="/registro" element={<Registro />} />
                <Route path="/recuperar-senha" element={<RecuperarSenha />} />
                <Route
                  path="/configuracao-inicial"
                  element={
                    <PrivateRoute>
                      <ConfiguracaoInicial />
                    </PrivateRoute>
                  }
                />
                <Route
                  path="/*"
                  element={
                    <PrivateRoute>
                      <AuthenticatedShell>
                        <Routes>
                          <Route path="/dashboard" element={<Dashboard />} />
                          <Route path="/transacoes" element={<Transacoes />} />
                          <Route path="/categorias" element={<Categorias />} />
                          <Route path="/resumo" element={<ResumoConsumo />} />
                          <Route path="/metas" element={<Metas />} />
                          <Route path="/orcamentos" element={<Orcamentos />} />
                          <Route path="/perfil" element={<Perfil />} />
                          <Route
                            path="*"
                            element={
                              <div className="bg-white dark:bg-gray-800 rounded-2xl p-8 shadow-sm border border-gray-100 dark:border-gray-700">
                                Página não encontrada.
                              </div>
                            }
                          />
                        </Routes>
                      </AuthenticatedShell>
                    </PrivateRoute>
                  }
                />
              </Routes>
            </Suspense>
          </Router>
        </FinanceProvider>
      </PrivacyProvider>
    </ThemeProvider>
  );
}

export default App;
