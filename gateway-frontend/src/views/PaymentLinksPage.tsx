import { paymentLinksApi } from '@/api/paymentLinks';
import React, { useEffect, useState } from 'react';
import {
  FileText, ExternalLink, ArrowRight, Edit3, X, Check, Globe,
  DollarSign, Sparkles, Image as ImageIcon, Link as LinkIcon, ShieldCheck,
  Link2
} from 'lucide-react';
import { Card, StatusBadge, NetworkBadge } from '@/components/ui/Badges';
import { Modal } from '@/components/ui/Modal';

interface PaymentLink {
  id: string;
  merchant_id: string;
  title: string;
  description: string;
  image_url: string;
  pricing_type: string;
  amount_usd: number;
  min_amount_usd: number;
  supported_currencies: string[];
  supported_networks: string[];
  success_message: string;
  redirect_url: string;
  continue_button_text: string;
  total_revenue_usd?: number;
  color: string;
  is_active: boolean;
  created_at: string;
}

interface PaymentLinksPageProps {
  onSelectLink: (linkId: string) => void;
}

export const PaymentLinksPage: React.FC<PaymentLinksPageProps> = ({ onSelectLink }) => {
  const [paymentLinks, setPaymentLinks] = useState<PaymentLink[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Edit Modal State
  const [editingLink, setEditingLink] = useState<PaymentLink | null>(null);
  const [saving, setSaving] = useState<boolean>(false);
  const [editForm, setEditForm] = useState<Partial<PaymentLink>>({});

  useEffect(() => {
    fetchPaymentLinks();
  }, []);

  const fetchPaymentLinks = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await paymentLinksApi.getAllPaymentLink();
      if (response.success && Array.isArray(response.data)) {
        setPaymentLinks(response.data);
      } else {
        setPaymentLinks([]);
      }
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to load payment links');
    } finally {
      setLoading(false);
    }
  };

  const handleOpenEdit = (e: React.MouseEvent, link: PaymentLink) => {
    e.stopPropagation(); // Prevent card selection click
    setEditingLink(link);
    setEditForm({ ...link });
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingLink) return;

    try {
      setSaving(true);
      const res = await paymentLinksApi.updatePaymentLink(editingLink.id, editForm);
      if (res.success) {
        setEditingLink(null);
        await fetchPaymentLinks(); // Refresh the list
      }
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to update payment link');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center animate-fade-in">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-brand-500 border-t-transparent" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex h-64 flex-col items-center justify-center gap-3 animate-fade-in">
        <p className="text-red-500 text-sm font-medium">{error}</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in max-w-7xl mx-auto p-6">
      {/* Header Section */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>
            Payment Links
          </h1>
          <p className="mt-1 text-sm" style={{ color: 'var(--text-secondary)' }}>
            Manage your crypto collection widgets, revenue insights, and payment pages.
          </p>
        </div>
        <span className="rounded-full px-3 py-1 text-xs font-semibold" style={{ background: 'var(--bg-tertiary)', color: 'var(--text-secondary)' }}>
          {paymentLinks.length} {paymentLinks.length === 1 ? 'Link' : 'Links'} Active
        </span>
      </div>

      {paymentLinks.length === 0 ? (
        <Card className="flex h-64 flex-col items-center justify-center gap-3" style={{ color: 'var(--text-secondary)' }}>
          <FileText className="h-12 w-12" style={{ color: 'var(--text-faint)' }} />
          <p className="font-medium">No payment links found</p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {paymentLinks.map((link) => {
            const accentColor = link.color || 'var(--brand-500, #10b981)';

            function handleRedirect(id: string): void {
              window.open(`/link/pay/${id}`, "_blank");
            }

            return (
              <div
                key={link.id}
                onClick={() => onSelectLink(link.id)}
                className="group relative flex flex-col overflow-hidden rounded-2xl border transition-all duration-300 hover:-translate-y-1 hover:shadow-xl cursor-pointer animate-slide-up"
                style={{
                  background: 'var(--card-bg)',
                  borderColor: 'var(--border-color)',
                }}
              >
                {/* Accent Top Bar driven by backend color */}
                <div
                  className="absolute top-0 left-0 right-0 h-1.5 transition-all duration-300 group-hover:h-2"
                  style={{ backgroundColor: accentColor }}
                />

                {/* Banner Header with Status and Edit Quick Button */}
                <div className="relative h-44 w-full overflow-hidden" style={{ background: 'var(--bg-tertiary)' }}>
                  {link.image_url ? (
                    <img
                      src={link.image_url}
                      alt={link.title}
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center font-semibold text-xs" style={{ color: 'var(--text-muted)' }}>
                      No Image Provided
                    </div>
                  )}

                  <div className="absolute top-3 right-3 flex items-center gap-2">
                    <button
                      onClick={(e) => handleOpenEdit(e, link)}
                      className="p-2 rounded-full bg-black/40 backdrop-blur-md text-white hover:bg-black/60 transition-all shadow-sm"
                      title="Edit Payment Link"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                    </button>
                     <button
                     onClick={() => handleRedirect(link.id)}
                      className="p-2 rounded-full bg-black/40 backdrop-blur-md text-white hover:bg-black/60 transition-all shadow-sm"
                      title="Open Client View"
                    >
                      <Link2 className="h-3.5 w-3.5" />
                    </button>
                    <span
                      className={`px-2.5 py-1 text-xs font-semibold rounded-full shadow-sm backdrop-blur-md ${
                        link.is_active ? 'bg-emerald-500/90 text-white' : 'bg-rose-500/90 text-white'
                      }`}
                    >
                      {link.is_active ? 'Active' : 'Inactive'}
                    </span>
                  </div>
                </div>

                {/* Card Body Elements */}
                <div className="flex flex-1 flex-col justify-between p-5 space-y-4">
                  <div>
                    <h3
                      className="mb-1 text-lg font-bold transition-colors line-clamp-1"
                      style={{ color: 'var(--text-primary)' }}
                    >
                      {link.title}
                    </h3>
                    <p className="mb-3 text-sm line-clamp-2" style={{ color: 'var(--text-secondary)' }}>
                      {link.description}
                    </p>

                    {/* Revenue & Pricing Grid */}
                    <div className="grid grid-cols-2 gap-2 mb-3">
                      <div className="p-2.5 rounded-xl border" style={{ background: 'var(--bg-tertiary)', borderColor: 'var(--border-color)' }}>
                        <span className="block text-[10px] font-medium uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                          Total Revenue
                        </span>
                        <span className="text-sm font-extrabold text-emerald-500">
                          ${link.total_revenue_usd ?? 0}.00
                        </span>
                      </div>

                      <div className="p-2.5 rounded-xl border text-right" style={{ background: 'var(--bg-tertiary)', borderColor: 'var(--border-color)' }}>
                        <span className="block text-[10px] font-medium uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                          {link.pricing_type} Pricing
                        </span>
                        <span className="text-sm font-bold" style={{ color: accentColor }}>
                          {link.pricing_type === 'FIXED' ? `$${link.amount_usd}` : `Min $${link.min_amount_usd}`}
                        </span>
                      </div>
                    </div>

                    {/* Supported Currencies & Networks */}
                    <div className="flex flex-wrap gap-1.5 mb-3">
                      {link.supported_currencies?.map((curr) => (
                        <span
                          key={curr}
                          className="rounded-md px-2 py-0.5 text-xs font-semibold border"
                          style={{ borderColor: 'var(--border-color)', background: 'var(--bg-secondary)', color: 'var(--text-primary)' }}
                        >
                          {curr}
                        </span>
                      ))}
                      {link.supported_networks?.map((net) => (
                        <span
                          key={net}
                          className="rounded-md px-2 py-0.5 text-xs font-semibold capitalize border"
                          style={{ borderColor: 'var(--border-color)', background: 'var(--bg-secondary)', color: 'var(--text-secondary)' }}
                        >
                          {net}
                        </span>
                      ))}
                    </div>

                    {/* Success Message & Redirect Metadata */}
                    <div className="space-y-1 text-xs pt-2 border-t" style={{ borderColor: 'var(--border-color)', color: 'var(--text-secondary)' }}>
                      <div className="flex items-center gap-1.5 truncate">
                        <span className="font-semibold text-emerald-500">Success Msg:</span> {link.success_message}
                      </div>
                      <div className="flex items-center gap-1.5 truncate">
                        <span className="font-semibold" style={{ color: 'var(--text-muted)' }}>Redirect:</span>
                        <a href={link.redirect_url} target="_blank" rel="noreferrer" onClick={(e) => e.stopPropagation()} className="underline truncate hover:opacity-80">
                          {link.redirect_url}
                        </a>
                      </div>
                    </div>
                  </div>

                  {/* Footer metadata */}
                  <div className="flex items-center justify-between pt-3 border-t text-xs" style={{ borderColor: 'var(--border-color)', color: 'var(--text-muted)' }}>
                    <span>Created {new Date(link.created_at).toLocaleDateString()}</span>
                    <span className="font-medium flex items-center gap-1 group-hover:translate-x-1 transition-transform" style={{ color: accentColor }}>
                      View Invoices <ArrowRight className="h-3.5 w-3.5" />
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* FULLY EDITABLE POPUP FORM MODAL */}
      <Modal open={!!editingLink} onClose={() => setEditingLink(null)} title="Edit Payment Link Details" maxWidth="max-w-2xl">
        {editingLink && (
          <form onSubmit={handleSaveEdit} className="space-y-4 animate-scale-in">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold uppercase mb-1.5" style={{ color: 'var(--text-secondary)' }}>Link Title</label>
                <input
                  type="text"
                  value={editForm.title || ''}
                  onChange={(e) => setEditForm({ ...editForm, title: e.target.value })}
                  className="w-full rounded-xl border p-3 text-sm outline-none focus:border-brand-500"
                  style={{ borderColor: 'var(--border-color)', background: 'var(--bg-tertiary)', color: 'var(--text-primary)' }}
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase mb-1.5" style={{ color: 'var(--text-secondary)' }}>Accent Color Theme</label>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={editForm.color || '#10b981'}
                    onChange={(e) => setEditForm({ ...editForm, color: e.target.value })}
                    className="h-11 w-14 rounded-xl border cursor-pointer bg-transparent p-1"
                    style={{ borderColor: 'var(--border-color)' }}
                  />
                  <input
                    type="text"
                    value={editForm.color || ''}
                    onChange={(e) => setEditForm({ ...editForm, color: e.target.value })}
                    placeholder="#fd1111"
                    className="w-full rounded-xl border p-3 text-sm font-mono outline-none focus:border-brand-500"
                    style={{ borderColor: 'var(--border-color)', background: 'var(--bg-tertiary)', color: 'var(--text-primary)' }}
                  />
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase mb-1.5" style={{ color: 'var(--text-secondary)' }}>Description</label>
              <textarea
                rows={2}
                value={editForm.description || ''}
                onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
                className="w-full rounded-xl border p-3 text-sm outline-none focus:border-brand-500"
                style={{ borderColor: 'var(--border-color)', background: 'var(--bg-tertiary)', color: 'var(--text-primary)' }}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold uppercase mb-1.5" style={{ color: 'var(--text-secondary)' }}>Image URL</label>
                <input
                  type="text"
                  value={editForm.image_url || ''}
                  onChange={(e) => setEditForm({ ...editForm, image_url: e.target.value })}
                  className="w-full rounded-xl border p-3 text-sm outline-none focus:border-brand-500"
                  style={{ borderColor: 'var(--border-color)', background: 'var(--bg-tertiary)', color: 'var(--text-primary)' }}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase mb-1.5" style={{ color: 'var(--text-secondary)' }}>Pricing Type</label>
                <select
                  value={editForm.pricing_type || 'CUSTOM'}
                  onChange={(e) => setEditForm({ ...editForm, pricing_type: e.target.value })}
                  className="w-full rounded-xl border p-3 text-sm outline-none focus:border-brand-500"
                  style={{ borderColor: 'var(--border-color)', background: 'var(--bg-tertiary)', color: 'var(--text-primary)' }}
                >
                  <option value="CUSTOM">CUSTOM</option>
                  <option value="FIXED">FIXED</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              {editForm.pricing_type === 'FIXED' ? (
                <div>
                  <label className="block text-xs font-semibold uppercase mb-1.5" style={{ color: 'var(--text-secondary)' }}>Amount USD ($)</label>
                  <input
                    type="number"
                    value={editForm.amount_usd || 0}
                    onChange={(e) => setEditForm({ ...editForm, amount_usd: parseFloat(e.target.value) || 0 })}
                    className="w-full rounded-xl border p-3 text-sm outline-none focus:border-brand-500"
                    style={{ borderColor: 'var(--border-color)', background: 'var(--bg-tertiary)', color: 'var(--text-primary)' }}
                  />
                </div>
              ) : (
                <div>
                  <label className="block text-xs font-semibold uppercase mb-1.5" style={{ color: 'var(--text-secondary)' }}>Min Amount USD ($)</label>
                  <input
                    type="number"
                    value={editForm.min_amount_usd || 0}
                    onChange={(e) => setEditForm({ ...editForm, min_amount_usd: parseFloat(e.target.value) || 0 })}
                    className="w-full rounded-xl border p-3 text-sm outline-none focus:border-brand-500"
                    style={{ borderColor: 'var(--border-color)', background: 'var(--bg-tertiary)', color: 'var(--text-primary)' }}
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold uppercase mb-1.5" style={{ color: 'var(--text-secondary)' }}>Continue Button Text</label>
                <input
                  type="text"
                  value={editForm.continue_button_text || ''}
                  onChange={(e) => setEditForm({ ...editForm, continue_button_text: e.target.value })}
                  className="w-full rounded-xl border p-3 text-sm outline-none focus:border-brand-500"
                  style={{ borderColor: 'var(--border-color)', background: 'var(--bg-tertiary)', color: 'var(--text-primary)' }}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold uppercase mb-1.5" style={{ color: 'var(--text-secondary)' }}>Success Message</label>
                <input
                  type="text"
                  value={editForm.success_message || ''}
                  onChange={(e) => setEditForm({ ...editForm, success_message: e.target.value })}
                  className="w-full rounded-xl border p-3 text-sm outline-none focus:border-brand-500"
                  style={{ borderColor: 'var(--border-color)', background: 'var(--bg-tertiary)', color: 'var(--text-primary)' }}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase mb-1.5" style={{ color: 'var(--text-secondary)' }}>Redirect URL</label>
                <input
                  type="text"
                  value={editForm.redirect_url || ''}
                  onChange={(e) => setEditForm({ ...editForm, redirect_url: e.target.value })}
                  className="w-full rounded-xl border p-3 text-sm outline-none focus:border-brand-500"
                  style={{ borderColor: 'var(--border-color)', background: 'var(--bg-tertiary)', color: 'var(--text-primary)' }}
                />
              </div>
            </div>

            <div className="flex items-center gap-3 pt-2">
              <label className="flex items-center gap-2 cursor-pointer select-none text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                <input
                  type="checkbox"
                  checked={editForm.is_active ?? true}
                  onChange={(e) => setEditForm({ ...editForm, is_active: e.target.checked })}
                  className="h-4 w-4 rounded accent-emerald-500"
                />
                Active Payment Link
              </label>
            </div>

            <div className="flex gap-3 pt-4 border-t" style={{ borderColor: 'var(--border-color)' }}>
              <button
                type="button"
                onClick={() => setEditingLink(null)}
                className="flex-1 py-3 rounded-xl font-semibold text-sm border transition-all hover:bg-brand-500/5"
                style={{ borderColor: 'var(--border-color)', color: 'var(--text-secondary)', background: 'var(--bg-tertiary)' }}
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="flex-1 py-3 rounded-xl font-bold text-sm bg-brand-500 text-white hover:opacity-90 transition-all shadow-md disabled:opacity-50"
              >
                {saving ? 'Saving Updates...' : 'Save Changes'}
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
};
