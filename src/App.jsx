import { Suspense, lazy } from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { Toaster } from 'sonner';
import { FinanceProvider } from './context/FinanceContext';
import { ThemeProvider } from './context/ThemeContext';
import { PrivacyProvider } from './context/PrivacyContext';
import Sidebar from './components/Sidebar';
import PrivateRoute from './components/PrivateRoute';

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

function App() {
  return (
    <ThemeProvider>
      <PrivacyProvider>
        <FinanceProvider>
          <Toaster richColors position="top-right" closeButton />
          <Router>
            <Suspense fallback={PageLoader}>
              <Routes>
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
                    <div className="min-h-screen flex flex-col md:flex-row bg-slate-50 dark:bg-gray-950 text-gray-800 dark:text-gray-100 transition-colors duration-200">
                      <Sidebar />
                      <main className="flex-1 p-5 md:p-8 lg:p-10 w-full overflow-hidden">
                        <Routes>
                          <Route path="/" element={<Dashboard />} />
                          <Route path="/transacoes" element={<Transacoes />} />
                          <Route path="/categorias" element={<Categorias />} />
                          <Route path="/resumo" element={<ResumoConsumo />} />
                          <Route path="/metas" element={<Metas />} />
                          <Route path="/orcamentos" element={<Orcamentos />} />
                          <Route path="/perfil" element={<Perfil />} />
                          <Route path="*" element={<div className="bg-white dark:bg-gray-800 rounded-2xl p-8 shadow-sm border border-gray-100 dark:border-gray-700">Página não encontrada.</div>} />
                        </Routes>
                      </main>
                    </div>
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
