import { useState, useEffect } from 'react';
import {
  Plus,
  Wallet,
  Trash2,
  Copy,
  Check,
  Loader2,
} from 'lucide-react';

import {
  walletApi,
  type WalletResponse,
  type CreateWalletRequest,
} from '@/api/wallet';

import {
  NETWORK_CURRENCY_MAP,
  generateWalletAddress,
} from '@/lib/utils';

import {
  Card,
  StatusBadge,
  NetworkBadge,
} from '@/components/ui/Badges';

import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';

import type {
  SupportedCurrency,
  SupportedNetwork,
} from '@/types';

export function WalletsView() {
  const [wallets, setWallets] = useState<WalletResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Track which wallet is currently being toggled
  const [togglingId, setTogglingId] = useState<number | null>(null);

  // Track which wallet is currently being deleted
  const [deletingId, setDeletingId] = useState<number | null>(null);

  useEffect(() => {
    loadWallets();
  }, []);

  async function loadWallets() {
    setLoading(true);
    setError(null);

    try {
      const data = await walletApi.list();

      // Safety check in case API returns unexpected data
      setWallets(Array.isArray(data) ? data : []);
    } catch (err: any) {
      setError(
        err?.response?.data?.message ||
        err?.response?.data?.error ||
        'Failed to load receiving wallets'
      );
    } finally {
      setLoading(false);
    }
  }

  async function toggleActive(wallet: WalletResponse) {
    if (togglingId !== null || deletingId === wallet.id) {
      return;
    }

    const newStatus = !wallet.is_active;

    setTogglingId(wallet.id);
    setError(null);

    try {
      await walletApi.update(wallet.id, {
        is_active: newStatus,
      });

      // Update only this wallet locally.
      setWallets((currentWallets) =>
        currentWallets.map((item) =>
          item.id === wallet.id
            ? {
              ...item,
              is_active: newStatus,
            }
            : item
        )
      );
    } catch (err: any) {
      alert(
        err?.response?.data?.message ||
        err?.response?.data?.error ||
        'Failed to update wallet status'
      );
    } finally {
      setTogglingId(null);
    }
  }

  async function deleteWallet(wallet: WalletResponse) {
    if (
      deletingId !== null ||
      togglingId === wallet.id
    ) {
      return;
    }

    const confirmed = window.confirm(
      `Are you sure you want to delete this ${wallet.currency} wallet?`
    );

    if (!confirmed) {
      return;
    }

    setDeletingId(wallet.id);
    setError(null);

    try {
      await walletApi.delete(wallet.id);

      // Remove only this wallet from UI.
      setWallets((currentWallets) =>
        currentWallets.filter(
          (item) => item.id !== wallet.id
        )
      );
    } catch (err: any) {
      alert(
        err?.response?.data?.message ||
        err?.response?.data?.error ||
        'Failed to delete wallet'
      );
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1
            className="text-2xl font-bold"
            style={{
              color: 'var(--text-primary)',
            }}
          >
            Receiving Wallets
          </h1>

          <p
            className="mt-1 text-sm"
            style={{
              color: 'var(--text-secondary)',
            }}
          >
            Manage your crypto deposit addresses per
            currency and network
          </p>
        </div>

        <Button
          onClick={() => setShowAdd(true)}
          disabled={loading}
        >
          <Plus className="h-4 w-4" />
          Add Wallet
        </Button>
      </div>

      {/* Error */}
      {error && (
        <div className="flex items-center justify-between rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-500">
          <span>{error}</span>

          <button
            type="button"
            onClick={loadWallets}
            className="font-medium underline hover:no-underline"
          >
            Retry
          </button>
        </div>
      )}

      {/* Initial Loading */}
      {loading ? (
        <div className="flex h-64 items-center justify-center">
          <div className="flex flex-col items-center gap-3">
            <Loader2 className="h-8 w-8 animate-spin text-brand-500" />

            <p
              className="text-sm"
              style={{
                color: 'var(--text-secondary)',
              }}
            >
              Loading wallets...
            </p>
          </div>
        </div>
      ) : wallets.length === 0 ? (
        /* Empty State */
        <div
          className="flex h-48 flex-col items-center justify-center rounded-2xl border border-dashed text-center"
          style={{
            borderColor: 'var(--border-color)',
            background: 'var(--bg-tertiary)',
          }}
        >
          <Wallet className="mb-2 h-10 w-10 text-brand-500/50" />

          <p
            className="text-sm font-medium"
            style={{
              color: 'var(--text-primary)',
            }}
          >
            No receiving wallets found
          </p>

          <p
            className="mt-1 text-xs"
            style={{
              color: 'var(--text-secondary)',
            }}
          >
            Add your crypto wallet addresses to start
            receiving payments.
          </p>

          <Button
            className="mt-4"
            size="sm"
            onClick={() => setShowAdd(true)}
          >
            <Plus className="h-4 w-4" />
            Add Wallet
          </Button>
        </div>
      ) : (
        /* Wallet List */
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {wallets.map((wallet) => {
            const isToggling =
              togglingId === wallet.id;

            const isDeleting =
              deletingId === wallet.id;

            const isBusy =
              isToggling || isDeleting;

            return (
              <Card
                key={wallet.id}
                className={`group p-5 transition-all duration-200 ${isBusy
                    ? 'opacity-70'
                    : 'hover:border-brand-500/40'
                  }`}
              >
                {/* Wallet Header */}
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div
                      className="flex h-11 w-11 items-center justify-center rounded-xl"
                      style={{
                        background:
                          'var(--bg-tertiary)',
                      }}
                    >
                      <Wallet className="h-5 w-5 text-brand-500" />
                    </div>

                    <div>
                      <div className="flex items-center gap-2">
                        <span
                          className="text-base font-bold"
                          style={{
                            color:
                              'var(--text-primary)',
                          }}
                        >
                          {wallet.currency}
                        </span>

                        <NetworkBadge
                          network={
                            wallet.network as any
                          }
                        />
                      </div>

                      <p
                        className="mt-0.5 text-xs"
                        style={{
                          color:
                            'var(--text-secondary)',
                        }}
                      >
                        {wallet.network} network
                      </p>
                    </div>
                  </div>

                  <StatusBadge
                    status={
                      wallet.is_active
                        ? 'ACTIVE'
                        : 'INACTIVE'
                    }
                    variant="active"
                  />
                </div>

                {/* Wallet Address */}
                <div
                  className="mt-4 rounded-lg border p-3"
                  style={{
                    borderColor:
                      'var(--border-color)',
                    background:
                      'var(--bg-tertiary)',
                  }}
                >
                  <p
                    className="mb-1 text-xs"
                    style={{
                      color:
                        'var(--text-secondary)',
                    }}
                  >
                    Wallet Address
                  </p>

                  <div className="flex items-center gap-2">
                    <code
                      className="flex-1 overflow-x-auto whitespace-nowrap font-mono text-xs scrollbar-thin"
                      style={{
                        color:
                          'var(--text-primary)',
                      }}
                    >
                      {wallet.wallet_address}
                    </code>

                    <CopyButton
                      text={wallet.wallet_address}
                    />
                  </div>
                </div>

                {/* Created Date */}
                <div className="mt-3">
                  <p
                    className="text-xs"
                    style={{
                      color:
                        'var(--text-muted)',
                    }}
                  >
                    Added{' '}
                    {wallet.created_at
                      ? new Date(
                        wallet.created_at
                      ).toLocaleDateString()
                      : '-'}
                  </p>
                </div>

                {/* Actions */}
                <div className="mt-4 flex items-center gap-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={isBusy}
                    onClick={() =>
                      toggleActive(wallet)
                    }
                    className="flex-1"
                  >
                    {isToggling ? (
                      <>
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />

                        {wallet.is_active
                          ? 'Deactivating...'
                          : 'Activating...'}
                      </>
                    ) : wallet.is_active ? (
                      'Deactivate'
                    ) : (
                      'Activate'
                    )}
                  </Button>

                  <Button
                    variant="danger"
                    size="sm"
                    disabled={isBusy}
                    onClick={() =>
                      deleteWallet(wallet)
                    }
                    title="Delete wallet"
                  >
                    {isDeleting ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Trash2 className="h-3.5 w-3.5" />
                    )}
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Add Wallet Modal */}
      <AddWalletModal
        open={showAdd}
        onClose={() => setShowAdd(false)}
        onAdded={loadWallets}
      />
    </div>
  );
}

interface AddWalletModalProps {
  open: boolean;
  onClose: () => void;
  onAdded: () => Promise<void>;
}

function AddWalletModal({
  open,
  onClose,
  onAdded,
}: AddWalletModalProps) {
  const [network, setNetwork] =
    useState<SupportedNetwork>('solana');

  const [currency, setCurrency] =
    useState<SupportedCurrency>('USDT');

  const [address, setAddress] = useState('');

  const [saving, setSaving] = useState(false);

  const [errorMessage, setErrorMessage] =
    useState<string | null>(null);

  const availableCurrencies =
    NETWORK_CURRENCY_MAP[network] || ['USDT'];

  function handleNetworkChange(
    selectedNetwork: SupportedNetwork
  ) {
    setNetwork(selectedNetwork);

    const currencies =
      NETWORK_CURRENCY_MAP[selectedNetwork] || [
        'USDT',
      ];

    if (!currencies.includes(currency)) {
      setCurrency(
        currencies[0] as SupportedCurrency
      );
    }
  }

  function handleGenerate() {
    setAddress(
      generateWalletAddress(network)
    );
  }

  async function handleSave() {
    const trimmedAddress = address.trim();

    if (!trimmedAddress) {
      setErrorMessage(
        'Wallet address is required'
      );
      return;
    }

    setSaving(true);
    setErrorMessage(null);

    try {
      const payload: CreateWalletRequest = {
        currency,
        network,
        wallet_address: trimmedAddress,
      };

      await walletApi.create(payload);

      setAddress('');

      await onAdded();

      onClose();
    } catch (err: any) {
      setErrorMessage(
        err?.response?.data?.message ||
        err?.response?.data?.error ||
        'Failed to create wallet'
      );
    } finally {
      setSaving(false);
    }
  }

  function handleClose() {
    if (saving) return;

    setErrorMessage(null);
    setAddress('');
    onClose();
  }

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title="Add Receiving Wallet"
      maxWidth="max-w-md"
    >
      <div className="space-y-5">
        {/* Error */}
        {errorMessage && (
          <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-500">
            {errorMessage}
          </div>
        )}

        {/* Network */}
        <div>
          <label
            className="mb-1.5 block text-sm font-medium"
            style={{
              color: 'var(--text-secondary)',
            }}
          >
            Network
          </label>

          <div className="grid grid-cols-3 gap-2">
            {(
              [
                'polygon',
                'solana',
                'ethereum',
              ] as SupportedNetwork[]
            ).map((n) => (
              <button
                key={n}
                type="button"
                disabled={saving}
                onClick={() =>
                  handleNetworkChange(n)
                }
                className={`rounded-lg border py-2.5 text-sm font-medium capitalize transition-all ${network === n
                    ? 'border-brand-500 bg-brand-500/10 text-brand-500'
                    : ''
                  }`}
                style={
                  network !== n
                    ? {
                      borderColor:
                        'var(--border-color)',
                      color:
                        'var(--text-secondary)',
                      background:
                        'var(--bg-tertiary)',
                    }
                    : {}
                }
              >
                {n}
              </button>
            ))}
          </div>
        </div>

        {/* Currency */}
        <div>
          <label
            className="mb-1.5 block text-sm font-medium"
            style={{
              color: 'var(--text-secondary)',
            }}
          >
            Currency
          </label>

          <div className="grid grid-cols-3 gap-2">
            {availableCurrencies.map((c) => (
              <button
                key={c}
                type="button"
                disabled={saving}
                onClick={() =>
                  setCurrency(
                    c as SupportedCurrency
                  )
                }
                className={`rounded-lg border py-2.5 text-sm font-medium transition-all ${currency === c
                    ? 'border-brand-500 bg-brand-500/10 text-brand-500'
                    : ''
                  }`}
                style={
                  currency !== c
                    ? {
                      borderColor:
                        'var(--border-color)',
                      color:
                        'var(--text-secondary)',
                      background:
                        'var(--bg-tertiary)',
                    }
                    : {}
                }
              >
                {c}
              </button>
            ))}
          </div>
        </div>

        {/* Wallet Address */}
        <div>
          <label
            className="mb-1.5 block text-sm font-medium"
            style={{
              color: 'var(--text-secondary)',
            }}
          >
            Wallet Address
          </label>

          <div className="flex gap-2">
            <input
              type="text"
              placeholder={
                network === 'solana'
                  ? 'Enter Solana wallet address...'
                  : '0x...'
              }
              value={address}
              onChange={(e) =>
                setAddress(e.target.value)
              }
              disabled={saving}
              className="flex-1 rounded-lg border px-3 py-2.5 text-sm outline-none transition-colors focus:border-brand-500 disabled:opacity-50"
              style={{
                borderColor:
                  'var(--border-color)',
                background:
                  'var(--bg-tertiary)',
                color:
                  'var(--text-primary)',
              }}
            />

            <Button
              variant="secondary"
              onClick={handleGenerate}
              type="button"
              disabled={saving}
            >
              Generate
            </Button>
          </div>

          <p
            className="mt-1.5 text-xs"
            style={{
              color: 'var(--text-muted)',
            }}
          >
            Click Generate to create a demo
            address
          </p>
        </div>

        {/* Actions */}
        <div className="flex gap-3">
          <Button
            variant="secondary"
            onClick={handleClose}
            disabled={saving}
            className="flex-1"
          >
            Cancel
          </Button>

          <Button
            onClick={handleSave}
            disabled={!address.trim() || saving}
            className="flex-1"
          >
            {saving ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Saving...
              </>
            ) : (
              'Add Wallet'
            )}
          </Button>
        </div>
      </div>
    </Modal>
  );
}

function CopyButton({
  text,
}: {
  text: string;
}) {
  const [copied, setCopied] =
    useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(text);

      setCopied(true);

      setTimeout(() => {
        setCopied(false);
      }, 2000);
    } catch {
      setCopied(false);
    }
  }

  return (
    <button
      type="button"
      onClick={handleCopy}
      className="shrink-0 rounded-md p-1.5 transition-colors hover:bg-brand-500/10"
      style={{
        color: 'var(--text-muted)',
      }}
      title={
        copied
          ? 'Copied'
          : 'Copy wallet address'
      }
    >
      {copied ? (
        <Check className="h-3.5 w-3.5 text-emerald-500" />
      ) : (
        <Copy className="h-3.5 w-3.5" />
      )}
    </button>
  );
}
