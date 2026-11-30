import { useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import './Login.css';

export default function Login() {
  const { login, register, loading, error, clearError } = useAuth();
  const [isRegister, setIsRegister] = useState(false);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!username.trim() || !password.trim()) return;
    try {
      if (isRegister) {
        await register(username.trim(), password);
      } else {
        await login(username.trim(), password);
      }
    } catch {
      /* error is set in context */
    }
  };

  const selectMode = (nextIsRegister) => {
    if (nextIsRegister === isRegister) return;
    setIsRegister(nextIsRegister);
    clearError();
  };

  const toggleMode = () => {
    setIsRegister((prev) => !prev);
    clearError();
  };

  return (
    <div className="login-page">
      {/* Ambient glow blobs */}
      <div className="login-ambient" aria-hidden="true">
        <span className="login-blob login-blob--primary" />
        <span className="login-blob login-blob--secondary" />
      </div>

      <div className="login-card">
        <div className="login-header">
          {/* SVG Monogram (L path strokes) */}
          <div className="login-logo">
            <svg
              className="login-monogram"
              viewBox="0 0 48 48"
              width="48"
              height="48"
              fill="none"
              aria-hidden="true"
            >
              <defs>
                <linearGradient id="lynk-monogram-grad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#5271F5" />
                  <stop offset="100%" stopColor="#38BDF8" />
                </linearGradient>
              </defs>
              <rect
                x="1"
                y="1"
                width="46"
                height="46"
                rx="10"
                fill="#141720"
                stroke="rgba(255, 255, 255, 0.1)"
                strokeWidth="1.5"
              />
              <path
                d="M17 13V33H32"
                stroke="url(#lynk-monogram-grad)"
                strokeWidth="4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M23 13V27H32"
                stroke="rgba(230, 234, 242, 0.35)"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>

          <h1 className="login-title">Lynk</h1>
          <p className="login-subtitle">
            {isRegister ? 'Create your workspace account' : 'Sign in to continue to your workspace'}
          </p>
        </div>

        {/* Segmented mode tabs */}
        <div className="login-tabs" role="tablist" aria-label="Authentication mode">
          <button
            type="button"
            role="tab"
            id="tab-signin"
            aria-selected={!isRegister}
            className={`login-tab${!isRegister ? ' is-active' : ''}`}
            onClick={() => selectMode(false)}
          >
            Sign In
          </button>
          <button
            type="button"
            role="tab"
            id="tab-register"
            aria-selected={isRegister}
            className={`login-tab${isRegister ? ' is-active' : ''}`}
            onClick={() => selectMode(true)}
          >
            Register
          </button>
        </div>

        <form className="login-form" onSubmit={handleSubmit}>
          <div className="login-field">
            <label htmlFor="username">Username</label>
            <input
              id="username"
              type="text"
              placeholder="Enter your username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              autoComplete="username"
              autoFocus
            />
          </div>

          <div className="login-field">
            <label htmlFor="password">Password</label>
            <input
              id="password"
              type="password"
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete={isRegister ? 'new-password' : 'current-password'}
            />
          </div>

          {error && (
            <p className="login-error" role="alert">
              {error}
            </p>
          )}

          <button
            className="login-btn"
            type="submit"
            disabled={loading || !username.trim() || !password.trim()}
          >
            {loading ? (
              <span className="login-spinner" aria-hidden="true" />
            ) : isRegister ? (
              'Create Account'
            ) : (
              'Sign In'
            )}
          </button>
        </form>

        <p className="login-toggle">
          {isRegister ? 'Already have an account?' : "Don't have an account?"}
          <button type="button" onClick={toggleMode}>
            {isRegister ? 'Sign In' : 'Register'}
          </button>
        </p>
      </div>
    </div>
  );
}
