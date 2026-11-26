import React, { useCallback, useState } from 'react';
import { ToastContext } from '../hooks/useToast';

/** Small eight-point star used as a decorative divider. */
export const Ornament = ({ className = '' }) => (
  <div className={`ornament ${className}`} aria-hidden="true">
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.1">
      <rect x="6" y="6" width="12" height="12" />
      <rect x="6" y="6" width="12" height="12" transform="rotate(45 12 12)" />
      <circle cx="12" cy="12" r="2" fill="currentColor" stroke="none" />
    </svg>
  </div>
);

export const PageHeader = ({ eyebrow, title, gold, lede, children }) => (
  <header className="page-header container">
    {eyebrow && <span className="eyebrow reveal">{eyebrow}</span>}
    <h1 className="reveal" style={{ '--i': 1 }}>
      {title} {gold && <span className="text-gold">{gold}</span>}
    </h1>
    {lede && <p className="lede reveal" style={{ '--i': 2 }}>{lede}</p>}
    <Ornament className="reveal" />
    {children}
  </header>
);

/** Wraps occurrences of `query` inside `text` with <mark>. */
export const Highlight = ({ text, query }) => {
  if (!query || !text) return text ?? null;
  const idx = text.indexOf(query);
  if (idx === -1) return text;
  return (
    <>
      {text.slice(0, idx)}
      <mark>{text.slice(idx, idx + query.length)}</mark>
      <Highlight text={text.slice(idx + query.length)} query={query} />
    </>
  );
};

/* ---------- Toasts ---------- */

export const ToastProvider = ({ children }) => {
  const [toasts, setToasts] = useState([]);
  const push = useCallback((message, type = 'success') => {
    const id = Math.random().toString(36).slice(2);
    setToasts((t) => [...t, { id, message, type }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 5000);
  }, []);
  return (
    <ToastContext.Provider value={push}>
      {children}
      <div className="toast-stack" role="status" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={`toast ${t.type}`}>
            <i className={`fas ${t.type === 'error' ? 'fa-circle-exclamation' : 'fa-circle-check'}`}></i>
            <span>{t.message}</span>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
};
