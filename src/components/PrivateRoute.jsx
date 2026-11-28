import { Navigate } from 'react-router-dom';
import { useFinance } from '../context/FinanceContext';

export default function PrivateRoute({ children }) {
  const { isAuthenticated, isAuthLoading } = useFinance();

  if (isAuthLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-slate-900">
        <div className="w-8 h-8 border-4 border-teal-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return children;
}