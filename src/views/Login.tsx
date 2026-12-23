import React from 'react';
import { Smartphone, Lock, ArrowRight, Eye, EyeOff } from 'lucide-react';
import { useLogin } from '../hooks/useLogin';
import type { StoredAdminUser } from '../config/api';
import { styles } from '../styles/Login.styles';

interface LoginProps {
  onLoginSuccess: (token: string, mobileNumber: string, user?: StoredAdminUser) => void;
  showToast: (msg: string, type: 'success' | 'error') => void;
  onNavigateToPrivacy?: () => void;
}

export const Login: React.FC<LoginProps> = ({ onLoginSuccess, showToast, onNavigateToPrivacy }) => {
  const {
    mobileInput,
    setMobileInput,
    password,
    setPassword,
    showPassword,
    setShowPassword,
    loading,
    handleLogin,
  } = useLogin({ onLoginSuccess, showToast });

  return (
    <div style={styles.container}>
      <div style={styles.card} className="glass-panel animate-fade-in">
        <div style={styles.header}>
          <div style={styles.logoCircle}>
            <img src="/logo.jpg" alt="Shree Oswal Shree Sangh Ghanerao" style={styles.logoImg} />
          </div>
          <h1 style={styles.title}>Admin Portal</h1>
          <p style={styles.subtitle}>Enter your credentials to access the dashboard</p>
        </div>

        <form onSubmit={handleLogin}>
          <div className="form-group">
            <label className="form-label" htmlFor="admin-mobile-input">Mobile Number</label>
            <div style={styles.inputWrapper}>
              <Smartphone size={18} style={styles.inputIcon} />
              <input
                id="admin-mobile-input"
                type="tel"
                autoComplete="tel"
                placeholder="9969557855"
                value={mobileInput}
                onChange={(e) => setMobileInput(e.target.value)}
                className="form-input"
                style={styles.paddedInput}
                disabled={loading}
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="admin-password-input">Password</label>
            <div style={styles.inputWrapper}>
              <Lock size={18} style={styles.inputIcon} />
              <input
                id="admin-password-input"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                placeholder="Enter admin password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="form-input"
                style={styles.passwordInput}
                disabled={loading}
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                style={styles.passwordToggleBtn}
                disabled={loading}
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          <button type="submit" className="btn btn-primary" style={styles.submitBtn} disabled={loading}>
            {loading ? 'Signing in...' : 'Sign In'}
            <ArrowRight size={16} />
          </button>
        </form>
      </div>

      <div style={{ marginTop: '24px', textAlign: 'center', fontSize: '0.82rem', color: 'var(--text-muted)' }}>
        <span>Community Connect</span>
        <span style={{ margin: '0 8px' }}>•</span>
        <a
          href="/privacy-policy"
          onClick={(e) => {
            e.preventDefault();
            if (onNavigateToPrivacy) {
              onNavigateToPrivacy();
            } else {
              window.location.href = '/privacy-policy';
            }
          }}
          style={{
            color: 'var(--accent-hover)',
            textDecoration: 'none',
            cursor: 'pointer',
            fontWeight: 500,
          }}
        >
          Privacy Policy
        </a>
      </div>
    </div>
  );
};
