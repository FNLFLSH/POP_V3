import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import api from '../../utils/api';
import { validatePassword, getPasswordRequirements } from '../../utils/passwordValidator';
import './HostLogin.css';

export default function HostLogin() {
  const navigate = useNavigate();
  const [isSignup, setIsSignup] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [businessName, setBusinessName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [passwordValidation, setPasswordValidation] = useState<{ isValid: boolean; errors: string[]; strength: string } | null>(null);
  const [showPasswordRequirements, setShowPasswordRequirements] = useState(false);

  // Validate password on change (for signup)
  useEffect(() => {
    if (isSignup && password) {
      const validation = validatePassword(password, email, businessName);
      setPasswordValidation(validation);
      setShowPasswordRequirements(true);
    } else {
      setPasswordValidation(null);
      setShowPasswordRequirements(false);
    }
  }, [password, email, businessName, isSignup]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    // Client-side validation for signup
    if (isSignup) {
      const validation = validatePassword(password, email, businessName);
      if (!validation.isValid) {
        setError(validation.errors.join('. '));
        setLoading(false);
        return;
      }
    }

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

        if (!token || !user) {
          setError('Invalid response from server');
          console.error('Missing token or user in response:', response.data);
          return;
        }

        if (user.role !== 'host') {
          setError('Host access required');
          return;
        }

        localStorage.setItem('token', token);
        console.log('Login successful, token saved, navigating to /host');
        navigate('/host');
      }
    } catch (err: any) {
      console.error('Auth error:', err);
      const errorMessage = err.response?.data?.error || err.message || (isSignup ? 'Signup failed' : 'Login failed');
      setError(errorMessage);
      console.error('Error details:', {
        status: err.response?.status,
        data: err.response?.data,
        message: err.message
      });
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
              placeholder={isSignup ? "At least 10 characters" : "••••••••"}
              minLength={isSignup ? 10 : undefined}
              maxLength={128}
            />
            {isSignup && showPasswordRequirements && (
              <div className="password-requirements">
                <div className={`password-strength ${passwordValidation?.strength || 'weak'}`}>
                  Strength: <span>{passwordValidation?.strength || 'weak'}</span>
                </div>
                <div className="requirements-list">
                  <div className="requirements-title">Password Requirements:</div>
                  {getPasswordRequirements().map((req, idx) => {
                    const isValid = !passwordValidation?.errors.some(err => 
                      req.toLowerCase().includes(err.toLowerCase().replace(/^at least /i, '').split(' ')[0])
                    );
                    return (
                      <div key={idx} className={`requirement ${isValid && password ? 'valid' : ''}`}>
                        {isValid && password ? '[OK]' : '[ ]'} {req}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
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

          {!isSignup && (
            <div className="forgot-password-link">
              <Link to="/forgot-password" className="forgot-link">
                Forgot your password?
              </Link>
            </div>
          )}
        </form>
      </div>
    </div>
  );
}

