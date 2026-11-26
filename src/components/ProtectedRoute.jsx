import React, { useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';

// Local preview only: `VITE_DEV_SKIP_AUTH=1 npm run dev` skips the session check.
// `import.meta.env.DEV` is false in production builds, so this never ships enabled.
const SKIP_AUTH = import.meta.env.DEV && import.meta.env.VITE_DEV_SKIP_AUTH === '1';

const ProtectedRoute = ({ children }) => {
  const [status, setStatus] = useState(SKIP_AUTH ? 'authed' : 'loading'); // loading | authed | unauthed

  useEffect(() => {
    if (SKIP_AUTH) return;
    let alive = true;
    (async () => {
      try {
        const res = await fetch('/.netlify/functions/auth-check', {
          method: 'GET',
          credentials: 'include',
        });
        if (alive) setStatus(res.ok ? 'authed' : 'unauthed');
      } catch {
        if (alive) setStatus('unauthed');
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  if (status === 'loading') {
    return (
      <div className="route-loader" role="status">
        <span className="brand-mark"><i className="fas fa-crown" aria-hidden="true"></i></span>
        <span>טוען את הממלכה…</span>
      </div>
    );
  }

  if (status !== 'authed') return <Navigate to="/" replace />;
  return children;
};

export default ProtectedRoute;
