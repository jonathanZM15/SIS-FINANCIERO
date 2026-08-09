import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import ForgotPasswordPage from './pages/ForgotPasswordPage';
import ResetPasswordPage from './pages/ResetPasswordPage';
import ConfigurationPage from './pages/ConfigurationPage';
import TransactionsPage from './pages/TransactionsPage';
import DashboardPage from './pages/DashboardPage';
import LoansPage from './pages/LoansPage';
import SavingsPage from './pages/SavingsPage';
import Layout from './components/Layout';

import type { ReactNode } from 'react';

// Componente para proteger rutas privadas
function PrivateRoute({ children }: { children: ReactNode }) {
  const { user, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return <div className="flex h-screen items-center justify-center bg-slate-900 text-white">Cargando...</div>;
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return children;
}

export default function App() {
  return (
    <AuthProvider>
      <Routes>
        {/* Rutas Públicas */}
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />
        
        {/* Rutas Privadas */}
        <Route 
          path="/" 
          element={
            <PrivateRoute>
              <Layout>
                <DashboardPage />
              </Layout>
            </PrivateRoute>
          } 
        />
        <Route 
          path="/transactions" 
          element={
            <PrivateRoute>
              <Layout>
                <TransactionsPage />
              </Layout>
            </PrivateRoute>
          } 
        />
        <Route 
          path="/loans" 
          element={
            <PrivateRoute>
              <Layout>
                <LoansPage />
              </Layout>
            </PrivateRoute>
          } 
        />
        <Route 
          path="/savings" 
          element={
            <PrivateRoute>
              <Layout>
                <SavingsPage />
              </Layout>
            </PrivateRoute>
          } 
        />
        <Route 
          path="/config" 
          element={
            <PrivateRoute>
              <Layout>
                <ConfigurationPage />
              </Layout>
            </PrivateRoute>
          } 
        />
        
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AuthProvider>
  );
}
