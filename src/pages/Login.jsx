import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Ornament } from '../components/ui';
import '../styles/login.css';

const Login = () => {
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [show, setShow] = useState(false);
  const [shake, setShake] = useState(0);
  const navigate = useNavigate();

  const fail = (msg) => {
    setError(msg);
    setShake((n) => n + 1);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const res = await fetch('/.netlify/functions/verify-login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
        credentials: 'include',
      });

      const data = await res.json().catch(() => ({}));
      if (res.status === 401) {
        fail('קוד שגוי. נסו שוב.');
        return;
      }
      if (!res.ok || !data.ok) {
        // Server misconfigured / functions not running — not the user's fault.
        if (data.error) console.error('Login server error:', data.error);
        fail('תקלה בשרת. נסו שוב בעוד רגע.');
        return;
      }

      navigate('/home');
    } catch {
      fail('שגיאה בהתחברות. נסו שוב.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page">
      <div className="login-glow" aria-hidden="true" />
      <svg className="login-star" viewBox="0 0 200 200" aria-hidden="true">
        <g fill="none" stroke="currentColor" strokeWidth="0.3">
          <rect x="40" y="40" width="120" height="120" />
          <rect x="40" y="40" width="120" height="120" transform="rotate(45 100 100)" />
          <circle cx="100" cy="100" r="85" />
          <circle cx="100" cy="100" r="98" strokeDasharray="1 3" />
        </g>
      </svg>

      <main className="login-box" key={shake} data-shake={shake > 0 || undefined}>
        <span className="login-crown"><i className="fas fa-crown" aria-hidden="true"></i></span>

        <span className="eyebrow">ברוכים הבאים</span>
        <h1>
          משפחת <span className="text-gold">הבלין</span>
        </h1>
        <Ornament />
        <p className="login-hint">
          <i className="fas fa-key" aria-hidden="true"></i>
          רמז: קוד הכניסה נמצא בבית של סבא וסבתא
        </p>

        <form onSubmit={handleSubmit} className="login-form">
          {/* Hidden username so password managers & Chrome's a11y check are happy */}
          <input type="text" name="username" autoComplete="username" value="havlin-family" readOnly hidden />
          <label htmlFor="password" className="sr-only">קוד כניסה</label>
          <div className="pw-field">
            <input
              type={show ? 'text' : 'password'}
              className="input"
              id="password"
              placeholder="הקישו קוד כניסה"
              autoComplete="current-password"
              autoFocus
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={loading}
              aria-invalid={!!error}
              aria-describedby={error ? 'login-error' : undefined}
            />
            <button
              type="button"
              className="pw-toggle"
              onClick={() => setShow((s) => !s)}
              aria-label={show ? 'הסתרת הקוד' : 'הצגת הקוד'}
            >
              <i className={`fas ${show ? 'fa-eye-slash' : 'fa-eye'}`} aria-hidden="true"></i>
            </button>
          </div>

          <button type="submit" className="btn btn-primary login-submit" disabled={loading || !password}>
            {loading ? (
              <><i className="fas fa-spinner fa-spin" aria-hidden="true"></i> בודק…</>
            ) : (
              <>כניסה לממלכה <i className="fas fa-arrow-left" aria-hidden="true"></i></>
            )}
          </button>

          <p id="login-error" className={`login-error ${error ? 'show' : ''}`} role="alert">
            {error && <><i className="fas fa-circle-exclamation" aria-hidden="true"></i> {error}</>}
          </p>
        </form>
      </main>

      <p className="login-foot">מורשת של תורה, חסידות ומסירות</p>
    </div>
  );
};

export default Login;
