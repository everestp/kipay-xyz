import { useState, useEffect } from 'react';
import { Search, ArrowLeftRight, CheckCircle2, Eye, X } from 'lucide-react';
import { formatCrypto, truncateAddress, truncateHash } from '@/lib/utils';
import { Card, NetworkBadge } from '@/components/ui/Badges';
import { transactionsApi } from '@/api/transactions';

// Define the type based on your API response structure
interface SettledTransaction {
  id: string;
  invoice_id: string;
  tx_hash: string;
  network: string;
  amount_crypto: number;
  currency: string;
  status: string;
  block_number: number;
  created_at: string;
}

export function TransactionsView() {
  const [transactions, setTransactions] = useState<SettledTransaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedTx, setSelectedTx] = useState<SettledTransaction | null>(null);

  useEffect(() => {
    loadTransactions();
  }, []);

  async function loadTransactions() {
    setLoading(true);
    try {
      // Calling your backend API function
      const response = await transactionsApi.listSettledTransactions();
      if (response && response.success && response.data) {
        setTransactions(response.data);
      }
    } catch (error) {
      console.error('Failed to load settled transactions:', error);
    } finally {
      setLoading(false);
    }
  }

  const filtered = transactions.filter((tx) => {
    if (!search) return true;
    const q = search.toLowerCase();
    return (
      tx.tx_hash.toLowerCase().includes(q) ||
      tx.currency.toLowerCase().includes(q) ||
      tx.network.toLowerCase().includes(q) ||
      tx.invoice_id.toLowerCase().includes(q)
    );
  });

  const totalVolumeCrypto = transactions.reduce((sum, tx) => sum + (tx.amount_crypto || 0), 0);

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>Transactions</h1>
        <p className="mt-1 text-sm" style={{ color: 'var(--text-secondary)' }}>Confirmed on-chain settled payments</p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card className="p-5">
          <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>Total Transactions</p>
          <p className="mt-2 text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>{transactions.length}</p>
        </Card>
        <Card className="p-5">
          <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>Total Volume</p>
          <p className="mt-2 text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>{totalVolumeCrypto.toFixed(2)}</p>
        </Card>
        <Card className="p-5">
          <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>Networks</p>
          <p className="mt-2 text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>{new Set(transactions.map((t) => t.network)).size}</p>
        </Card>
      </div>

      <div className="relative max-w-md">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2" style={{ color: 'var(--text-muted)' }} />
        <input
          type="text"
          placeholder="Search by hash, currency, network, or invoice..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full rounded-lg border py-2.5 pl-10 pr-4 text-sm outline-none transition-colors focus:border-brand-500"
          style={{ borderColor: 'var(--border-color)', background: 'var(--bg-secondary)', color: 'var(--text-primary)' }}
        />
      </div>

      <Card className="overflow-hidden">
        {loading ? (
          <div className="flex h-64 items-center justify-center">
            <div className="h-8 w-8 animate-spin rounded-full border-2 border-brand-500 border-t-transparent" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex h-64 flex-col items-center justify-center gap-3" style={{ color: 'var(--text-secondary)' }}>
            <ArrowLeftRight className="h-12 w-12" style={{ color: 'var(--text-faint)' }} />
            <p>No transactions found</p>
          </div>
        ) : (
          <div className="overflow-x-auto scrollbar-thin">
            <table className="w-full">
              <thead>
                <tr className="border-b text-left text-xs uppercase tracking-wider" style={{ borderColor: 'var(--border-color)', color: 'var(--text-secondary)' }}>
                  <th className="px-6 py-3 font-medium">Transaction Hash</th>
                  <th className="px-6 py-3 font-medium">Amount</th>
                  <th className="px-6 py-3 font-medium">Network</th>
                  <th className="px-6 py-3 font-medium">Invoice ID</th>
                  <th className="px-6 py-3 font-medium">Status</th>
                  <th className="px-6 py-3 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y" style={{ borderColor: 'var(--border-color)' }}>
                {filtered.map((tx) => (
                  <tr key={tx.id} className="group transition-colors hover:bg-brand-500/5">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />
                        <code className="font-mono text-xs" style={{ color: 'var(--text-primary)' }}>{truncateHash(tx.tx_hash, 6)}</code>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>
                        {formatCrypto(tx.amount_crypto, tx.currency)}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        <NetworkBadge network={tx.network} />
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <code className="font-mono text-xs" style={{ color: 'var(--text-muted)' }}>{truncateAddress(tx.invoice_id, 6)}</code>
                    </td>
                    <td className="px-6 py-4">
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-500/10 text-emerald-500">
                        {tx.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <button
                        onClick={() => setSelectedTx(tx)}
                        className="p-2 rounded-lg transition-colors hover:bg-brand-500/10"
                        style={{ color: 'var(--text-secondary)' }}
                        title="View Details"
                      >
                        <Eye className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Detail Popup Card with Animation */}
      {selectedTx && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
          <div
            className="w-full max-w-lg rounded-xl border p-6 shadow-2xl transition-all animate-in fade-in zoom-in-95 duration-200"
            style={{ background: 'var(--bg-secondary)', borderColor: 'var(--border-color)' }}
          >
            <div className="flex items-center justify-between border-b pb-4" style={{ borderColor: 'var(--border-color)' }}>
              <div className="flex items-center gap-3">
                <NetworkBadge network={selectedTx.network} />
                <h3 className="text-lg font-bold" style={{ color: 'var(--text-primary)' }}>Transaction Details</h3>
              </div>
              <button
                onClick={() => setSelectedTx(null)}
                className="p-1.5 rounded-lg transition-colors hover:bg-brand-500/10"
                style={{ color: 'var(--text-secondary)' }}
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 space-y-3 text-sm">
              <div className="flex justify-between py-1 border-b" style={{ borderColor: 'var(--border-color)' }}>
                <span style={{ color: 'var(--text-secondary)' }}>ID</span>
                <span className="font-medium" style={{ color: 'var(--text-primary)' }}>{selectedTx.id}</span>
              </div>
              <div className="flex justify-between py-1 border-b" style={{ borderColor: 'var(--border-color)' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Invoice ID</span>
                <code className="font-mono text-xs" style={{ color: 'var(--text-primary)' }}>{selectedTx.invoice_id}</code>
              </div>
              <div className="flex justify-between py-1 border-b" style={{ borderColor: 'var(--border-color)' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Amount</span>
                <span className="font-bold" style={{ color: 'var(--text-primary)' }}>{selectedTx.amount_crypto} {selectedTx.currency}</span>
              </div>
              <div className="flex justify-between py-1 border-b" style={{ borderColor: 'var(--border-color)' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Status</span>
                <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-emerald-500/10 text-emerald-500">
                  {selectedTx.status}
                </span>
              </div>
              <div className="flex justify-between py-1 border-b" style={{ borderColor: 'var(--border-color)' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Block Number</span>
                <span className="font-mono" style={{ color: 'var(--text-primary)' }}>{selectedTx.block_number}</span>
              </div>
              <div className="flex justify-between py-1 border-b" style={{ borderColor: 'var(--border-color)' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Created At</span>
                <span style={{ color: 'var(--text-primary)' }}>{new Date(selectedTx.created_at).toLocaleString()}</span>
              </div>
              <div className="pt-2">
                <span className="block text-xs uppercase mb-1" style={{ color: 'var(--text-secondary)' }}>Transaction Hash</span>
                <div className="p-2.5 rounded-lg border font-mono text-xs break-all" style={{ background: 'var(--bg-primary)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}>
                  {selectedTx.tx_hash}
                </div>
              </div>
            </div>

            <div className="mt-6 flex justify-end">
              <button
                onClick={() => setSelectedTx(null)}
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
