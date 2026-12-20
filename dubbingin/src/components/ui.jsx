import { useEffect } from 'react';
import { native } from '../lib/native.js';
import { tap } from '../store.js';

export function Sheet({ children, onClose, wide, dismissable = true }) {
  useEffect(() => {
    const off = native.onBack(() => { if (dismissable) onClose?.(); return true; });
    return off;
  }, [onClose, dismissable]);
  return (
    <div className="veil" onPointerDown={e => { if (e.target === e.currentTarget && dismissable) onClose?.(); }}>
      <div className={`sheet ${wide ? 'wide' : ''}`}>{children}</div>
    </div>
  );
}

export function Btn({ kind = '', small, onClick, children, ...rest }) {
  return <button className={`btn ${kind} ${small ? 'small' : ''}`} onClick={e => { tap(); onClick?.(e); }} {...rest}>{children}</button>;
}

export function IconBtn({ on, onClick, children, title, ...rest }) {
  return <button className={`icon-btn ${on ? 'on' : ''}`} aria-label={title} title={title} onClick={e => { tap(); onClick?.(e); }} {...rest}>{children}</button>;
}

export function Bar({ value }) {
  return <div className="bar"><i style={{ width: `${Math.max(0, Math.min(1, value)) * 100}%` }} /></div>;
}

export function Logo({ size = 46 }) {
  return (
    <svg className="logo" width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <defs>
        <linearGradient id="lg1" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#ffd56b" /><stop offset="1" stopColor="#ff8a3d" /></linearGradient>
      </defs>
      <rect width="64" height="64" rx="18" fill="url(#lg1)" />
      <rect x="22" y="12" width="20" height="30" rx="10" fill="#1a1405" />
      <rect x="27" y="17" width="4" height="12" rx="2" fill="#ffd56b" opacity=".85" />
      <path d="M16 32c0 9 7 16 16 16s16-7 16-16" fill="none" stroke="#1a1405" strokeWidth="5" strokeLinecap="round" />
      <path d="M32 48v6" stroke="#1a1405" strokeWidth="5" strokeLinecap="round" />
      <circle cx="49" cy="15" r="6" fill="#ff3b5c" stroke="#1a1405" strokeWidth="3" />
    </svg>
  );
}
