import {
  Navigate,
  Outlet,
  useLocation,
} from 'react-router-dom';

import { LoaderCircle } from 'lucide-react';

import { useAuth } from '../../context/AuthContext';

export default function ProtectedRoute({
  adminOnly = false,
  customerOnly = false,
}) {
  const {
    loading,
    isAuthenticated,
    isAdmin,
    user,
  } = useAuth();

  const location = useLocation();

  // Wait until authentication is restored
  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center
        justify-center"
      >
        <LoaderCircle
          size={36}
          className="animate-spin text-primary-light"
        />
      </div>
    );
  }

  // Redirect unauthenticated users to login
  if (!isAuthenticated) {
    return (
      <Navigate
        to="/login"
        state={{ from: location }}
        replace
      />
    );
  }

  // Restrict admin-only pages
  if (adminOnly && !isAdmin) {
    return <Navigate to="/" replace />;
  }

  // Restrict customer-only pages
  if (customerOnly && user?.role !== 'user') {
    return (
      <Navigate
        to={isAdmin ? '/admin' : '/'}
        replace
      />
    );
  }

  // Allow authorized users
  return <Outlet />;
}