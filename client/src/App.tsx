import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { ThemeProvider } from './contexts/ThemeContext';
import Header from './components/Header';
import HomePage from './pages/HomePage';
import AuthPage from './pages/AuthPage';
import ClientDashboardPage from './pages/ClientDashboardPage';
import ClientApplyPage from './pages/ClientApplyPage';
import PaymentHistoryPage from './pages/PaymentHistoryPage';
import EmployeeDashboardPage from './pages/EmployeeDashboardPage';
import EmployeePendingPage from './pages/EmployeePendingPage';
import NotFoundPage from './pages/NotFoundPage';

function RequireAuth({ children, requiredRole }: { children: JSX.Element; requiredRole: 'client' | 'employee' }) {
  const { user } = useAuth();

  if (!user) {
    return <Navigate to="/auth" replace />;
  }

  if (user.roles?.name !== requiredRole) {
    return <Navigate to={user.roles?.name === 'employee' ? '/employee' : '/client'} replace />;
  }

  return children;
}

function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/auth" element={<AuthPage />} />
      <Route path="/client" element={<RequireAuth requiredRole="client"><ClientDashboardPage /></RequireAuth>} />
      <Route path="/client/apply" element={<RequireAuth requiredRole="client"><ClientApplyPage /></RequireAuth>} />
      <Route path="/client/payments" element={<RequireAuth requiredRole="client"><PaymentHistoryPage /></RequireAuth>} />
      <Route path="/employee" element={<RequireAuth requiredRole="employee"><EmployeeDashboardPage /></RequireAuth>} />
      <Route path="/employee/pending" element={<RequireAuth requiredRole="employee"><EmployeePendingPage /></RequireAuth>} />
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}

function AppContent() {
  const location = useLocation();
  const hideHeader = location.pathname === '/' || location.pathname === '/auth';

  return (
    <>
      {!hideHeader && <Header />}
      <AppRoutes />
    </>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <BrowserRouter>
        <AuthProvider>
          <AppContent />
        </AuthProvider>
      </BrowserRouter>
    </ThemeProvider>
  );
}
