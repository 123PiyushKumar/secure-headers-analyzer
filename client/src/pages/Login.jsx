import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import AuthForm from '../components/AuthForm';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (creds) => {
    setError('');
    setLoading(true);
    try {
      const user = await login(creds);
      if (user.role === 'admin') navigate('/models');
      else if (user.role === 'analyst') navigate('/batches');
      else navigate('/history');
    } catch (err) {
      setError(err.response?.data?.error || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="py-8 space-y-4">
      <AuthForm mode="login" onSubmit={handleSubmit} error={error} loading={loading} />
      <p className="text-center text-sm text-slate-600 dark:text-slate-400">
        Need an account?{' '}
        <Link to="/register" className="font-semibold text-emerald-700 dark:text-emerald-400 hover:underline">
          Register
        </Link>
      </p>
    </div>
  );
}
