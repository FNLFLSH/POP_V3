import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../utils/api';
import './HostLogin.css';

export default function HostLogin() {
  const navigate = useNavigate();
  const [isSignup, setIsSignup] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [businessName, setBusinessName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      if (isSignup) {
        // Signup
        const response = await api.post('/api/auth/signup', {
          email,
          password,
          business_name: businessName,
          role: 'host',
        });
        const { token, user } = response.data;

        if (user.role !== 'host') {
          setError('Failed to create host account');
          return;
        }

        localStorage.setItem('token', token);
        navigate('/host');
      } else {
        // Login
        const response = await api.post('/api/auth/login', { email, password });
        const { token, user } = response.data;

        if (user.role !== 'host') {
          setError('Host access required');
          return;
        }

        localStorage.setItem('token', token);
        navigate('/host');
      }
    } catch (err: any) {
      setError(err.response?.data?.error || (isSignup ? 'Signup failed' : 'Login failed'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="host-login">
      <div className="login-container">
        <h1 className="login-logo">POP</h1>
        <p className="login-subtitle">
          {isSignup ? 'Create your host account' : 'Sign in to create events'}
        </p>

        <form onSubmit={handleSubmit} className="login-form">
          {error && <div className="error-message">{error}</div>}

          {isSignup && (
            <div className="form-group">
              <label>Business Name</label>
              <input
                type="text"
                value={businessName}
                onChange={(e) => setBusinessName(e.target.value)}
                required={isSignup}
                placeholder="Your business name"
              />
            </div>
          )}

          <div className="form-group">
            <label>Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              placeholder="host@example.com"
            />
          </div>

          <div className="form-group">
            <label>Password</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              placeholder="••••••••"
            />
          </div>

          <button type="submit" disabled={loading} className="login-btn">
            {loading
              ? isSignup
                ? 'Creating account...'
                : 'Signing in...'
              : isSignup
              ? 'Sign Up'
              : 'Sign In'}
          </button>

          <div className="auth-switch">
            <button
              type="button"
              onClick={() => {
                setIsSignup(!isSignup);
                setError(null);
              }}
              className="switch-link"
            >
              {isSignup
                ? 'Already have an account? Sign in'
                : "Don't have an account? Sign up"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

