import { NetworkBadge } from '@/components/ui/Badges';
import { Button } from '@/components/ui/Button';
import { QRCode } from '@/components/ui/QRCode';
import { supabase } from '@/lib/supabase';
import { formatCrypto, formatUSD, generateTxHash, truncateAddress } from '@/lib/utils';
import type { Invoice } from '@/types';
import { AlertCircle, CheckCircle2, Clock, Copy, Loader2, TreePine, Zap } from 'lucide-react';
import { useEffect, useState } from 'react';

interface CheckoutModalProps {
  invoice: Invoice | null;
  onClose: () => void;
}

type CheckoutState = 'waiting' | 'detected' | 'confirming' | 'confirmed';

export function CheckoutModal({ invoice, onClose }: CheckoutModalProps) {
  const [state, setState] = useState<CheckoutState>('waiting');
  const [copied, setCopied] = useState(false);
  const [timeLeft, setTimeLeft] = useState(0);
  const [simulating, setSimulating] = useState(false);

  useEffect(() => {
    if (!invoice) return;
    setState('waiting');
    setSimulating(false);

    const expires = new Date(invoice.expires_at).getTime();
    const update = () => {
      const remaining = Math.max(0, Math.floor((expires - Date.now()) / 1000));
      setTimeLeft(remaining);
    };
    update();
    const interval = setInterval(update, 1000);
    return () => clearInterval(interval);
  }, [invoice]);

  if (!invoice) return null;

  const handleSimulate = async () => {
    setSimulating(true);

    setState('detected');
    await supabase.from('invoices').update({ status: 'DETECTED' }).eq('id', invoice.id);
    await delay(1500);

    setState('confirming');
    await delay(2000);

    const txHash = generateTxHash();
    await supabase.from('transactions').insert({
      invoice_id: invoice.id,
      tx_hash: txHash,
      amount_received: invoice.amount_crypto,
      network: invoice.network,
    });
    await supabase.from('invoices').update({ status: 'CONFIRMED' }).eq('id', invoice.id);

    setState('confirmed');
    setSimulating(false);
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(invoice.deposit_address);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const minutes = Math.floor(timeLeft / 60);
  const seconds = timeLeft % 60;
  const timeStr = `${minutes}:${seconds.toString().padStart(2, '0')}`;
  const isExpired = timeLeft <= 0;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 animate-fade-in">
      <div className="absolute inset-0 bg-black/70 backdrop-blur-md" onClick={onClose} />
      <div className="relative w-full max-w-md rounded-2xl border shadow-2xl animate-scale-in overflow-hidden"
        style={{ borderColor: 'var(--border-color)', background: 'var(--bg-secondary)' }}>
        <div className="flex items-center justify-between border-b px-6 py-4" style={{ borderColor: 'var(--border-color)' }}>
          <div className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-brand-400 to-brand-600">
              <TreePine className="h-4 w-4 text-white" />
            </div>
            <span className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>Kipay Checkout</span>
          </div>
          {!isExpired && state !== 'confirmed' && (
            <div className={`flex items-center gap-1.5 text-sm font-medium ${timeLeft < 300 ? 'text-rose-500' : ''}`}
              style={timeLeft >= 300 ? { color: 'var(--text-secondary)' } : {}}>
              <Clock className="h-3.5 w-3.5" />
              {timeStr}
            </div>
          )}
        </div>

        <div className="p-6">
          {state === 'confirmed' ? (
            <ConfirmedState invoice={invoice} onClose={onClose} />
          ) : isExpired ? (
            <ExpiredState onClose={onClose} />
          ) : (
            <>
              <div className="text-center">
                <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>Amount Due</p>
                <p className="mt-1 text-3xl font-bold" style={{ color: 'var(--text-primary)' }}>{formatUSD(Number(invoice.amount_usd))}</p>
                <p className="mt-1 text-sm" style={{ color: 'var(--text-secondary)' }}>
                  {formatCrypto(Number(invoice.amount_crypto), invoice.currency)} · {invoice.network}
                </p>
              </div>

              <div className="mt-5 flex flex-col items-center">
                <div className="relative">
                  <QRCode data={invoice.qr_code_data} size={180} />
                  {state === 'detected' && (
                    <div className="absolute inset-0 flex items-center justify-center rounded-xl bg-sky-500/10 backdrop-blur-[2px]">
                      <div className="flex flex-col items-center gap-2">
                        <Loader2 className="h-8 w-8 animate-spin text-sky-500" />
                        <span className="text-sm font-medium text-sky-500">Payment Detected!</span>
                      </div>
                    </div>
                  )}
                  {state === 'confirming' && (
                    <div className="absolute inset-0 flex items-center justify-center rounded-xl bg-emerald-500/10 backdrop-blur-[2px]">
                      <div className="flex flex-col items-center gap-2">
                        <Loader2 className="h-8 w-8 animate-spin text-emerald-500" />
                        <span className="text-sm font-medium text-emerald-500">Confirming...</span>
                      </div>
                    </div>
                  )}
                </div>
                <p className="mt-3 text-xs" style={{ color: 'var(--text-secondary)' }}>Scan to pay with your crypto wallet</p>
              </div>

              <div className="mt-5">
                <label className="mb-1.5 block text-xs" style={{ color: 'var(--text-secondary)' }}>Or send manually to</label>
                <div className="flex items-center gap-2 rounded-lg border p-3" style={{ borderColor: 'var(--border-color)', background: 'var(--bg-tertiary)' }}>
                  <code className="flex-1 overflow-x-auto whitespace-nowrap font-mono text-xs scrollbar-thin" style={{ color: 'var(--text-primary)' }}>
                    {invoice.deposit_address}
                  </code>
                  <button
                    onClick={handleCopy}
                    className="shrink-0 rounded-md p-1.5 transition-colors hover:bg-brand-500/10"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    {copied ? <CheckCircle2 className="h-4 w-4 text-emerald-500" /> : <Copy className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <div className="mt-4 space-y-2 rounded-lg p-4" style={{ background: 'var(--bg-tertiary)' }}>
                <InfoRow label="Network" value={<NetworkBadge network={invoice.network} />} />
                <InfoRow label="Currency" value={invoice.currency} />
                <InfoRow label="Amount" value={formatCrypto(Number(invoice.amount_crypto), invoice.currency)} />
                <InfoRow label="Invoice ID" value={truncateAddress(invoice.id, 6)} mono />
              </div>

              <Button onClick={handleSimulate} disabled={simulating} className="mt-5 w-full" size="lg">
                {simulating ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Processing Payment...
                  </>
                ) : (
                  <>
                    <Zap className="h-4 w-4" />
                    Simulate Payment
                  </>
                )}
              </Button>

              <p className="mt-3 flex items-center justify-center gap-1.5 text-center text-xs" style={{ color: 'var(--text-muted)' }}>
                <AlertCircle className="h-3 w-3" />
                Demo mode — no real blockchain transaction is made
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function ConfirmedState({ invoice, onClose }: { invoice: Invoice; onClose: () => void }) {
  return (
    <div className="flex flex-col items-center py-4 animate-fade-in">
      <div className="flex h-16 w-16 items-center justify-center rounded-full bg-emerald-500/10">
        <CheckCircle2 className="h-10 w-10 text-emerald-500" />
      </div>
      <h3 className="mt-4 text-xl font-bold" style={{ color: 'var(--text-primary)' }}>Payment Confirmed!</h3>
      <p className="mt-1 text-sm" style={{ color: 'var(--text-secondary)' }}>Your payment has been received and verified on-chain</p>

      <div className="mt-5 w-full space-y-2 rounded-lg p-4" style={{ background: 'var(--bg-tertiary)' }}>
        <InfoRow label="Amount Paid" value={formatCrypto(Number(invoice.amount_crypto), invoice.currency)} />
        <InfoRow label="USD Value" value={formatUSD(Number(invoice.amount_usd))} />
        <InfoRow label="Network" value={<NetworkBadge network={invoice.network} />} />
        <InfoRow label="Status" value={<span className="text-sm font-medium text-emerald-500">Confirmed</span>} />
      </div>

      <Button onClick={onClose} className="mt-5 w-full" size="lg">Done</Button>
    </div>
  );
}

function ExpiredState({ onClose }: { onClose: () => void }) {
  return (
    <div className="flex flex-col items-center py-8 animate-fade-in">
      <div className="flex h-16 w-16 items-center justify-center rounded-full bg-rose-500/10">
        <AlertCircle className="h-10 w-10 text-rose-500" />
      </div>
      <h3 className="mt-4 text-xl font-bold" style={{ color: 'var(--text-primary)' }}>Invoice Expired</h3>
      <p className="mt-1 text-sm" style={{ color: 'var(--text-secondary)' }}>This invoice has expired. Please create a new one.</p>
      <Button onClick={onClose} className="mt-5 w-full" size="lg">Close</Button>
    </div>
  );
}

function InfoRow({ label, value, mono }: { label: string; value: React.ReactNode; mono?: boolean }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-xs" style={{ color: 'var(--text-secondary)' }}>{label}</span>
      <span className={`text-sm ${mono ? 'font-mono text-xs' : ''}`} style={{ color: 'var(--text-primary)' }}>{value}</span>
    </div>
  );
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
