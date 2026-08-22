import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { Toaster } from 'sonner';
import { FinanceProvider } from './context/FinanceContext';
import { ThemeProvider } from './context/ThemeContext';
import { PrivacyProvider } from './context/PrivacyContext';
import Sidebar from './components/Sidebar';
import PrivateRoute from './components/PrivateRoute';
import Dashboard from './pages/Dashboard';
import Transacoes from './pages/Transacoes';
import Categorias from './pages/Categorias';
import ResumoConsumo from './pages/ResumoConsumo';
import Metas from './pages/Metas';
import Orcamentos from './pages/Orcamentos';
import Perfil from './pages/Perfil';
import Login from './pages/Login';
import Registro from './pages/Registro';
import RecuperarSenha from './pages/RecuperarSenha';
import ConfiguracaoInicial from './pages/ConfiguracaoInicial';

function App() {
  return (
    <ThemeProvider>
      <PrivacyProvider>
        <FinanceProvider>
          <Toaster richColors position="top-right" closeButton />
          <Router>
            <Routes>
              <Route path="/login" element={<Login />} />
              <Route path="/registro" element={<Registro />} />
              <Route path="/recuperar-senha" element={<RecuperarSenha />} />
              <Route path="/configuracao-inicial" element={<ConfiguracaoInicial />} />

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
          </Router>
        </FinanceProvider>
      </PrivacyProvider>
    </ThemeProvider>
  );
}

export default App;