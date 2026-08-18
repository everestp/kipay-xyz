import { type ReactNode } from 'react';

interface StatusBadgeProps {
  status: string;
  variant?: 'invoice' | 'active';
}

export function StatusBadge({ status, variant = 'invoice' }: StatusBadgeProps) {
  const styles: Record<string, { bg: string; text: string; dot: string; label: string }> = {
    PENDING: { bg: 'bg-amber-500/10', text: 'text-amber-500', dot: 'bg-amber-500', label: 'Pending' },
    DETECTED: { bg: 'bg-sky-500/10', text: 'text-sky-500', dot: 'bg-sky-500', label: 'Detected' },
    CONFIRMED: { bg: 'bg-emerald-500/10', text: 'text-emerald-500', dot: 'bg-emerald-500', label: 'Confirmed' },
    EXPIRED: { bg: 'bg-slate-500/10', text: 'text-slate-500', dot: 'bg-slate-500', label: 'Expired' },
    FAILED: { bg: 'bg-rose-500/10', text: 'text-rose-500', dot: 'bg-rose-500', label: 'Failed' },
    ACTIVE: { bg: 'bg-emerald-500/10', text: 'text-emerald-500', dot: 'bg-emerald-500', label: 'Active' },
    INACTIVE: { bg: 'bg-slate-500/10', text: 'text-slate-500', dot: 'bg-slate-500', label: 'Inactive' },
    REVOKED: { bg: 'bg-rose-500/10', text: 'text-rose-500', dot: 'bg-rose-500', label: 'Revoked' },
  };

  const s = styles[status] || styles.PENDING;
  const label = variant === 'active' && status === 'true' ? 'Active' : variant === 'active' && status === 'false' ? 'Inactive' : s.label;

  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${s.bg} ${s.text}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${s.dot} ${status === 'PENDING' || status === 'DETECTED' ? 'animate-pulse-slow' : ''}`} />
      {label}
    </span>
  );
}

interface NetworkBadgeProps {
  network: string;
}

export function NetworkBadge({ network }: NetworkBadgeProps) {
  const meta: Record<string, { name: string; color: string; bgColor: string }> = {
    polygon: { name: 'Polygon', color: 'text-purple-500', bgColor: 'bg-purple-500/10' },
    solana: { name: 'Solana', color: 'text-teal-500', bgColor: 'bg-teal-500/10' },
    ethereum: { name: 'Ethereum', color: 'text-blue-500', bgColor: 'bg-blue-500/10' },
  };
  const m = meta[network] || meta.polygon;

  return (
    <span className={`inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-xs font-medium ${m.bgColor} ${m.color}`}>
      {m.name}
    </span>
  );
}

interface CardProps {
  children: ReactNode;
  className?: string;
}

export function Card({ children, className = '' }: CardProps) {
  return (
    <div className={`rounded-xl border ${className}`} style={{ borderColor: 'var(--border-color)', background: 'var(--bg-secondary)' }}>
      {children}
    </div>
  );
}
