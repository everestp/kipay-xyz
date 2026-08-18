import type { InvoiceStatus, SupportedCurrency, SupportedNetwork } from '@/types';

export function formatUSD(value: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
}

export function formatCrypto(value: number, currency: SupportedCurrency): string {
  const decimals = currency === 'ETH' ? 4 : 2;
  return `${value.toFixed(decimals)} ${currency}`;
}

export function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatShortDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });
}

export function timeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

export function truncateAddress(address: string, chars = 6): string {
  if (address.length <= chars * 2 + 2) return address;
  return `${address.slice(0, chars)}...${address.slice(-chars)}`;
}

export function truncateHash(hash: string, chars = 8): string {
  if (hash.length <= chars * 2 + 2) return hash;
  return `${hash.slice(0, chars)}...${hash.slice(-chars)}`;
}

export const STATUS_COLORS: Record<InvoiceStatus, { bg: string; text: string; dot: string; label: string }> = {
  PENDING: { bg: 'bg-amber-500/10', text: 'text-amber-400', dot: 'bg-amber-400', label: 'Pending' },
  DETECTED: { bg: 'bg-sky-500/10', text: 'text-sky-400', dot: 'bg-sky-400', label: 'Detected' },
  CONFIRMED: { bg: 'bg-emerald-500/10', text: 'text-emerald-400', dot: 'bg-emerald-400', label: 'Confirmed' },
  EXPIRED: { bg: 'bg-slate-500/10', text: 'text-slate-400', dot: 'bg-slate-400', label: 'Expired' },
  FAILED: { bg: 'bg-rose-500/10', text: 'text-rose-400', dot: 'bg-rose-400', label: 'Failed' },
};

export const NETWORK_META: Record<SupportedNetwork, { name: string; color: string; bgColor: string }> = {
  polygon: { name: 'Polygon', color: 'text-purple-400', bgColor: 'bg-purple-500/10' },
  solana: { name: 'Solana', color: 'text-teal-400', bgColor: 'bg-teal-500/10' },
  ethereum: { name: 'Ethereum', color: 'text-blue-400', bgColor: 'bg-blue-500/10' },
};

export const CURRENCY_META: Record<SupportedCurrency, { name: string; symbol: string }> = {
  USDT: { name: 'Tether', symbol: '₮' },
  USDC: { name: 'USD Coin', symbol: '$' },
  POL: { name: 'Polygon', symbol: '⬡' },
  ETH: { name: 'Ethereum', symbol: 'Ξ' },
};

export const NETWORK_CURRENCY_MAP: Record<SupportedNetwork, SupportedCurrency[]> = {
  polygon: ['USDT', 'USDC', 'POL'],
  ethereum: ['USDT', 'USDC', 'ETH'],
  solana: ['USDC',"SOL"],
};

export function generateApiKey(): { prefix: string; fullKey: string; hash: string } {
  const random = Math.random().toString(36).slice(2, 10) + Math.random().toString(36).slice(2, 10);
  const fullKey = `cp_live_${random}`;
  const prefix = fullKey.slice(0, 12);
  const hash = `hash_${random}`;
  return { prefix, fullKey, hash };
}

export function generateTxHash(): string {
  const chars = '0123456789abcdef';
  let hash = '0x';
  for (let i = 0; i < 64; i++) {
    hash += chars[Math.floor(Math.random() * chars.length)];
  }
  return hash;
}

export function generateWalletAddress(network: SupportedNetwork): string {
  const chars = '0123456789abcdef';
  if (network === 'solana') {
    const base58 = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
    let addr = '';
    for (let i = 0; i < 44; i++) {
      addr += base58[Math.floor(Math.random() * base58.length)];
    }
    return addr;
  }
  let addr = '0x';
  for (let i = 0; i < 40; i++) {
    addr += chars[Math.floor(Math.random() * chars.length)];
  }
  return addr;
}
