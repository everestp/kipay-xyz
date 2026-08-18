import { useState, useRef, useEffect } from 'react';
import {
  Copy,
  Check,
  ExternalLink,
  Sparkles,
  DollarSign,
  Tag,
  AlignLeft,
  Globe,
  Palette,
  ShieldCheck,
  Image as ImageIcon,
  Coins,
  Smartphone,
  Monitor,
  CheckCircle2,
  ArrowRight,
  Loader2,
  Upload,
  RefreshCcw,
  QrCode,
  Lock,
  Wallet,
  Plus,
  AlertCircle,
  RefreshCw,
  Zap,
} from 'lucide-react';

import type { NavigateFunction } from '@/lib/router';
import { paymentLinksApi } from '@/api/paymentLinks';
import { walletApi, type WalletResponse } from '@/api/wallet';
import { useToast } from '@/lib/toast';
import { useNavigate } from 'react-router-dom';

interface PaymentLinkCreationViewProps {
  navigate: NavigateFunction;
}

/**
 * Change this if your wallet creation route is different.
 */


const AVAILABLE_CURRENCIES = [
  { id: 'USDC', label: 'USDC (USD Coin)' },
  { id: 'USDT', label: 'USDT (Tether)' },
  { id: 'SOL', label: 'SOL (Solana)' },
  { id: 'ETH', label: 'ETH (Ethereum)' },
  { id: 'BTC', label: 'BTC (Bitcoin)' },
  { id: 'MATIC', label: 'MATIC (Polygon)' },
];

const AVAILABLE_NETWORKS = [
  'solana',
  'polygon',
  'ethereum',
  'arbitrum',
];

export function PaymentLinkCreationView() {
  const { showToast } = useToast();
const navigate = useNavigate()
  // ============================================================
  // WALLET STATE
  // ============================================================

  const [wallets, setWallets] = useState<WalletResponse[]>([]);
  const [walletLoading, setWalletLoading] = useState(true);
  const [walletError, setWalletError] = useState<string | null>(null);

  // ============================================================
  // FORM STATE
  // ============================================================

  const [title, setTitle] = useState('Support Our Project');
  const [amount, setAmount] = useState('110.00');
  const [minAmount, setMinAmount] = useState('5');

  const [primaryCurrency, setPrimaryCurrency] = useState('USDC');

  const [supportedCurrencies, setSupportedCurrencies] = useState<
    string[]
  >(['USDT', 'USDC', 'SOL']);

  const [supportedNetworks, setSupportedNetworks] = useState<string[]>([
    'solana',
    'polygon',
  ]);

  const [imageUrl, setImageUrl] = useState(
    'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?q=80&w=800&auto=format&fit=crop'
  );

  const [description, setDescription] = useState(
    'Choose how much you want to contribute to our open-source gateway infrastructure.'
  );

  const [allowCustomAmount, setAllowCustomAmount] = useState(false);

  const [redirectUrl, setRedirectUrl] = useState(
    'https://deping.xyz'
  );

  const [successMessage, setSuccessMessage] = useState(
    'Thanks for your contribution! Redirecting you back securely...'
  );

  const [continueButtonText, setContinueButtonText] =
    useState('Pay Now');

  const [brandColor, setBrandColor] = useState('#fd1111');

  // ============================================================
  // PREVIEW STATE
  // ============================================================

  const [previewStep, setPreviewStep] = useState<
    'checkout' | 'processing' | 'success'
  >('checkout');

  const [selectedCurrency, setSelectedCurrency] =
    useState('USDC');

  const [selectedNetwork, setSelectedNetwork] =
    useState('solana');

  const [customInputAmount, setCustomInputAmount] =
    useState('10');

  // ============================================================
  // UI STATE
  // ============================================================

  const [copied, setCopied] = useState(false);

  const [previewMode, setPreviewMode] = useState<
    'mobile' | 'desktop'
  >('mobile');

  const [generatedId] = useState(() =>
    Math.random().toString(36).substring(2, 9)
  );

  const [isUploading, setIsUploading] = useState(false);

  const [isSubmitting, setIsSubmitting] =
    useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // ============================================================
  // DERIVED WALLET DATA
  // ============================================================

  const hasWallets = wallets.length > 0;

  /**
   * Get currencies from the wallets owned by the user.
   *
   * Example wallet:
   * {
   *   id: "...",
   *   currency: "USDC",
   *   ...
   * }
   */
  const walletCurrencies = Array.from(
    new Set(
      wallets
        .map((wallet) => wallet.currency)
        .filter(Boolean)
        .map((currency) => currency.toUpperCase())
    )
  );

  /**
   * Only currencies supported by the user's wallets.
   */
  const availableWalletCurrencies =
    walletCurrencies.length > 0
      ? AVAILABLE_CURRENCIES.filter((currency) =>
        walletCurrencies.includes(currency.id)
      )
      : [];

  /**
   * If your backend returns a wallet network field,
   * this automatically detects networks.
   *
   * Otherwise we fall back to AVAILABLE_NETWORKS.
   */
  const walletNetworks = Array.from(
    new Set(
      wallets
        .map((wallet: any) => wallet.network)
        .filter(Boolean)
        .map((network: string) => network.toLowerCase())
    )
  );

  const availableWalletNetworks =
    walletNetworks.length > 0
      ? walletNetworks
      : AVAILABLE_NETWORKS;

  const previewUrl = `https://kipay.xyz/pay/lnk_${generatedId}`;

  const activeCheckoutAmount = allowCustomAmount
    ? Number(customInputAmount) || 0
    : Number(amount) || 0;

  // ============================================================
  // LOAD WALLETS
  // ============================================================

  useEffect(() => {
    loadWallets();
  }, []);

  /**
   * Load wallets from backend.
   */
  async function loadWallets() {
    setWalletLoading(true);
    setWalletError(null);

    try {
      const data = await walletApi.list();

      const walletList = Array.isArray(data)
        ? data
        : [];

      setWallets(walletList);

      // --------------------------------------------------------
      // Automatically synchronize supported currencies
      // with user's actual wallets.
      // --------------------------------------------------------

      const currencies = Array.from(
        new Set(
          walletList
            .map((wallet) => wallet.currency)
            .filter(Boolean)
            .map((currency) =>
              currency.toUpperCase()
            )
        )
      );

      if (currencies.length > 0) {
        setSupportedCurrencies((previous) => {
          const validPrevious = previous.filter((currency) =>
            currencies.includes(currency)
          );

          /**
           * If nothing previously selected is available,
           * select the first wallet currency.
           */
          if (validPrevious.length === 0) {
            return [currencies[0]];
          }

          return validPrevious;
        });

        /**
         * Keep primary currency valid.
         */
        setPrimaryCurrency((previous) => {
          if (currencies.includes(previous)) {
            return previous;
          }

          return currencies[0];
        });

        /**
         * Keep preview currency valid.
         */
        setSelectedCurrency((previous) => {
          if (currencies.includes(previous)) {
            return previous;
          }

          return currencies[0];
        });
      } else {
        setSupportedCurrencies([]);
      }

      // --------------------------------------------------------
      // Synchronize networks if backend provides them.
      // --------------------------------------------------------

      const networks = Array.from(
        new Set(
          walletList
            .map((wallet: any) => wallet.network)
            .filter(Boolean)
            .map((network: string) =>
              network.toLowerCase()
            )
        )
      );

      if (networks.length > 0) {
        setSupportedNetworks((previous) => {
          const validPrevious = previous.filter((network) =>
            networks.includes(network)
          );

          if (validPrevious.length === 0) {
            return [networks[0]];
          }

          return validPrevious;
        });

        setSelectedNetwork((previous) => {
          if (networks.includes(previous)) {
            return previous;
          }

          return networks[0];
        });
      }
    } catch (err: any) {
      setWalletError(
        err?.response?.data?.message ||
        err?.response?.data?.error ||
        'Failed to load receiving wallets'
      );

      setWallets([]);
    } finally {
      setWalletLoading(false);
    }
  }

  // ============================================================
  // CURRENCY TOGGLE
  // ============================================================

  const toggleCurrency = (currency: string) => {
    if (!hasWallets) return;

    setSupportedCurrencies((previous) => {
      if (previous.includes(currency)) {
        /**
         * Don't allow the user to remove the final currency.
         */
        if (previous.length === 1) {
          return previous;
        }

        const next = previous.filter(
          (item) => item !== currency
        );

        /**
         * If the primary currency was removed,
         * use the first remaining one.
         */
        if (
          primaryCurrency === currency &&
          next.length > 0
        ) {
          setPrimaryCurrency(next[0]);
        }

        /**
         * Same for preview.
         */
        if (
          selectedCurrency === currency &&
          next.length > 0
        ) {
          setSelectedCurrency(next[0]);
        }

        return next;
      }

      return [...previous, currency];
    });
  };

  // ============================================================
  // NETWORK TOGGLE
  // ============================================================

  const toggleNetwork = (network: string) => {
    if (!hasWallets) return;

    setSupportedNetworks((previous) => {
      if (previous.includes(network)) {
        /**
         * Don't allow removing the final network.
         */
        if (previous.length === 1) {
          return previous;
        }

        const next = previous.filter(
          (item) => item !== network
        );

        if (
          selectedNetwork === network &&
          next.length > 0
        ) {
          setSelectedNetwork(next[0]);
        }

        return next;
      }

      return [...previous, network];
    });
  };

  // ============================================================
  // COPY URL
  // ============================================================

  const handleCopy = async (
    e: React.MouseEvent
  ) => {
    e.preventDefault();

    try {
      await navigator.clipboard.writeText(
        previewUrl
      );

      setCopied(true);

      setTimeout(() => {
        setCopied(false);
      }, 2000);
    } catch {
      showToast('Failed to copy URL');
    }
  };

  // ============================================================
  // IMAGE UPLOAD
  // ============================================================

  const handleImageUpload = (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];

    if (!file) return;

    setIsUploading(true);

    const reader = new FileReader();

    reader.onload = (uploadEvent) => {
      if (uploadEvent.target?.result) {
        setImageUrl(
          uploadEvent.target.result as string
        );
      }

      setIsUploading(false);
    };

    reader.onerror = () => {
      setIsUploading(false);
      showToast('Failed to read image file.');
    };

    reader.readAsDataURL(file);
  };

  // ============================================================
  // SIMULATE PAYMENT
  // ============================================================

  const handleSimulatePayClick = (
    e: React.MouseEvent
  ) => {
    e.preventDefault();

    if (!hasWallets) {
      showToast(
        'Create a wallet before testing payments.'
      );
      return;
    }

    if (
      allowCustomAmount &&
      activeCheckoutAmount <
      Number(minAmount || 1)
    ) {
      showToast(
        `Minimum amount required is $${minAmount}`
      );
      return;
    }

    setPreviewStep('processing');

    setTimeout(() => {
      setPreviewStep('success');
    }, 4000);
  };

  // ============================================================
  // CREATE PAYMENT LINK
  // ============================================================

  const handleCreatePaymentLink = async (
    e: React.MouseEvent
  ) => {
    e.preventDefault();

    if (isSubmitting) return;

    // ----------------------------------------------------------
    // HARD CHECK
    // ----------------------------------------------------------

    if (!hasWallets) {
      showToast(
        'Please create a wallet before creating a payment link.'
      );
      return;
    }

    if (supportedCurrencies.length === 0) {
      showToast(
        'Please select at least one supported currency.'
      );
      return;
    }

    if (supportedNetworks.length === 0) {
      showToast(
        'Please select at least one supported network.'
      );
      return;
    }

    setIsSubmitting(true);

    try {
      const payload = {
        title,
        description,
        image_url: imageUrl,

        pricing_type: allowCustomAmount
          ? 'CUSTOM'
          : 'FIXED',

        amount_usd: Number(amount) || 0,

        min_amount_usd:
          Number(minAmount) || 0,

        primary_currency: primaryCurrency,

        supported_currencies:
          supportedCurrencies,

        supported_networks:
          supportedNetworks,

        success_message:
          successMessage,

        redirect_url:
          redirectUrl,

        continue_button_text:
          continueButtonText,

        color: brandColor,
      };

      await paymentLinksApi.createPaymentLink(
        payload
      );

      showToast(
        'Payment link created successfully!'
      );
    } catch (err: any) {
      showToast(
        err?.response?.data?.message ||
        'Failed to create payment link'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  // ============================================================
  // CREATE WALLET
  // ============================================================

  const handleCreateWallet = (
    e: React.MouseEvent
  ) => {
    e.preventDefault();

    navigate("/dashboard/wallets");
  };

  // ============================================================
  // RENDER
  // ============================================================

  return (
    <div className="space-y-8 pb-20">

      {/* ======================================================
          TOP HEADER
      ====================================================== */}

      <div
        className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between border-b pb-6 backdrop-blur-md sticky top-0 z-20 pt-2"
        style={{
          borderColor: 'var(--border-color)',
          backgroundColor:
            'var(--bg-primary)',
        }}
      >
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-3 py-1 rounded-full text-xs font-bold bg-gradient-to-r from-brand-500/20 to-purple-500/20 text-brand-500 border border-brand-500/30 flex items-center gap-1.5 shadow-sm">
              <Zap className="h-3.5 w-3.5 animate-pulse" />
              Studio Engine
            </span>

            <span
              className="text-xs font-medium"
              style={{
                color: 'var(--text-muted)',
              }}
            >
              • Real-Time Reactive Preview
            </span>
          </div>

          <h1
            className="text-3xl font-black tracking-tight"
            style={{
              color: 'var(--text-primary)',
            }}
          >
            Payment Link Studio
          </h1>

          <p
            className="text-sm mt-1 max-w-2xl font-normal"
            style={{
              color: 'var(--text-muted)',
            }}
          >
            Configure your gateway parameters,
            fine-tune custom rules, and deploy
            instant web3 payment links.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              navigate(
                `/pay/lnk_${generatedId}`
              );
            }}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border text-sm font-semibold transition hover:border-brand-500 shadow-sm"
            style={{
              background:
                'var(--bg-secondary)',
              borderColor:
                'var(--border-color)',
              color: 'var(--text-primary)',
            }}
          >
            <ExternalLink className="h-4 w-4 text-brand-500" />
            Full Page
          </button>

          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-brand-500 hover:bg-brand-600 text-white text-sm font-bold shadow-lg shadow-brand-500/25 transition active:scale-95"
          >
            {copied ? (
              <Check className="h-4 w-4" />
            ) : (
              <Copy className="h-4 w-4" />
            )}

            {copied
              ? 'Link Copied!'
              : 'Copy URL'}
          </button>
        </div>
      </div>

      {/* ======================================================
          MAIN WORKSPACE
      ====================================================== */}

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 items-start">

        {/* ====================================================
            LEFT COLUMN
        ==================================================== */}

        <div className="lg:col-span-6 space-y-6">

          {/* ==================================================
              SECTION 1
          ================================================== */}

          <div
            className="rounded-3xl border p-6 md:p-8 space-y-6 shadow-xl transition-all hover:shadow-2xl"
            style={{
              background:
                'var(--bg-secondary)',
              borderColor:
                'var(--border-color)',
            }}
          >
            <div
              className="flex items-center gap-2.5 pb-4 border-b"
              style={{
                borderColor:
                  'var(--border-color)',
              }}
            >
              <div className="p-2 rounded-xl bg-brand-500/10 text-brand-500">
                <Sparkles className="h-4 w-4" />
              </div>

              <div>
                <h2
                  className="text-sm font-bold uppercase tracking-wider"
                  style={{
                    color:
                      'var(--text-primary)',
                  }}
                >
                  1. Product & Pricing Settings
                </h2>

                <p
                  className="text-xs"
                  style={{
                    color:
                      'var(--text-muted)',
                  }}
                >
                  Define item title, fixed or custom
                  contribution rules.
                </p>
              </div>
            </div>

            {/* TITLE */}

            <div className="space-y-2">
              <label
                className="text-xs font-bold uppercase tracking-wider flex items-center gap-1.5"
                style={{
                  color:
                    'var(--text-secondary)',
                }}
              >
                <Tag className="h-3.5 w-3.5 text-brand-500" />
                Item / Plan Title
              </label>

              <input
                type="text"
                value={title}
                onChange={(e) =>
                  setTitle(e.target.value)
                }
                className="w-full rounded-2xl border px-4 py-3.5 text-sm font-semibold outline-none transition focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 shadow-inner"
                style={{
                  background:
                    'var(--bg-primary)',
                  borderColor:
                    'var(--border-color)',
                  color:
                    'var(--text-primary)',
                }}
              />
            </div>

            {/* PRICE + CURRENCY */}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

              <div className="space-y-2">
                <label
                  className="text-xs font-bold uppercase tracking-wider flex items-center gap-1.5"
                  style={{
                    color:
                      'var(--text-secondary)',
                  }}
                >
                  <DollarSign className="h-3.5 w-3.5 text-brand-500" />
                  Fixed Price ($ USD)
                </label>

                <input
                  type="number"
                  step="0.01"
                  value={amount}
                  onChange={(e) =>
                    setAmount(e.target.value)
                  }
                  disabled={
                    allowCustomAmount
                  }
                  className="w-full rounded-2xl border px-4 py-3.5 text-sm font-semibold outline-none transition focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 disabled:opacity-40 shadow-inner"
                  style={{
                    background:
                      'var(--bg-primary)',
                    borderColor:
                      'var(--border-color)',
                    color:
                      'var(--text-primary)',
                  }}
                />
              </div>

              <div className="space-y-2">
                <label
                  className="text-xs font-bold uppercase tracking-wider"
                  style={{
                    color:
                      'var(--text-secondary)',
                  }}
                >
                  Primary Currency
                </label>

                <select
                  value={primaryCurrency}
                  onChange={(e) => {
                    setPrimaryCurrency(
                      e.target.value
                    );

                    setSelectedCurrency(
                      e.target.value
                    );
                  }}
                  disabled={!hasWallets}
                  className="w-full rounded-2xl border px-4 py-3.5 text-sm font-semibold outline-none transition focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 shadow-inner cursor-pointer disabled:opacity-50"
                  style={{
                    background:
                      'var(--bg-primary)',
                    borderColor:
                      'var(--border-color)',
                    color:
                      'var(--text-primary)',
                  }}
                >
                  {availableWalletCurrencies.map(
                    (currency) => (
                      <option
                        key={currency.id}
                        value={currency.id}
                      >
                        {currency.label}
                      </option>
                    )
                  )}
                </select>
              </div>
            </div>

            {/* CUSTOM AMOUNT */}

            <div
              className="flex items-center justify-between rounded-2xl border p-4 transition hover:border-brand-500/50"
              style={{
                borderColor:
                  'var(--border-color)',
                background:
                  'var(--bg-primary)',
              }}
            >
              <div>
                <p
                  className="text-sm font-bold"
                  style={{
                    color:
                      'var(--text-primary)',
                  }}
                >
                  Custom Amount / Donation Mode
                </p>

                <p
                  className="text-xs"
                  style={{
                    color:
                      'var(--text-muted)',
                  }}
                >
                  Allow clients to specify their
                  own contribution sum.
                </p>
              </div>

              <input
                type="checkbox"
                checked={
                  allowCustomAmount
                }
                onChange={(e) =>
                  setAllowCustomAmount(
                    e.target.checked
                  )
                }
                className="h-5 w-5 rounded-lg accent-brand-500 cursor-pointer"
              />
            </div>

            {allowCustomAmount && (
              <div className="space-y-2">
                <label
                  className="text-xs font-bold uppercase tracking-wider"
                  style={{
                    color:
                      'var(--text-secondary)',
                  }}
                >
                  Minimum Amount ($ USD)
                </label>

                <input
                  type="number"
                  value={minAmount}
                  onChange={(e) =>
                    setMinAmount(
                      e.target.value
                    )
                  }
                  className="w-full rounded-2xl border px-4 py-3.5 text-sm font-semibold outline-none transition focus:border-brand-500 shadow-inner"
                  style={{
                    background:
                      'var(--bg-primary)',
                    borderColor:
                      'var(--border-color)',
                    color:
                      'var(--text-primary)',
                  }}
                />
              </div>
            )}

            {/* DESCRIPTION */}

            <div className="space-y-2">
              <label
                className="text-xs font-bold uppercase tracking-wider flex items-center gap-1.5"
                style={{
                  color:
                    'var(--text-secondary)',
                }}
              >
                <AlignLeft className="h-3.5 w-3.5 text-brand-500" />
                Description
              </label>

              <textarea
                rows={3}
                value={description}
                onChange={(e) =>
                  setDescription(
                    e.target.value
                  )
                }
                className="w-full rounded-2xl border px-4 py-3.5 text-sm font-semibold outline-none transition focus:border-brand-500 resize-none shadow-inner"
                style={{
                  background:
                    'var(--bg-primary)',
                  borderColor:
                    'var(--border-color)',
                  color:
                    'var(--text-primary)',
                }}
              />
            </div>
          </div>

          {/* ==================================================
              SECTION 2 - BRANDING
          ================================================== */}

          <div
            className="rounded-3xl border p-6 md:p-8 space-y-6 shadow-xl transition-all hover:shadow-2xl"
            style={{
              background:
                'var(--bg-secondary)',
              borderColor:
                'var(--border-color)',
            }}
          >
            <div
              className="flex items-center gap-2.5 pb-4 border-b"
              style={{
                borderColor:
                  'var(--border-color)',
              }}
            >
              <div className="p-2 rounded-xl bg-brand-500/10 text-brand-500">
                <Palette className="h-4 w-4" />
              </div>

              <div>
                <h2
                  className="text-sm font-bold uppercase tracking-wider"
                  style={{
                    color:
                      'var(--text-primary)',
                  }}
                >
                  2. Branding & Banner Image
                </h2>

                <p
                  className="text-xs"
                  style={{
                    color:
                      'var(--text-muted)',
                  }}
                >
                  Customize colors, cover art and
                  call-to-action text.
                </p>
              </div>
            </div>

            <input
              type="file"
              ref={fileInputRef}
              onChange={handleImageUpload}
              accept="image/*"
              className="hidden"
            />

            {/* IMAGE */}

            <div className="space-y-2">
              <label
                className="text-xs font-bold uppercase tracking-wider flex items-center gap-1.5"
                style={{
                  color:
                    'var(--text-secondary)',
                }}
              >
                <ImageIcon className="h-3.5 w-3.5 text-brand-500" />
                Product Banner Image
              </label>

              <div className="flex gap-3 items-center">
                <input
                  type="url"
                  value={imageUrl}
                  onChange={(e) =>
                    setImageUrl(
                      e.target.value
                    )
                  }
                  placeholder="https://images.unsplash.com/..."
                  className="flex-1 rounded-2xl border px-4 py-3.5 text-sm font-semibold outline-none transition focus:border-brand-500 shadow-inner"
                  style={{
                    background:
                      'var(--bg-primary)',
                    borderColor:
                      'var(--border-color)',
                    color:
                      'var(--text-primary)',
                  }}
                />

                <button
                  type="button"
                  onClick={() =>
                    fileInputRef.current?.click()
                  }
                  className="px-5 py-3.5 rounded-2xl border text-xs font-bold hover:border-brand-500 transition flex items-center gap-2 shrink-0 shadow-sm"
                  style={{
                    borderColor:
                      'var(--border-color)',
                    color:
                      'var(--text-secondary)',
                    background:
                      'var(--bg-primary)',
                  }}
                >
                  {isUploading ? (
                    <Loader2 className="h-4 w-4 animate-spin text-brand-500" />
                  ) : (
                    <Upload className="h-4 w-4 text-brand-500" />
                  )}

                  Upload
                </button>
              </div>
            </div>

            {/* COLOR + BUTTON TEXT */}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

              <div className="space-y-2">
                <label
                  className="text-xs font-bold uppercase tracking-wider"
                  style={{
                    color:
                      'var(--text-secondary)',
                  }}
                >
                  Primary Accent Color
                </label>

                <div className="flex items-center gap-3">
                  <input
                    type="color"
                    value={brandColor}
                    onChange={(e) =>
                      setBrandColor(
                        e.target.value
                      )
                    }
                    className="h-12 w-20 rounded-2xl border cursor-pointer p-1.5 shadow-sm"
                    style={{
                      background:
                        'var(--bg-primary)',
                      borderColor:
                        'var(--border-color)',
                    }}
                  />

                  <span
                    className="text-sm font-mono font-black px-4 py-2.5 rounded-2xl border shadow-inner"
                    style={{
                      background:
                        'var(--bg-primary)',
                      borderColor:
                        'var(--border-color)',
                      color:
                        'var(--text-primary)',
                    }}
                  >
                    {brandColor}
                  </span>
                </div>
              </div>

              <div className="space-y-2">
                <label
                  className="text-xs font-bold uppercase tracking-wider"
                  style={{
                    color:
                      'var(--text-secondary)',
                  }}
                >
                  Continue Button Text
                </label>

                <input
                  type="text"
                  value={continueButtonText}
                  onChange={(e) =>
                    setContinueButtonText(
                      e.target.value
                    )
                  }
                  className="w-full rounded-2xl border px-4 py-3.5 text-sm font-semibold outline-none transition focus:border-brand-500 shadow-inner"
                  style={{
                    background:
                      'var(--bg-primary)',
                    borderColor:
                      'var(--border-color)',
                    color:
                      'var(--text-primary)',
                  }}
                />
              </div>
            </div>
          </div>

          {/* ==================================================
              SECTION 3 - PAYMENT RAILS
          ================================================== */}

          <div
            className="rounded-3xl border p-6 md:p-8 space-y-6 shadow-xl transition-all hover:shadow-2xl"
            style={{
              background:
                'var(--bg-secondary)',
              borderColor:
                'var(--border-color)',
            }}
          >
            {/* SECTION HEADER */}

            <div
              className="flex items-center gap-2.5 pb-4 border-b"
              style={{
                borderColor:
                  'var(--border-color)',
              }}
            >
              <div className="p-2 rounded-xl bg-brand-500/10 text-brand-500">
                <Coins className="h-4 w-4" />
              </div>

              <div>
                <h2
                  className="text-sm font-bold uppercase tracking-wider"
                  style={{
                    color:
                      'var(--text-primary)',
                  }}
                >
                  3. Payment Rails & Settlement
                </h2>

                <p
                  className="text-xs"
                  style={{
                    color:
                      'var(--text-muted)',
                  }}
                >
                  Select supported tokens,
                  blockchains, and redirect targets.
                </p>
              </div>
            </div>

            {/* =================================================
                LOADING WALLET STATE
            ================================================= */}

            {walletLoading && (
              <div
                className="rounded-2xl border p-6 flex items-center justify-center gap-3"
                style={{
                  background:
                    'var(--bg-primary)',
                  borderColor:
                    'var(--border-color)',
                }}
              >
                <Loader2 className="h-5 w-5 animate-spin text-brand-500" />

                <span
                  className="text-sm font-semibold"
                  style={{
                    color:
                      'var(--text-secondary)',
                  }}
                >
                  Loading your wallets...
                </span>
              </div>
            )}

            {/* =================================================
                ERROR STATE
            ================================================= */}

            {!walletLoading &&
              walletError && (
                <div
                  className="rounded-2xl border p-5 space-y-4"
                  style={{
                    background:
                      'var(--bg-primary)',
                    borderColor:
                      'rgba(239,68,68,0.3)',
                  }}
                >
                  <div className="flex items-start gap-3">
                    <div className="p-2 rounded-xl bg-red-500/10 text-red-500">
                      <AlertCircle className="h-5 w-5" />
                    </div>

                    <div className="flex-1">
                      <h3
                        className="text-sm font-bold"
                        style={{
                          color:
                            'var(--text-primary)',
                        }}
                      >
                        Unable to load wallets
                      </h3>

                      <p className="text-xs text-red-500 mt-1">
                        {walletError}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={loadWallets}
                    className="w-full py-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-2 hover:border-brand-500 transition"
                    style={{
                      borderColor:
                        'var(--border-color)',
                      color:
                        'var(--text-secondary)',
                    }}
                  >
                    <RefreshCw className="h-4 w-4" />
                    Retry
                  </button>
                </div>
              )}

            {/* =================================================
                NO WALLET STATE
            ================================================= */}

            {!walletLoading &&
              !walletError &&
              !hasWallets && (
                <div
                  className="relative overflow-hidden rounded-3xl border p-8 text-center"
                  style={{
                    background:
                      'var(--bg-primary)',
                    borderColor:
                      'var(--border-color)',
                  }}
                >
                  {/* Background decoration */}

                  <div className="absolute -top-16 -right-16 h-40 w-40 rounded-full bg-brand-500/10 blur-3xl" />

                  <div className="absolute -bottom-16 -left-16 h-40 w-40 rounded-full bg-purple-500/10 blur-3xl" />

                  <div className="relative">
                    {/* ICON */}

                    <div className="mx-auto mb-5 h-16 w-16 rounded-2xl bg-brand-500/10 border border-brand-500/20 flex items-center justify-center">
                      <Wallet className="h-8 w-8 text-brand-500" />
                    </div>

                    <h3
                      className="text-lg font-black"
                      style={{
                        color:
                          'var(--text-primary)',
                      }}
                    >
                      No Wallet Found
                    </h3>

                    <p
                      className="mt-2 max-w-md mx-auto text-sm leading-relaxed"
                      style={{
                        color:
                          'var(--text-muted)',
                      }}
                    >
                      You need at least one receiving
                      wallet before you can create a
                      payment link. Create a wallet to
                      start accepting crypto payments.
                    </p>

                    {/* CREATE WALLET */}

                    <button
                      type="button"
                      onClick={handleCreateWallet}
                      className="mt-6 inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-2xl bg-brand-500 hover:bg-brand-600 text-white text-sm font-black shadow-xl shadow-brand-500/25 transition-all hover:-translate-y-0.5 active:translate-y-0"
                    >
                      <Plus className="h-5 w-5" />
                      Create Wallet
                      <ArrowRight className="h-4 w-4" />
                    </button>

                    <p
                      className="mt-4 text-[11px]"
                      style={{
                        color:
                          'var(--text-muted)',
                      }}
                    >
                      Your wallet determines where
                      payments are settled.
                    </p>
                  </div>
                </div>
              )}

            {/* =================================================
                WALLET EXISTS
            ================================================= */}

            {!walletLoading &&
              !walletError &&
              hasWallets && (
                <>
                  {/* WALLET STATUS */}

                  <div
                    className="rounded-2xl border p-4 flex items-center justify-between gap-4"
                    style={{
                      background:
                        'var(--bg-primary)',
                      borderColor:
                        'rgba(16,185,129,0.25)',
                    }}
                  >
                    <div className="flex items-center gap-3">
                      <div className="h-10 w-10 rounded-xl bg-emerald-500/10 text-emerald-500 flex items-center justify-center">
                        <CheckCircle2 className="h-5 w-5" />
                      </div>

                      <div>
                        <p
                          className="text-sm font-bold"
                          style={{
                            color:
                              'var(--text-primary)',
                          }}
                        >
                          Receiving Wallets Ready
                        </p>

                        <p
                          className="text-xs"
                          style={{
                            color:
                              'var(--text-muted)',
                          }}
                        >
                          {wallets.length}{' '}
                          wallet
                          {wallets.length !== 1
                            ? 's'
                            : ''}{' '}
                          available for settlement
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={handleCreateWallet}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-bold hover:border-brand-500 transition"
                      style={{
                        borderColor:
                          'var(--border-color)',
                        color:
                          'var(--text-secondary)',
                      }}
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Add Wallet
                    </button>
                  </div>

                  {/* SUPPORTED CURRENCIES */}

                  <div className="space-y-3">
                    <label
                      className="text-xs font-bold uppercase tracking-wider"
                      style={{
                        color:
                          'var(--text-secondary)',
                      }}
                    >
                      Supported Currencies
                    </label>

                    {availableWalletCurrencies.length ===
                      0 ? (
                      <div
                        className="rounded-2xl border p-4 text-xs"
                        style={{
                          borderColor:
                            'var(--border-color)',
                          color:
                            'var(--text-muted)',
                        }}
                      >
                        Your wallets do not have a
                        recognized supported currency.
                      </div>
                    ) : (
                      <div className="grid grid-cols-2 md:grid-cols-3 gap-2.5">
                        {availableWalletCurrencies.map(
                          (currency) => {
                            const isSelected =
                              supportedCurrencies.includes(
                                currency.id
                              );

                            return (
                              <button
                                key={currency.id}
                                type="button"
                                onClick={() =>
                                  toggleCurrency(
                                    currency.id
                                  )
                                }
                                className={`flex items-center justify-between px-4 py-3 rounded-2xl border text-xs font-bold transition-all ${isSelected
                                  ? 'border-brand-500 bg-brand-500/10 text-brand-500 shadow-md scale-[1.02]'
                                  : 'opacity-70 hover:opacity-100'
                                  }`}
                                style={{
                                  background:
                                    isSelected
                                      ? undefined
                                      : 'var(--bg-primary)',
                                  borderColor:
                                    isSelected
                                      ? undefined
                                      : 'var(--border-color)',
                                  color:
                                    isSelected
                                      ? undefined
                                      : 'var(--text-secondary)',
                                }}
                              >
                                <span>
                                  {currency.id}
                                </span>

                                <div
                                  className={`h-4 w-4 rounded-md flex items-center justify-center border text-[10px] ${isSelected
                                    ? 'bg-brand-500 text-white border-brand-500'
                                    : ''
                                    }`}
                                  style={{
                                    borderColor:
                                      'var(--border-color)',
                                  }}
                                >
                                  {isSelected &&
                                    '✓'}
                                </div>
                              </button>
                            );
                          }
                        )}
                      </div>
                    )}
                  </div>

                  {/* SUPPORTED NETWORKS */}

                  <div className="space-y-3 pt-2">
                    <label
                      className="text-xs font-bold uppercase tracking-wider"
                      style={{
                        color:
                          'var(--text-secondary)',
                      }}
                    >
                      Supported Networks
                    </label>

                    <div className="grid grid-cols-2 gap-2.5">
                      {availableWalletNetworks.map(
                        (network) => {
                          const isSelected =
                            supportedNetworks.includes(
                              network
                            );

                          return (
                            <button
                              key={network}
                              type="button"
                              onClick={() =>
                                toggleNetwork(
                                  network
                                )
                              }
                              className={`flex items-center justify-between px-4 py-3 rounded-2xl border text-xs font-bold capitalize transition-all ${isSelected
                                ? 'border-brand-500 bg-brand-500/10 text-brand-500 shadow-md scale-[1.02]'
                                : 'opacity-70 hover:opacity-100'
                                }`}
                              style={{
                                background:
                                  isSelected
                                    ? undefined
                                    : 'var(--bg-primary)',
                                borderColor:
                                  isSelected
                                    ? undefined
                                    : 'var(--border-color)',
                                color:
                                  isSelected
                                    ? undefined
                                    : 'var(--text-secondary)',
                              }}
                            >
                              <span>
                                {network}
                              </span>

                              <div
                                className={`h-4 w-4 rounded-md flex items-center justify-center border text-[10px] ${isSelected
                                  ? 'bg-brand-500 text-white border-brand-500'
                                  : ''
                                  }`}
                                style={{
                                  borderColor:
                                    'var(--border-color)',
                                }}
                              >
                                {isSelected &&
                                  '✓'}
                              </div>
                            </button>
                          );
                        }
                      )}
                    </div>
                  </div>

                  {/* REDIRECT URL */}

                  <div className="space-y-2 pt-2">
                    <label
                      className="text-xs font-bold uppercase tracking-wider flex items-center gap-1.5"
                      style={{
                        color:
                          'var(--text-secondary)',
                      }}
                    >
                      <Globe className="h-3.5 w-3.5 text-brand-500" />
                      Success Redirect URL
                    </label>

                    <input
                      type="url"
                      value={redirectUrl}
                      onChange={(e) =>
                        setRedirectUrl(
                          e.target.value
                        )
                      }
                      className="w-full rounded-2xl border px-4 py-3.5 text-sm font-semibold outline-none transition focus:border-brand-500 shadow-inner"
                      style={{
                        background:
                          'var(--bg-primary)',
                        borderColor:
                          'var(--border-color)',
                        color:
                          'var(--text-primary)',
                      }}
                    />
                  </div>

                  {/* SUCCESS MESSAGE */}

                  <div className="space-y-2">
                    <label
                      className="text-xs font-bold uppercase tracking-wider"
                      style={{
                        color:
                          'var(--text-secondary)',
                      }}
                    >
                      Success Screen Message
                    </label>

                    <input
                      type="text"
                      value={successMessage}
                      onChange={(e) =>
                        setSuccessMessage(
                          e.target.value
                        )
                      }
                      className="w-full rounded-2xl border px-4 py-3.5 text-sm font-semibold outline-none transition focus:border-brand-500 shadow-inner"
                      style={{
                        background:
                          'var(--bg-primary)',
                        borderColor:
                          'var(--border-color)',
                        color:
                          'var(--text-primary)',
                      }}
                    />
                  </div>
                </>
              )}
          </div>

          {/* ==================================================
              FINAL SUBMIT BUTTON
          ================================================== */}

          <div className="pt-4">
            {!hasWallets && !walletLoading ? (
              <button
                type="button"
                onClick={handleCreateWallet}
                className="w-full py-4 px-6 rounded-2xl bg-gradient-to-r from-brand-600 to-purple-600 hover:from-brand-500 hover:to-purple-500 text-white font-black text-sm shadow-xl shadow-brand-600/30 transition-all transform hover:-translate-y-0.5 active:translate-y-0 flex items-center justify-center gap-3"
              >
                <Wallet className="h-5 w-5" />

                <span>
                  Create Wallet to Continue
                </span>

                <ArrowRight className="h-5 w-5" />
              </button>
            ) : (
              <button
                type="button"
                onClick={
                  handleCreatePaymentLink
                }
                disabled={
                  isSubmitting ||
                  walletLoading ||
                  !hasWallets
                }
                className="w-full py-4 px-6 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-black text-sm shadow-xl shadow-emerald-600/30 transition-all transform hover:-translate-y-0.5 active:translate-y-0 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-3"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="h-5 w-5 animate-spin" />

                    <span>
                      Creating Payment Link...
                    </span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="h-5 w-5" />

                    <span>
                      Create & Deploy Payment Link
                    </span>
                  </>
                )}
              </button>
            )}
          </div>
        </div>

        {/* ====================================================
            RIGHT COLUMN - LIVE PREVIEW
        ==================================================== */}

        <div className="lg:col-span-6 sticky top-28 space-y-4">

          {/* DEVICE SWITCHER */}

          <div
            className="flex items-center justify-between px-5 py-3 rounded-2xl border shadow-lg"
            style={{
              background:
                'var(--bg-secondary)',
              borderColor:
                'var(--border-color)',
            }}
          >
            <div className="flex items-center gap-2.5">
              <span
                className="h-3 w-3 rounded-full animate-ping"
                style={{
                  backgroundColor:
                    brandColor,
                }}
              />

              <span
                className="text-xs font-black uppercase tracking-wider"
                style={{
                  color:
                    'var(--text-primary)',
                }}
              >
                Live Replicator Engine
              </span>
            </div>

            <div
              className="flex items-center gap-1 bg-black/5 dark:bg-white/5 p-1 rounded-xl border"
              style={{
                borderColor:
                  'var(--border-color)',
              }}
            >
              <button
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  setPreviewMode('mobile');
                }}
                className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold transition ${previewMode === 'mobile'
                  ? 'text-white shadow-md'
                  : ''
                  }`}
                style={
                  previewMode === 'mobile'
                    ? {
                      backgroundColor:
                        brandColor,
                    }
                    : {
                      color:
                        'var(--text-secondary)',
                    }
                }
              >
                <Smartphone className="h-3.5 w-3.5" />
                Mobile
              </button>

              <button
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  setPreviewMode('desktop');
                }}
                className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold transition ${previewMode === 'desktop'
                  ? 'text-white shadow-md'
                  : ''
                  }`}
                style={
                  previewMode === 'desktop'
                    ? {
                      backgroundColor:
                        brandColor,
                    }
                    : {
                      color:
                        'var(--text-secondary)',
                    }
                }
              >
                <Monitor className="h-3.5 w-3.5" />
                Desktop
              </button>
            </div>
          </div>

          {/* ==================================================
              DEVICE FRAME
          ================================================== */}

          <div className="flex justify-center transition-all duration-300">

            {/* =================================================
                MOBILE
            ================================================= */}

            {previewMode === 'mobile' ? (
              <div className="w-[380px] rounded-[48px] border-[10px] border-slate-900 dark:border-slate-800 shadow-[0_30px_70px_-15px_rgba(0,0,0,0.8)] overflow-hidden bg-slate-950 relative">

                {/* NOTCH */}

                <div className="absolute top-0 left-1/2 transform -translate-x-1/2 h-5 w-36 bg-slate-900 rounded-b-2xl z-30 flex items-center justify-center">
                  <div className="h-1.5 w-14 bg-slate-800 rounded-full" />
                </div>

                {/* SCREEN */}

                <div
                  className="h-[700px] overflow-y-auto pt-8 pb-6 px-5 space-y-5 scrollbar-thin"
                  style={{
                    background:
                      'var(--bg-primary)',
                    color:
                      'var(--text-primary)',
                  }}
                >

                  {/* IMAGE */}

                  {imageUrl && (
                    <div
                      className="h-44 w-full relative overflow-hidden rounded-2xl border shadow-md"
                      style={{
                        borderColor:
                          'var(--border-color)',
                      }}
                    >
                      <img
                        src={imageUrl}
                        alt={title}
                        className="h-full w-full object-cover"
                      />

                      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />

                      <div className="absolute top-3 left-3 right-3 flex items-center justify-between text-white">

                        <span className="text-[10px] font-bold px-2.5 py-1 rounded-full bg-black/60 backdrop-blur-md border border-white/15 flex items-center gap-1.5">
                          <span
                            className="w-2 h-2 rounded-full animate-pulse"
                            style={{
                              backgroundColor:
                                brandColor,
                            }}
                          />
                          Live
                        </span>

                        <span className="text-[10px] flex items-center gap-1 font-bold bg-white/20 px-2.5 py-1 rounded-full backdrop-blur-md border border-white/30">
                          <ShieldCheck
                            className="h-3 w-3"
                            style={{
                              color:
                                brandColor,
                            }}
                          />
                          SSL Secure
                        </span>
                      </div>
                    </div>
                  )}

                  {/* =================================================
                      NO WALLET PREVIEW
                  ================================================= */}

                  {!hasWallets &&
                    !walletLoading && (
                      <div className="py-10 text-center space-y-4">

                        <div className="h-16 w-16 mx-auto rounded-2xl bg-brand-500/10 border border-brand-500/20 flex items-center justify-center">
                          <Wallet className="h-8 w-8 text-brand-500" />
                        </div>

                        <div>
                          <h3 className="text-sm font-black">
                            Wallet Required
                          </h3>

                          <p
                            className="text-[11px] mt-1"
                            style={{
                              color:
                                'var(--text-muted)',
                            }}
                          >
                            Create a receiving wallet
                            before accepting payments.
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={
                            handleCreateWallet
                          }
                          className="w-full py-3 rounded-xl text-white font-black text-xs shadow-lg"
                          style={{
                            backgroundColor:
                              brandColor,
                          }}
                        >
                          <Plus className="h-3.5 w-3.5 inline mr-1" />
                          Create Wallet
                        </button>
                      </div>
                    )}

                  {/* =================================================
                      CHECKOUT
                  ================================================= */}

                  {hasWallets &&
                    previewStep ===
                    'checkout' && (
                      <div className="space-y-4">

                        <div className="space-y-1">
                          <h2 className="text-base font-black tracking-tight">
                            {title ||
                              'Payment Item'}
                          </h2>

                          <p
                            className="text-xs leading-relaxed line-clamp-3 font-normal"
                            style={{
                              color:
                                'var(--text-muted)',
                            }}
                          >
                            {description}
                          </p>
                        </div>

                        {/* AMOUNT */}

                        <div
                          className="rounded-2xl border p-4 space-y-1.5 shadow-inner"
                          style={{
                            background:
                              'var(--bg-secondary)',
                            borderColor:
                              'var(--border-color)',
                          }}
                        >
                          <div
                            className="flex items-center justify-between text-[11px] font-black uppercase tracking-wider"
                            style={{
                              color:
                                'var(--text-muted)',
                            }}
                          >
                            <span>
                              {!allowCustomAmount
                                ? 'Total Amount Due'
                                : 'Enter Contribution'}
                            </span>

                            <span>
                              USD Base
                            </span>
                          </div>

                          {!allowCustomAmount ? (
                            <div className="flex items-baseline gap-2">
                              <span
                                className="text-3xl font-black"
                                style={{
                                  color:
                                    brandColor,
                                }}
                              >
                                $
                                {Number(
                                  amount || 0
                                ).toFixed(2)}
                              </span>

                              <span
                                className="text-xs font-bold"
                                style={{
                                  color:
                                    'var(--text-muted)',
                                }}
                              >
                                USD
                              </span>
                            </div>
                          ) : (
                            <div className="relative flex items-center pt-1">
                              <span
                                className="absolute left-3 font-black text-xl"
                                style={{
                                  color:
                                    brandColor,
                                }}
                              >
                                $
                              </span>

                              <input
                                type="number"
                                value={
                                  customInputAmount
                                }
                                onChange={(e) =>
                                  setCustomInputAmount(
                                    e.target.value
                                  )
                                }
                                className="w-full rounded-xl border py-2.5 pl-8 pr-3 text-lg font-black outline-none shadow-inner"
                                style={{
                                  background:
                                    'var(--bg-primary)',
                                  borderColor:
                                    'var(--border-color)',
                                  color:
                                    'var(--text-primary)',
                                }}
                              />
                            </div>
                          )}
                        </div>

                        {/* CURRENCY */}

                        <div className="space-y-1.5">
                          <label
                            className="text-[11px] font-black uppercase tracking-wider flex items-center gap-1"
                            style={{
                              color:
                                'var(--text-muted)',
                            }}
                          >
                            <Coins
                              className="h-3 w-3"
                              style={{
                                color:
                                  brandColor,
                              }}
                            />
                            Select Token
                          </label>

                          <div className="grid grid-cols-3 gap-1.5">
                            {supportedCurrencies.map(
                              (currency) => {
                                const isSelected =
                                  selectedCurrency ===
                                  currency;

                                return (
                                  <button
                                    key={
                                      currency
                                    }
                                    type="button"
                                    onClick={(e) => {
                                      e.preventDefault();

                                      setSelectedCurrency(
                                        currency
                                      );
                                    }}
                                    className={`py-2.5 rounded-xl border text-[11px] font-bold transition ${isSelected
                                      ? 'shadow-md scale-105'
                                      : 'opacity-70'
                                      }`}
                                    style={{
                                      backgroundColor:
                                        isSelected
                                          ? `${brandColor}20`
                                          : 'var(--bg-secondary)',
                                      borderColor:
                                        isSelected
                                          ? brandColor
                                          : 'var(--border-color)',
                                      color:
                                        isSelected
                                          ? brandColor
                                          : 'var(--text-secondary)',
                                    }}
                                  >
                                    {currency}
                                  </button>
                                );
                              }
                            )}
                          </div>
                        </div>

                        {/* NETWORK */}

                        <div className="space-y-1.5">
                          <label
                            className="text-[11px] font-black uppercase tracking-wider"
                            style={{
                              color:
                                'var(--text-muted)',
                            }}
                          >
                            Select Network
                          </label>

                          <div className="grid grid-cols-2 gap-1.5">
                            {supportedNetworks.map(
                              (network) => {
                                const isSelected =
                                  selectedNetwork ===
                                  network;

                                return (
                                  <button
                                    key={network}
                                    type="button"
                                    onClick={(e) => {
                                      e.preventDefault();

                                      setSelectedNetwork(
                                        network
                                      );
                                    }}
                                    className={`py-2 px-2 rounded-xl border text-[11px] font-bold capitalize transition ${isSelected
                                      ? 'shadow-md'
                                      : 'opacity-70'
                                      }`}
                                    style={{
                                      backgroundColor:
                                        isSelected
                                          ? `${brandColor}20`
                                          : 'var(--bg-secondary)',
                                      borderColor:
                                        isSelected
                                          ? brandColor
                                          : 'var(--border-color)',
                                      color:
                                        isSelected
                                          ? brandColor
                                          : 'var(--text-secondary)',
                                    }}
                                  >
                                    {network}
                                  </button>
                                );
                              }
                            )}
                          </div>
                        </div>

                        {/* PAY */}

                        <button
                          type="button"
                          onClick={
                            handleSimulatePayClick
                          }
                          className="w-full py-3.5 rounded-xl text-white font-black text-xs shadow-lg transition flex items-center justify-center gap-2 mt-2 hover:opacity-95 active:scale-95"
                          style={{
                            backgroundColor:
                              brandColor,
                          }}
                        >
                          <span>
                            {continueButtonText ||
                              'Pay Now'}{' '}
                            ($
                            {activeCheckoutAmount.toFixed(
                              2
                            )}{' '}
                            {
                              selectedCurrency
                            })
                          </span>

                          <ArrowRight className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    )}

                  {/* PROCESSING */}

                  {hasWallets &&
                    previewStep ===
                    'processing' && (
                      <div className="py-8 text-center space-y-4">

                        <div
                          className="p-4 rounded-2xl border inline-block shadow-inner"
                          style={{
                            background:
                              'var(--bg-secondary)',
                            borderColor:
                              'var(--border-color)',
                          }}
                        >
                          <Loader2
                            className="h-8 w-8 animate-spin mx-auto"
                            style={{
                              color:
                                brandColor,
                            }}
                          />
                        </div>

                        <div className="space-y-1">
                          <h3 className="text-sm font-black animate-pulse">
                            Awaiting Mempool
                            Confirmation...
                          </h3>

                          <p
                            className="text-[11px]"
                            style={{
                              color:
                                'var(--text-muted)',
                            }}
                          >
                            Listening to{' '}
                            {selectedNetwork}{' '}
                            network...
                          </p>
                        </div>

                        <div className="p-3 rounded-2xl bg-white inline-block shadow-lg">
                          <QrCode className="h-28 w-28 text-black mx-auto" />
                        </div>
                      </div>
                    )}

                  {/* SUCCESS */}

                  {hasWallets &&
                    previewStep ===
                    'success' && (
                      <div className="py-6 text-center space-y-4">

                        <div className="h-14 w-14 bg-emerald-500/20 text-emerald-500 rounded-2xl border border-emerald-500/30 flex items-center justify-center mx-auto shadow-md animate-bounce">
                          <CheckCircle2 className="h-7 w-7" />
                        </div>

                        <div className="space-y-1">
                          <h3 className="text-lg font-black">
                            Payment Successful!
                          </h3>

                          <p
                            className="text-[11px]"
                            style={{
                              color:
                                'var(--text-muted)',
                            }}
                          >
                            {successMessage}
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={(e) => {
                            e.preventDefault();

                            setPreviewStep(
                              'checkout'
                            );
                          }}
                          className="w-full py-2.5 rounded-xl text-white font-bold text-xs shadow-md"
                          style={{
                            backgroundColor:
                              brandColor,
                          }}
                        >
                          <RefreshCcw className="h-3 w-3 inline mr-1" />
                          Reset Simulator
                        </button>
                      </div>
                    )}

                  {/* FOOTER */}

                  <div
                    className="pt-3 border-t flex items-center justify-between text-[10px]"
                    style={{
                      borderColor:
                        'var(--border-color)',
                      color:
                        'var(--text-muted)',
                    }}
                  >
                    <span>
                      Powered by{' '}
                      <strong>
                        Kipay.xyz
                      </strong>
                    </span>

                    <span>
                      🔒 256-Bit SSL
                    </span>
                  </div>
                </div>
              </div>
            ) : (

              /* =================================================
                 DESKTOP PREVIEW
              ================================================= */

              <div
                className="w-full max-w-2xl rounded-3xl border shadow-2xl overflow-hidden"
                style={{
                  background:
                    'var(--bg-primary)',
                  borderColor:
                    'var(--border-color)',
                }}
              >

                {/* BROWSER BAR */}

                <div
                  className="px-5 py-3.5 border-b flex items-center justify-between"
                  style={{
                    background:
                      'var(--bg-secondary)',
                    borderColor:
                      'var(--border-color)',
                  }}
                >
                  <div className="flex items-center gap-2">
                    <span className="h-3 w-3 rounded-full bg-rose-500" />
                    <span className="h-3 w-3 rounded-full bg-amber-500" />
                    <span className="h-3 w-3 rounded-full bg-emerald-500" />
                  </div>

                  <div
                    className="flex-1 max-w-xs mx-4 px-3 py-1 rounded-lg border text-[11px] font-mono text-center truncate shadow-inner"
                    style={{
                      background:
                        'var(--bg-primary)',
                      borderColor:
                        'var(--border-color)',
                      color:
                        'var(--text-muted)',
                    }}
                  >
                    {previewUrl}
                  </div>

                  <div className="flex items-center gap-1.5 text-xs text-emerald-500 font-bold">
                    <Lock className="h-3 w-3" />
                    Secure
                  </div>
                </div>

                {/* DESKTOP CONTENT */}

                {!hasWallets &&
                  !walletLoading ? (
                  <div className="p-12 text-center">

                    <div className="h-16 w-16 mx-auto rounded-2xl bg-brand-500/10 border border-brand-500/20 flex items-center justify-center">
                      <Wallet className="h-8 w-8 text-brand-500" />
                    </div>

                    <h3 className="text-lg font-black mt-5">
                      Wallet Required
                    </h3>

                    <p
                      className="text-sm mt-2"
                      style={{
                        color:
                          'var(--text-muted)',
                      }}
                    >
                      Create a wallet to enable
                      crypto payment settlement.
                    </p>

                    <button
                      type="button"
                      onClick={
                        handleCreateWallet
                      }
                      className="mt-6 px-6 py-3 rounded-xl text-white text-sm font-black"
                      style={{
                        backgroundColor:
                          brandColor,
                      }}
                    >
                      <Plus className="h-4 w-4 inline mr-2" />
                      Create Wallet
                    </button>
                  </div>
                ) : (
                  <div className="p-8 grid grid-cols-1 md:grid-cols-12 gap-6 items-center">

                    {/* LEFT */}

                    <div className="md:col-span-6 space-y-4">

                      {imageUrl && (
                        <div
                          className="h-48 w-full rounded-2xl overflow-hidden border shadow-sm"
                          style={{
                            borderColor:
                              'var(--border-color)',
                          }}
                        >
                          <img
                            src={imageUrl}
                            alt={title}
                            className="h-full w-full object-cover"
                          />
                        </div>
                      )}

                      <div className="space-y-1">
                        <h2 className="text-lg font-black">
                          {title}
                        </h2>

                        <p
                          className="text-xs"
                          style={{
                            color:
                              'var(--text-muted)',
                          }}
                        >
                          {description}
                        </p>
                      </div>
                    </div>

                    {/* RIGHT */}

                    <div
                      className="md:col-span-6 rounded-2xl border p-6 space-y-4 shadow-inner"
                      style={{
                        background:
                          'var(--bg-secondary)',
                        borderColor:
                          'var(--border-color)',
                      }}
                    >

                      <div className="flex items-center justify-between">
                        <span
                          className="text-xs font-bold uppercase tracking-wider"
                          style={{
                            color:
                              'var(--text-muted)',
                          }}
                        >
                          Total
                        </span>

                        <span
                          className="text-2xl font-black"
                          style={{
                            color:
                              brandColor,
                          }}
                        >
                          $
                          {activeCheckoutAmount.toFixed(
                            2
                          )}{' '}
                          USD
                        </span>
                      </div>

                      <div className="space-y-1">
                        <label
                          className="text-[11px] font-bold uppercase tracking-wider"
                          style={{
                            color:
                              'var(--text-muted)',
                          }}
                        >
                          Select Token
                        </label>

                        <div className="grid grid-cols-3 gap-1.5">
                          {supportedCurrencies.map(
                            (currency) => (
                              <button
                                key={currency}
                                type="button"
                                onClick={(e) => {
                                  e.preventDefault();

                                  setSelectedCurrency(
                                    currency
                                  );
                                }}
                                className={`py-2.5 rounded-xl border text-xs font-bold transition ${selectedCurrency ===
                                  currency
                                  ? 'shadow-md'
                                  : ''
                                  }`}
                                style={{
                                  backgroundColor:
                                    selectedCurrency ===
                                      currency
                                      ? `${brandColor}20`
                                      : 'var(--bg-primary)',

                                  borderColor:
                                    selectedCurrency ===
                                      currency
                                      ? brandColor
                                      : 'var(--border-color)',

                                  color:
                                    selectedCurrency ===
                                      currency
                                      ? brandColor
                                      : 'var(--text-secondary)',
                                }}
                              >
                                {currency}
                              </button>
                            )
                          )}
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={
                          handleSimulatePayClick
                        }
                        className="w-full py-3.5 rounded-xl text-white font-black text-xs shadow-lg transition hover:opacity-95"
                        style={{
                          backgroundColor:
                            brandColor,
                        }}
                      >
                        {continueButtonText ||
                          'Pay Now'}{' '}
                        ($
                        {activeCheckoutAmount.toFixed(
                          2
                        )}{' '}
                        {selectedCurrency})
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
