import { useState, useEffect } from 'react';
import { TrendingUp, TrendingDown, DollarSign, CheckCircle2, Clock, Activity, ArrowUpRight, Plus, Eye, X } from 'lucide-react';
import { formatUSD, formatCrypto, timeAgo, truncateAddress } from '@/lib/utils';
import { Card, NetworkBadge } from '@/components/ui/Badges';
import { Button } from '@/components/ui/Button';
import type { View } from '@/components/Sidebar';
import { dashboardApi } from '@/api/dashboard';
import { invoicesApi } from '@/api/invoice';

interface DashboardMetricsResponse {
  total_volume_usd: number;
  successful_payments_count: number;
  pending_invoices_count: number;
  success_rate: number;
  active_payment_links_count: number;
}

interface InvoiceItem {
  id: string;
  amount_usd: number;
  currency: string;
  network: string;
  amount_crypto: number;
  status: string;
  deposit_address: string;
  paymentlink_id?: string;
  created_at: string;
  confirmed_at?: string;
}

interface DashboardViewProps {
  onNavigate: (view: View) => void;
  onOpenCheckout: (invoice: any) => void;
}

export function DashboardView({ onNavigate, onOpenCheckout }: DashboardViewProps) {
  const [metrics, setMetrics] = useState<DashboardMetricsResponse | null>(null);
  const [recentInvoices, setRecentInvoices] = useState<InvoiceItem[]>([]);
  const [recentTx, setRecentTx] = useState<InvoiceItem[]>([]);
  const [selectedInvoice, setSelectedInvoice] = useState<InvoiceItem | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDashboard();
  }, []);

  async function loadDashboard() {
    setLoading(true);
    try {
      const [metricsRes, linkInvoicesRes, directInvoicesRes] = await Promise.all([
        dashboardApi.getMetrics(),
        invoicesApi.getAllLinkInvoice(),
        invoicesApi.getAllDirectInvoice(),
      ]);

      if (metricsRes && metricsRes.success) {
        setMetrics(metricsRes.data);
      }

      const linkList = linkInvoicesRes?.success && Array.isArray(linkInvoicesRes.data) ? linkInvoicesRes.data : [];
      const directList = directInvoicesRes?.success && Array.isArray(directInvoicesRes.data) ? directInvoicesRes.data : [];
      const combinedInvoices = [...linkList, ...directList];

      // Sort by creation date descending (newest first)
      combinedInvoices.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

      // Take the last 6 combined invoices
      setRecentInvoices(combinedInvoices.slice(0, 6));

      // Filter confirmed ones for recent transactions (taking last 6)
      const confirmedTx = combinedInvoices.filter((inv) => inv.status === 'CONFIRMED');
      setRecentTx(confirmedTx.slice(0, 6));
    } catch (error) {
      console.error('Failed to load dashboard data:', error);
    } finally {
      setLoading(false);
    }
  }

  if (loading || !metrics) {
    return (
      <div className="flex h-96 items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-brand-500 border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>Dashboard</h1>
          <p className="mt-1 text-sm" style={{ color: 'var(--text-secondary)' }}>Overview of your payment activity</p>
        </div>
        <Button onClick={() => onNavigate('invoices')}>
          <Plus className="h-4 w-4" />
          New Invoice
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard label="Total Volume" value={formatUSD(metrics.total_volume_usd)} icon={DollarSign} trend="+12.5%" trendUp accent="brand" />
        <MetricCard label="Successful Payments" value={metrics.successful_payments_count.toString()} icon={CheckCircle2} trend="+8.2%" trendUp accent="emerald" />
        <MetricCard label="Pending Invoices" value={metrics.pending_invoices_count.toString()} icon={Clock} trend="Awaiting" trendUp={false} accent="amber" />
        <MetricCard label="Success Rate" value={`${metrics.success_rate.toFixed(1)}%`} icon={Activity} trend="+0.3%" trendUp accent="sky" />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <div className="flex items-center justify-between px-6 py-4">
            <h2 className="text-base font-semibold" style={{ color: 'var(--text-primary)' }}>Recent Invoices</h2>
            <button onClick={() => onNavigate('invoices')} className="flex items-center gap-1 text-sm text-brand-500 hover:text-brand-600">
              View all <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="divide-y" style={{ borderColor: 'var(--border-color)' }}>
            {recentInvoices.length === 0 && <div className="px-6 py-8 text-center text-sm" style={{ color: 'var(--text-secondary)' }}>No invoices yet</div>}
            {recentInvoices.map((inv) => (
              <div key={inv.id} className="flex items-center justify-between px-6 py-3 transition-colors hover:bg-brand-500/5 cursor-pointer">
                <div className="flex items-center gap-3 flex-1" onClick={() => onOpenCheckout(inv)}>
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg text-xs font-bold" style={{ background: 'var(--bg-tertiary)', color: 'var(--text-muted)' }}>
                    {inv.currency.slice(0, 3)}
                  </div>
                  <div>
                    <p className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>{formatUSD(Number(inv.amount_usd))}</p>
                    <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>{truncateAddress(inv.deposit_address, 4)} · {timeAgo(inv.created_at)}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <NetworkBadge network={inv.network} />
                  {inv.paymentlink_id ? (
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${inv.status === 'CONFIRMED' ? 'bg-emerald-500/10 text-emerald-500' : 'bg-amber-500/10 text-amber-500'}`}>
                      {inv.status}
                    </span>
                  ) : (
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-brand-500/10 text-brand-500">
                      API-Generated
                    </span>
                  )}
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedInvoice(inv);
                    }}
                    className="p-1.5 rounded-lg transition-colors hover:bg-brand-500/10 ml-1"
                    style={{ color: 'var(--text-secondary)' }}
                    title="View Details"
                  >
                    <Eye className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </Card>

        <Card>
          <div className="flex items-center justify-between px-6 py-4">
            <h2 className="text-base font-semibold" style={{ color: 'var(--text-primary)' }}>Recent Transactions</h2>
            <button onClick={() => onNavigate('transactions')} className="flex items-center gap-1 text-sm text-brand-500 hover:text-brand-600">
              View all <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="divide-y" style={{ borderColor: 'var(--border-color)' }}>
            {recentTx.length === 0 && <div className="px-6 py-8 text-center text-sm" style={{ color: 'var(--text-secondary)' }}>No transactions yet</div>}
            {recentTx.map((tx) => (
              <div key={tx.id} className="flex items-center justify-between px-6 py-3 transition-colors hover:bg-brand-500/5">
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-500/10">
                    <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                  </div>
                  <div>
                    <p className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>
                      {formatCrypto(Number(tx.amount_crypto), tx.currency)}
                    </p>
                    <p className="font-mono text-xs" style={{ color: 'var(--text-secondary)' }}>{truncateAddress(tx.id, 6)}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <NetworkBadge network={tx.network} />
                  <span className="text-xs" style={{ color: 'var(--text-secondary)' }}>{timeAgo(tx.confirmed_at || tx.created_at)}</span>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Invoice Detail Popup Modal */}
      {selectedInvoice && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
          <div
            className="w-full max-w-lg rounded-xl border p-6 shadow-2xl transition-all animate-in fade-in zoom-in-95 duration-200"
            style={{ background: 'var(--bg-secondary)', borderColor: 'var(--border-color)' }}
          >
            <div className="flex items-center justify-between border-b pb-4" style={{ borderColor: 'var(--border-color)' }}>
              <div className="flex items-center gap-3">
                <NetworkBadge network={selectedInvoice.network} />
                <h3 className="text-lg font-bold" style={{ color: 'var(--text-primary)' }}>Invoice Details</h3>
              </div>
              <button
                onClick={() => setSelectedInvoice(null)}
                className="p-1.5 rounded-lg transition-colors hover:bg-brand-500/10"
                style={{ color: 'var(--text-secondary)' }}
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 space-y-3 text-sm">
              <div className="flex justify-between py-1 border-b" style={{ borderColor: 'var(--border-color)' }}>
                <span style={{ color: 'var(--text-secondary)' }}>ID</span>
                <span className="font-medium" style={{ color: 'var(--text-primary)' }}>{selectedInvoice.id}</span>
              </div>
              <div className="flex justify-between py-1 border-b" style={{ borderColor: 'var(--border-color)' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Type / Source</span>
                {selectedInvoice.paymentlink_id ? (
                  <span className="font-medium" style={{ color: 'var(--text-primary)' }}>Payment Link ({selectedInvoice.paymentlink_id})</span>
                ) : (
                  <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-brand-500/10 text-brand-500">
                    API-Generated
                  </span>
                )}
              </div>
              <div className="flex justify-between py-1 border-b" style={{ borderColor: 'var(--border-color)' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Amount (USD)</span>
                <span className="font-bold" style={{ color: 'var(--text-primary)' }}>{formatUSD(Number(selectedInvoice.amount_usd))}</span>
              </div>
              <div className="flex justify-between py-1 border-b" style={{ borderColor: 'var(--border-color)' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Amount Crypto</span>
                <span className="font-bold" style={{ color: 'var(--text-primary)' }}>{formatCrypto(Number(selectedInvoice.amount_crypto), selectedInvoice.currency)}</span>
              </div>
              <div className="flex justify-between py-1 border-b" style={{ borderColor: 'var(--border-color)' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Status</span>
                <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${selectedInvoice.status === 'CONFIRMED' ? 'bg-emerald-500/10 text-emerald-500' : 'bg-amber-500/10 text-amber-500'}`}>
                  {selectedInvoice.status}
                </span>
              </div>
              <div className="flex justify-between py-1 border-b" style={{ borderColor: 'var(--border-color)' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Created At</span>
                <span style={{ color: 'var(--text-primary)' }}>{new Date(selectedInvoice.created_at).toLocaleString()}</span>
              </div>
              <div className="pt-2">
                <span className="block text-xs uppercase mb-1" style={{ color: 'var(--text-secondary)' }}>Deposit Address</span>
                <div className="p-2.5 rounded-lg border font-mono text-xs break-all" style={{ background: 'var(--bg-primary)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}>
                  {selectedInvoice.deposit_address}
                </div>
              </div>
            </div>

            <div className="mt-6 flex justify-end">
              <button
                onClick={() => setSelectedInvoice(null)}
                className="px-4 py-2 rounded-lg text-sm font-medium transition-colors bg-brand-500 text-white hover:opacity-90"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function MetricCard({
  label, value, icon: Icon, trend, trendUp, accent,
}: {
  label: string;
  value: string;
  icon: React.ComponentType<{ className?: string }>;
  trend: string;
  trendUp: boolean;
  accent: 'brand' | 'emerald' | 'amber' | 'sky';
}) {
  const accents = {
    brand: 'bg-brand-500/10 text-brand-500',
    emerald: 'bg-emerald-500/10 text-emerald-500',
    amber: 'bg-amber-500/10 text-amber-500',
    sky: 'bg-sky-500/10 text-sky-500',
  };

  return (
    <Card className="p-5 transition-all duration-200 hover:border-brand-500/40">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>{label}</p>
          <p className="mt-2 text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>{value}</p>
        </div>
        <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${accents[accent]}`}>
          <Icon className="h-5 w-5" />
        </div>
      </div>
      <div className="mt-3 flex items-center gap-1.5">
        {trendUp ? <TrendingUp className="h-3.5 w-3.5 text-emerald-500" /> : <TrendingDown className="h-3.5 w-3.5" style={{ color: 'var(--text-muted)' }} />}
        <span className={`text-xs font-medium ${trendUp ? 'text-emerald-500' : ''}`} style={trendUp ? {} : { color: 'var(--text-muted)' }}>{trend}</span>
        <span className="text-xs" style={{ color: 'var(--text-muted)' }}>vs last period</span>
      </div>
    </Card>
  );
}
