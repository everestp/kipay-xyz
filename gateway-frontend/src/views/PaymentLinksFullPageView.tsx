import { paymentLinksApi } from '@/api/paymentLinks';
import React, { useEffect, useState } from 'react';
import { FileText, ExternalLink, QrCode, Eye, X, Calendar, DollarSign, Layers, ShieldCheck, Cpu } from 'lucide-react';
import { Card, StatusBadge, NetworkBadge } from '@/components/ui/Badges';
import { Modal } from '@/components/ui/Modal';
import { QRCode } from '@/components/ui/QRCode';

interface PaymentLinksFullPageViewProps {
  paymentLinkId: string;
  onBack: () => void;
  navigate?: (to: string) => void;
}

interface InvoiceItem {
  id: string;
  amount_usd: number;
  currency: string;
  network: string;
  amount_crypto: number;
  status: string;
  deposit_address: string;
  paymentlink_id: string;
  created_at: string;
  expires_at?: string;
  qr_code_data?: string;
}

export function PaymentLinksFullPageView({ paymentLinkId, onBack, navigate }: PaymentLinksFullPageViewProps) {
  const [invoices, setInvoices] = useState<InvoiceItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedInvoice, setSelectedInvoice] = useState<InvoiceItem | null>(null);

  useEffect(() => {
    const dynamicRoute = `/payment-link/invoices/${paymentLinkId}`;
    window.history.replaceState(null, '', dynamicRoute);

    const fetchInvoices = async () => {
      try {
        setLoading(true);
        setError(null);

        const response = await paymentLinksApi.getAllInvoiceByPaymentLink(paymentLinkId);

        if (response.success) {
          setInvoices(Array.isArray(response.data) ? response.data : []);
        } else {
          setInvoices([]);
        }
      } catch (err: any) {
        setError(err.response?.data?.message || 'Failed to retrieve invoices for this payment link.');
        setInvoices([]);
      } finally {
        setLoading(false);
      }
    };

    if (paymentLinkId) {
      fetchInvoices();
    }
  }, [paymentLinkId]);

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <button
            onClick={onBack}
            className="mb-2 text-sm font-medium transition-colors hover:opacity-80 flex items-center gap-1"
            style={{ color: 'var(--text-secondary)' }}
          >
            &larr; Back to Payment Links
          </button>
          <h1 className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>Payment Link Invoices</h1>
          <p className="mt-1 text-xs font-mono" style={{ color: 'var(--text-secondary)' }}>
            Route: /payment-link/invoices/{paymentLinkId}
          </p>
        </div>
      </div>

      <Card className="overflow-hidden">
        {loading ? (
          <div className="flex h-64 items-center justify-center">
            <div className="h-8 w-8 animate-spin rounded-full border-2 border-brand-500 border-t-transparent" />
          </div>
        ) : error ? (
          <div className="flex h-64 flex-col items-center justify-center gap-3" style={{ color: 'var(--text-secondary)' }}>
            <p className="text-red-500 text-sm">{error}</p>
          </div>
        ) : invoices.length === 0 ? (
          <div className="flex h-64 flex-col items-center justify-center gap-3" style={{ color: 'var(--text-secondary)' }}>
            <FileText className="h-12 w-12" style={{ color: 'var(--text-faint)' }} />
            <p className="font-medium">No invoices found for this payment link</p>
          </div>
        ) : (
          <div className="overflow-x-auto scrollbar-thin">
            <table className="w-full">
              <thead>
                <tr className="border-b text-left text-xs uppercase tracking-wider" style={{ borderColor: 'var(--border-color)', color: 'var(--text-secondary)' }}>
                  <th className="px-6 py-3 font-medium">Invoice ID</th>
                  <th className="px-6 py-3 font-medium">Amount</th>
                  <th className="px-6 py-3 font-medium">Currency</th>
                  <th className="px-6 py-3 font-medium">Network</th>
                  <th className="px-6 py-3 font-medium">Deposit Address</th>
                  <th className="px-6 py-3 font-medium">Status</th>
                  <th className="px-6 py-3 font-medium">Created</th>
                  <th className="px-6 py-3 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y" style={{ borderColor: 'var(--border-color)' }}>
                {invoices.map((inv) => (
                  <tr key={inv.id} className="group transition-colors hover:bg-brand-500/5">
                    <td className="px-6 py-4">
                      <span className="font-mono text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>
                        {inv.id.slice(0, 8)}...
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <span className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>${inv.amount_usd}.00</span>
                      <span className="ml-1.5 text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>({inv.amount_crypto} {inv.currency})</span>
                    </td>
                    <td className="px-6 py-4">
                      <span className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>{inv.currency}</span>
                    </td>
                    <td className="px-6 py-4">
                      <NetworkBadge network={inv.network as any} />
                    </td>
                    <td className="px-6 py-4">
                      <span className="font-mono text-xs" style={{ color: 'var(--text-secondary)' }}>
                        {inv.deposit_address ? `${inv.deposit_address.slice(0, 6)}...${inv.deposit_address.slice(-4)}` : 'N/A'}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <StatusBadge status={inv.status as any} />
                    </td>
                    <td className="px-6 py-4">
                      <span className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                        {new Date(inv.created_at).toLocaleDateString()} {new Date(inv.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center justify-end gap-1 opacity-90 transition-opacity group-hover:opacity-100">
                        <button
                          onClick={() => setSelectedInvoice(inv)}
                          className="rounded-lg p-2 transition-all hover:scale-110 hover:bg-brand-500/10 shadow-sm"
                          style={{ color: 'var(--brand-500, #10b981)', background: 'var(--bg-tertiary)' }}
                          title="View Details in Popup"
                        >
                          <Eye className="h-4 w-4" />
                        </button>
                        {navigate && (
                          <button
                            onClick={() => navigate(`/pay/${inv.id}`)}
                            className="rounded-lg p-2 transition-all hover:scale-110 hover:bg-brand-500/10 shadow-sm"
                            style={{ color: 'var(--text-muted)', background: 'var(--bg-tertiary)' }}
                            title="View Public Payment Link"
                          >
                            <ExternalLink className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* ULTRA-POLISHED DETAIL POPUP MODAL */}
      <Modal open={!!selectedInvoice} onClose={() => setSelectedInvoice(null)} title="Invoice Deep-Dive Details" maxWidth="max-w-xl">
        {selectedInvoice && (
          <div className="space-y-6 animate-scale-in">
            {/* Top Banner & QR Section */}
            <div
              className="relative flex flex-col items-center gap-4 rounded-2xl p-6 overflow-hidden border shadow-inner"
              style={{ background: 'var(--bg-tertiary)', borderColor: 'var(--border-color)' }}
            >
              <div className="absolute top-3 right-3">
                <StatusBadge status={selectedInvoice.status as any} />
              </div>

              {selectedInvoice.qr_code_data ? (
                <div className="p-3 bg-white rounded-xl shadow-md border border-gray-100">
                  <QRCode data={selectedInvoice.qr_code_data} size={150} />
                </div>
              ) : (
                <div className="flex h-36 w-36 items-center justify-center rounded-xl bg-brand-500/10 text-brand-500">
                  <QrCode className="h-16 w-16 opacity-60" />
                </div>
              )}

              <div className="text-center">
                <h2 className="text-3xl font-extrabold tracking-tight" style={{ color: 'var(--text-primary)' }}>
                  ${selectedInvoice.amount_usd}.00 <span className="text-sm font-normal uppercase" style={{ color: 'var(--text-muted)' }}>USD</span>
                </h2>
                <p className="mt-1 text-sm font-semibold text-brand-500 flex items-center justify-center gap-1.5">
                  <Cpu className="h-4 w-4" /> {selectedInvoice.amount_crypto} {selectedInvoice.currency} on <span className="capitalize">{selectedInvoice.network}</span>
                </p>
              </div>
            </div>

            {/* Structured Grid Metadata Cards */}
            <div className="grid grid-cols-2 gap-3">
              <div className="p-3.5 rounded-xl border transition-all hover:border-brand-500/40" style={{ background: 'var(--card-bg)', borderColor: 'var(--border-color)' }}>
                <span className="text-xs uppercase font-medium tracking-wider flex items-center gap-1.5 mb-1" style={{ color: 'var(--text-muted)' }}>
                  <FileText className="h-3.5 w-3.5" /> Invoice ID
                </span>
                <span className="font-mono text-xs font-bold block truncate" style={{ color: 'var(--text-primary)' }}>
                  {selectedInvoice.id}
                </span>
              </div>

              <div className="p-3.5 rounded-xl border transition-all hover:border-brand-500/40" style={{ background: 'var(--card-bg)', borderColor: 'var(--border-color)' }}>
                <span className="text-xs uppercase font-medium tracking-wider flex items-center gap-1.5 mb-1" style={{ color: 'var(--text-muted)' }}>
                  <Layers className="h-3.5 w-3.5" /> Payment Link ID
                </span>
                <span className="font-mono text-xs font-bold block truncate" style={{ color: 'var(--text-primary)' }}>
                  {selectedInvoice.paymentlink_id || paymentLinkId}
                </span>
              </div>

              <div className="p-3.5 rounded-xl border transition-all hover:border-brand-500/40" style={{ background: 'var(--card-bg)', borderColor: 'var(--border-color)' }}>
                <span className="text-xs uppercase font-medium tracking-wider flex items-center gap-1.5 mb-1" style={{ color: 'var(--text-muted)' }}>
                  <Calendar className="h-3.5 w-3.5" /> Created Date
                </span>
                <span className="text-xs font-bold block" style={{ color: 'var(--text-primary)' }}>
                  {new Date(selectedInvoice.created_at).toLocaleString()}
                </span>
              </div>

              <div className="p-3.5 rounded-xl border transition-all hover:border-brand-500/40" style={{ background: 'var(--card-bg)', borderColor: 'var(--border-color)' }}>
                <span className="text-xs uppercase font-medium tracking-wider flex items-center gap-1.5 mb-1" style={{ color: 'var(--text-muted)' }}>
                  <ShieldCheck className="h-3.5 w-3.5" /> Security Network
                </span>
                <span className="text-xs font-bold capitalize block" style={{ color: 'var(--text-primary)' }}>
                  {selectedInvoice.network} Network
                </span>
              </div>
            </div>

            {/* Deposit Address Box with Quick Copy */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold uppercase tracking-wider px-1" style={{ color: 'var(--text-secondary)' }}>
                Secure Deposit Address
              </label>
              <div
                className="flex items-center justify-between gap-3 p-3.5 rounded-xl border shadow-sm font-mono text-xs"
                style={{ background: 'var(--bg-tertiary)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
              >
                <span className="truncate overflow-x-auto select-all">{selectedInvoice.deposit_address}</span>
                <button
                  onClick={() => {
                    navigator.clipboard.writeText(selectedInvoice.deposit_address);
                  }}
                  className="shrink-0 rounded-lg px-3 py-1.5 text-xs font-semibold bg-brand-500 text-white hover:opacity-90 transition-all shadow-sm"
                >
                  Copy Address
                </button>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex gap-3 pt-2">
              {navigate && (
                <button
                  onClick={() => {
                    setSelectedInvoice(null);
                    navigate(`/pay/${selectedInvoice.id}`);
                  }}
                  className="flex-1 flex items-center justify-center gap-2 py-3 rounded-xl font-bold text-sm bg-brand-500 text-white hover:opacity-90 transition-all shadow-md"
                >
                  <ExternalLink className="h-4 w-4" /> Open Public Payment Page
                </button>
              )}
              <button
                onClick={() => setSelectedInvoice(null)}
                className="px-5 py-3 rounded-xl font-semibold text-sm border transition-all hover:bg-brand-500/5"
                style={{ borderColor: 'var(--border-color)', color: 'var(--text-secondary)', background: 'var(--bg-tertiary)' }}
              >
                Close
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
