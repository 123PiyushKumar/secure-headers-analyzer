import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import AuthForm from '../components/AuthForm';

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (payload) => {
    setError('');
    setLoading(true);
    try {
      await register(payload);
      navigate('/history');
    } catch (err) {
      setError(err.response?.data?.error || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="py-8 space-y-4">
      <AuthForm mode="register" onSubmit={handleSubmit} error={error} loading={loading} />
      <p className="text-center text-sm text-slate-600 dark:text-slate-400">
        Already have an account?{' '}
        <Link to="/login" className="font-semibold text-emerald-700 dark:text-emerald-400 hover:underline">
          Sign in
        </Link>
      </p>
    </div>
  );
}
