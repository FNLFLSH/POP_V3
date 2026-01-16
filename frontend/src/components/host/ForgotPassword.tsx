import { useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../../utils/api';
import './ForgotPassword.css';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [resetLink, setResetLink] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setSuccess(false);
    setResetLink(null);

    try {
      const response = await api.post('/api/auth/forgot-password', { email });
      setSuccess(true);
      // In dev mode, show the reset link. In production, this won't be in response
      if (response.data.reset_link) {
        setResetLink(response.data.reset_link);
      }
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to send reset email');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="forgot-password">
      <div className="login-container">
        <h1 className="login-logo">POP</h1>
        <p className="login-subtitle">Reset your password</p>

        {success ? (
          <div className="success-message">
            <p>{success && !resetLink ? 'If an account exists with this email, a password reset link has been sent.' : 'Password reset link generated!'}</p>
            {resetLink && (
              <div className="reset-link-box">
                <p className="reset-link-label">Development Mode - Reset Link:</p>
                <a href={resetLink} className="reset-link">
                  {resetLink}
                </a>
                <p className="reset-link-note">In production, this link would be sent via email.</p>
              </div>
            )}
            <div className="back-link">
              <Link to="/" className="back-to-login-link">
                Back to Login
              </Link>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="login-form">
            {error && <div className="error-message">{error}</div>}

            <div className="form-group">
              <label>Email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                placeholder="your@email.com"
              />
              <p className="form-help">
                Enter your email address and we'll send you a link to reset your password.
              </p>
            </div>

            <button type="submit" disabled={loading} className="login-btn">
              {loading ? 'Sending...' : 'Send Reset Link'}
            </button>

            <div className="back-link">
              <Link to="/" className="back-to-login-link">
                ← Back to Login
              </Link>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

