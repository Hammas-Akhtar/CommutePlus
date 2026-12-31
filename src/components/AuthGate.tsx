import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';

export function AuthGate() {
  const { user, ready } = useAuth();
  if (!ready) return <div className="auth-loading" role="status">Loading your account…</div>;
  if (!user) return <Navigate to="/login" replace/>;
  return <Outlet/>;
}

export function GuestGate() {
  const { user, ready } = useAuth();
  if (!ready) return <div className="auth-loading" role="status">Loading your account…</div>;
  if (user) return <Navigate to="/" replace/>;
  return <Outlet/>;
}
