import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { PageLoader } from '../components/common/LoadingSpinner';
import DashboardLayout from '../components/layout/DashboardLayout';

export function ProtectedRoute() {
  const { isAuthenticated, loading } = useAuth();
  if (loading) return <PageLoader />;
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  return (
    <DashboardLayout>
      <Outlet />
    </DashboardLayout>
  );
}

export function RoleRoute({ role }) {
  const { user } = useAuth();
  if (user?.role !== role && !(role === 'faculty' && user?.role === 'admin')) {
    return <Navigate to={`/${user?.role}/dashboard`} replace />;
  }
  return <Outlet />;
}

export function GuestRoute() {
  const { isAuthenticated, user, loading } = useAuth();
  if (loading) return <PageLoader />;
  if (isAuthenticated) return <Navigate to={`/${user.role}/dashboard`} replace />;
  return <Outlet />;
}
