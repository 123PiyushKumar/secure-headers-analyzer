import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function ProtectedRoute({ children, roles }) {
  const { user } = useAuth();
  if (!user) {
    return <Navigate to="/login" replace />;
  }
  if (roles && !roles.includes(user.role)) {
    return (
      <div className="hg-card border-red-300 dark:border-red-800 p-8 text-center">
        <h2 className="text-lg font-semibold text-red-700 dark:text-red-400">Access Restricted</h2>
        <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
          Your role ({user.role}) does not have permission to view this page.
        </p>
      </div>
    );
  }
  return children;
}
