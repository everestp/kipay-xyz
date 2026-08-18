import { Card, NetworkBadge } from '@/components/ui/Badges';
import { Button } from '@/components/ui/Button';
import { QRCode } from '@/components/ui/QRCode';
import { useToast } from '@/lib/toast';
import {
  formatCrypto,
  formatUSD,
  generateTxHash,
  generateWalletAddress,
  NETWORK_CURRENCY_MAP,
  truncateAddress,
} from '@/lib/utils';
import type { SupportedCurrency, SupportedNetwork } from '@/types';
import {
  AlertTriangle,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  Code2,
  Copy,
  ExternalLink,
  FileCode2,
  Globe,
  Info,
  KeyRound,
  Layers3,
  Loader2,
  Play,
  Rocket,
  Server,
  Settings,
  ShieldCheck,
  Terminal,
  TreePine,
  Webhook,
  X,
  Zap,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';

interface SdkDemoViewProps {
  navigate: (to: string) => void;
}

type WidgetState = 'PENDING' | 'DETECTED' | 'CONFIRMED';

type DocTab =
  | 'quickstart'
  | 'javascript'
  | 'react'
  | 'nextjs'
  | 'api'
  | 'callbacks';

const CRYPTO_RATES: Record<SupportedCurrency, number> = {
  USDT: 1,
  USDC: 1,
  POL: 0.176,
  ETH: 2500,
};

const SDK_URL = 'https://cdn.kipay.xyz/checkout.js';

export function SdkDemoView({ navigate }: SdkDemoViewProps) {
  const { showToast } = useToast();

  const [widgetOpen, setWidgetOpen] = useState(false);
  const [widgetState, setWidgetState] =
    useState<WidgetState>('PENDING');
  const [simulating, setSimulating] = useState(false);

  const [activeTab, setActiveTab] =
    useState<DocTab>('quickstart');

  const [openSections, setOpenSections] = useState<
    Record<string, boolean>
  >({
    quickstart: true,
    install: true,
    invoice: true,
    checkout: true,
  });

  // Demo configuration
  const [apiKey, setApiKey] = useState(
    'cp_live_9x8f3k7d2a1b...',
  );

  const [invoiceId, setInvoiceId] =
    useState('inv_demo_a1b2c3');

  const [amount, setAmount] = useState('49.99');

  const [network, setNetwork] =
    useState<SupportedNetwork>('polygon');

  const [currency, setCurrency] =
    useState<SupportedCurrency>('USDT');

  const [onSuccessCode, setOnSuccessCode] = useState(
    'console.log("Payment successful!", response);',
  );

  const [onDismissCode, setOnDismissCode] = useState(
    'console.log("Checkout dismissed");',
  );

  // Generated checkout data
  const [depositAddress, setDepositAddress] =
    useState('');

  const [qrData, setQrData] = useState('');

  const [timeLeft, setTimeLeft] = useState(900);

  const [txHash, setTxHash] = useState('');

  const [copied, setCopied] = useState(false);

  const [copiedBlock, setCopiedBlock] =
    useState<string | null>(null);

  const availableCurrencies =
    NETWORK_CURRENCY_MAP[network];

  const usdAmount = parseFloat(amount) || 0;

  const cryptoAmount =
    usdAmount / CRYPTO_RATES[currency];

  const minutes = Math.floor(timeLeft / 60);

  const seconds = timeLeft % 60;

  const timeStr = `${minutes}:${seconds
    .toString()
    .padStart(2, '0')}`;

  const handleNetworkChange = (
    nextNetwork: SupportedNetwork,
  ) => {
    setNetwork(nextNetwork);

    const currencies =
      NETWORK_CURRENCY_MAP[nextNetwork];

    if (!currencies.includes(currency)) {
      setCurrency(currencies[0]);
    }
  };

  const generateInvoiceData = useCallback(() => {
    const address =
      generateWalletAddress(network);

    const qr = `${network}:${address}?amount=${cryptoAmount}&token=${currency}`;

    setDepositAddress(address);
    setQrData(qr);
    setTimeLeft(900);
    setWidgetState('PENDING');
    setTxHash('');
  }, [
    network,
    currency,
    cryptoAmount,
  ]);

  useEffect(() => {
    if (widgetOpen) {
      generateInvoiceData();
    }
  }, [widgetOpen, generateInvoiceData]);

  useEffect(() => {
    if (
      !widgetOpen ||
      widgetState === 'CONFIRMED'
    ) {
      return;
    }

    const interval = setInterval(() => {
      setTimeLeft((current) => {
        if (current <= 1) {
          setWidgetOpen(false);
          return 0;
        }

        return current - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [widgetOpen, widgetState]);

  const handleSimulate = async () => {
    if (
      simulating ||
      widgetState !== 'PENDING'
    ) {
      return;
    }

    setSimulating(true);

    setWidgetState('DETECTED');

    await delay(1500);

    setWidgetState('CONFIRMED');

    const hash = generateTxHash();

    setTxHash(hash);

    setSimulating(false);

    await delay(2500);

    setWidgetOpen(false);

    showToast(
      `Payment confirmed — txHash: ${truncateAddress(
        hash,
        8,
      )}`,
      'success',
    );
  };

  const handleCopyAddress = () => {
    navigator.clipboard.writeText(
      depositAddress,
    );

    setCopied(true);

    setTimeout(
      () => setCopied(false),
      2000,
    );
  };

  const handleCopy = (
    id: string,
    value: string,
  ) => {
    navigator.clipboard.writeText(value);

    setCopiedBlock(id);

    setTimeout(
      () => setCopiedBlock(null),
      1800,
    );
  };

  const toggleSection = (id: string) => {
    setOpenSections((current) => ({
      ...current,
      [id]: !current[id],
    }));
  };

  const generatedCode = useMemo(
    () =>
      generateCode(
        apiKey,
        invoiceId,
        onSuccessCode,
        onDismissCode,
      ),
    [
      apiKey,
      invoiceId,
      onSuccessCode,
      onDismissCode,
    ],
  );

  const tabItems: {
    id: DocTab;
    label: string;
    icon: React.ComponentType<{
      className?: string;
    }>;
  }[] = [
      {
        id: 'quickstart',
        label: 'Quick Start',
        icon: Rocket,
      },
      {
        id: 'javascript',
        label: 'JavaScript',
        icon: Code2,
      },
      {
        id: 'react',
        label: 'React',
        icon: Layers3,
      },
      {
        id: 'nextjs',
        label: 'Next.js',
        icon: Globe,
      },
      {
        id: 'api',
        label: 'API Reference',
        icon: Server,
      },
      {
        id: 'callbacks',
        label: 'Callbacks',
        icon: Webhook,
      },
    ];

  return (
    <div className="min-h-full animate-fade-in pb-12">
      {/* Hero */}
      <div
        className="relative mb-6 overflow-hidden rounded-2xl border p-6 md:p-8"
        style={{
          borderColor: 'var(--border-color)',
          background:
            'linear-gradient(135deg, var(--bg-secondary), var(--bg-tertiary))',
        }}
      >
        <div className="pointer-events-none absolute -right-24 -top-24 h-64 w-64 rounded-full bg-brand-500/10 blur-3xl" />

        <div className="pointer-events-none absolute -bottom-32 left-1/3 h-64 w-64 rounded-full bg-brand-400/5 blur-3xl" />

        <div className="relative">
          <div className="mb-4 flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-500/10">
              <BookOpen className="h-5 w-5 text-brand-500" />
            </div>

            <span className="rounded-full border border-brand-500/20 bg-brand-500/10 px-2.5 py-1 text-xs font-semibold text-brand-500">
              Developer SDK
            </span>
          </div>

          <h1
            className="text-3xl font-bold tracking-tight md:text-4xl"
            style={{
              color: 'var(--text-primary)',
            }}
          >
            Integrate Kipay Checkout
          </h1>

          <p
            className="mt-3 max-w-2xl text-sm leading-6 md:text-base"
            style={{
              color: 'var(--text-secondary)',
            }}
          >
            Add crypto payments to your e-commerce
            application with a lightweight checkout
            SDK. Create an invoice on your backend,
            then open Kipay Checkout from your
            storefront.
          </p>

          <div className="mt-6 flex flex-wrap gap-3">
            <button
              onClick={() =>
                setActiveTab('quickstart')
              }
              className="group flex items-center gap-2 rounded-xl bg-brand-500 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-brand-500/20 transition-all hover:-translate-y-0.5 hover:bg-brand-600"
            >
              <Rocket className="h-4 w-4" />
              Start Integration
              <ChevronRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            </button>

            <button
              onClick={() =>
                setWidgetOpen(true)
              }
              className="flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold transition-all hover:bg-brand-500/5"
              style={{
                borderColor:
                  'var(--border-color)',
                color: 'var(--text-primary)',
              }}
            >
              <Play className="h-4 w-4" />
              Live Checkout Demo
            </button>
          </div>
        </div>
      </div>

      {/* Security notice */}
      <div
        className="mb-6 flex gap-3 rounded-xl border p-4"
        style={{
          borderColor:
            'rgba(245, 158, 11, 0.25)',
          background:
            'rgba(245, 158, 11, 0.06)',
        }}
      >
        <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-amber-500" />

        <div>
          <p
            className="text-sm font-semibold"
            style={{
              color: 'var(--text-primary)',
            }}
          >
            Keep your API key on your server
          </p>

          <p
            className="mt-1 text-xs leading-5"
            style={{
              color: 'var(--text-secondary)',
            }}
          >
            Never place your secret Kipay API key
            inside browser JavaScript, React components,
            mobile applications, or public repositories.
            Your backend should create the invoice and
            your frontend should only use the resulting
            invoice identifier.
          </p>
        </div>
      </div>

      {/* Navigation */}
      <div
        className="mb-6 overflow-x-auto rounded-xl border p-1.5 scrollbar-thin"
        style={{
          borderColor: 'var(--border-color)',
          background: 'var(--bg-secondary)',
        }}
      >
        <div className="flex min-w-max gap-1">
          {tabItems.map((tab) => {
            const Icon = tab.icon;
            const active =
              activeTab === tab.id;

            return (
              <button
                key={tab.id}
                onClick={() =>
                  setActiveTab(tab.id)
                }
                className={`relative flex items-center gap-2 rounded-lg px-3.5 py-2.5 text-xs font-semibold transition-all ${active
                    ? 'bg-brand-500 text-white shadow-sm'
                    : ''
                  }`}
                style={
                  !active
                    ? {
                      color:
                        'var(--text-secondary)',
                    }
                    : undefined
                }
              >
                <Icon className="h-4 w-4" />
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Documentation */}
      {activeTab === 'quickstart' && (
        <QuickStartDocs
          openSections={openSections}
          toggleSection={toggleSection}
          handleCopy={handleCopy}
          copiedBlock={copiedBlock}
          apiKey={apiKey}
          invoiceId={invoiceId}
          generatedCode={generatedCode}
          navigate={navigate}
        />
      )}

      {activeTab === 'javascript' && (
        <JavaScriptDocs
          handleCopy={handleCopy}
          copiedBlock={copiedBlock}
        />
      )}

      {activeTab === 'react' && (
        <ReactDocs
          handleCopy={handleCopy}
          copiedBlock={copiedBlock}
        />
      )}

      {activeTab === 'nextjs' && (
        <NextDocs
          handleCopy={handleCopy}
          copiedBlock={copiedBlock}
        />
      )}

      {activeTab === 'api' && (
        <ApiReferenceDocs
          handleCopy={handleCopy}
          copiedBlock={copiedBlock}
        />
      )}

      {activeTab === 'callbacks' && (
        <CallbacksDocs
          handleCopy={handleCopy}
          copiedBlock={copiedBlock}
        />
      )}

      {/* Interactive Playground */}
      <div className="mt-8">
        <div className="mb-4">
          <div className="flex items-center gap-2">
            <div className="h-7 w-1 rounded-full bg-brand-500" />

            <h2
              className="text-lg font-bold"
              style={{
                color: 'var(--text-primary)',
              }}
            >
              Interactive Checkout Playground
            </h2>
          </div>

          <p
            className="mt-1 text-sm"
            style={{
              color: 'var(--text-secondary)',
            }}
          >
            Configure a test checkout and see exactly
            what your customers will experience.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          {/* Configuration */}
          <Card className="p-5">
            <div className="mb-5 flex items-center gap-2">
              <Settings className="h-5 w-5 text-brand-500" />

              <div>
                <h2
                  className="text-sm font-semibold"
                  style={{
                    color:
                      'var(--text-primary)',
                  }}
                >
                  Checkout Configuration
                </h2>

                <p
                  className="text-xs"
                  style={{
                    color:
                      'var(--text-muted)',
                  }}
                >
                  Change values and launch the
                  simulated checkout.
                </p>
              </div>
            </div>

            <div className="space-y-4">
              <ConfigInput
                label="API Key"
                value={apiKey}
                onChange={setApiKey}
                mono
              />

              <ConfigInput
                label="Invoice ID"
                value={invoiceId}
                onChange={setInvoiceId}
                mono
              />

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label
                    className="mb-1.5 block text-xs font-medium"
                    style={{
                      color:
                        'var(--text-secondary)',
                    }}
                  >
                    Amount (USD)
                  </label>

                  <div className="relative">
                    <span
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-sm"
                      style={{
                        color:
                          'var(--text-muted)',
                      }}
                    >
                      $
                    </span>

                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={amount}
                      onChange={(e) =>
                        setAmount(e.target.value)
                      }
                      className="w-full rounded-lg border py-2.5 pl-7 pr-3 text-sm outline-none transition-all focus:border-brand-500 focus:ring-2 focus:ring-brand-500/10"
                      style={{
                        borderColor:
                          'var(--border-color)',
                        background:
                          'var(--bg-tertiary)',
                        color:
                          'var(--text-primary)',
                      }}
                    />
                  </div>
                </div>

                <div>
                  <label
                    className="mb-1.5 block text-xs font-medium"
                    style={{
                      color:
                        'var(--text-secondary)',
                    }}
                  >
                    Network
                  </label>

                  <div className="grid grid-cols-3 gap-1">
                    {(
                      [
                        'polygon',
                        'solana',
                        'ethereum',
                      ] as SupportedNetwork[]
                    ).map((item) => {
                      const active =
                        network === item;

                      return (
                        <button
                          key={item}
                          onClick={() =>
                            handleNetworkChange(
                              item,
                            )
                          }
                          className={`rounded-lg border py-2 text-xs font-semibold capitalize transition-all ${active
                              ? 'border-brand-500 bg-brand-500/10 text-brand-500'
                              : ''
                            }`}
                          style={
                            !active
                              ? {
                                borderColor:
                                  'var(--border-color)',
                                color:
                                  'var(--text-secondary)',
                                background:
                                  'var(--bg-tertiary)',
                              }
                              : undefined
                          }
                        >
                          {item.slice(0, 3)}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div>
                <label
                  className="mb-1.5 block text-xs font-medium"
                  style={{
                    color:
                      'var(--text-secondary)',
                  }}
                >
                  Currency
                </label>

                <div className="grid grid-cols-3 gap-2">
                  {availableCurrencies.map(
                    (item) => {
                      const active =
                        currency === item;

                      return (
                        <button
                          key={item}
                          onClick={() =>
                            setCurrency(item)
                          }
                          className={`rounded-lg border py-2.5 text-xs font-semibold transition-all ${active
                              ? 'border-brand-500 bg-brand-500/10 text-brand-500'
                              : ''
                            }`}
                          style={
                            !active
                              ? {
                                borderColor:
                                  'var(--border-color)',
                                color:
                                  'var(--text-secondary)',
                                background:
                                  'var(--bg-tertiary)',
                              }
                              : undefined
                          }
                        >
                          {item}
                        </button>
                      );
                    },
                  )}
                </div>
              </div>

              <CodeEditor
                label="onSuccess"
                value={onSuccessCode}
                onChange={setOnSuccessCode}
              />

              <CodeEditor
                label="onDismiss"
                value={onDismissCode}
                onChange={setOnDismissCode}
              />
            </div>

            <Button
              onClick={() =>
                setWidgetOpen(true)
              }
              className="mt-5 w-full"
              size="lg"
            >
              <Play className="h-4 w-4" />
              Launch Checkout Widget
            </Button>
          </Card>

          {/* Code */}
          <div className="space-y-4">
            <Card className="overflow-hidden">
              <div
                className="flex items-center justify-between border-b px-4 py-3"
                style={{
                  borderColor:
                    'var(--border-color)',
                  background:
                    'var(--bg-tertiary)',
                }}
              >
                <div className="flex items-center gap-2">
                  <FileCode2 className="h-4 w-4 text-brand-500" />

                  <span
                    className="font-mono text-xs"
                    style={{
                      color:
                        'var(--text-secondary)',
                    }}
                  >
                    checkout.html
                  </span>
                </div>

                <CopyButton
                  copied={
                    copiedBlock ===
                    'playground'
                  }
                  onClick={() =>
                    handleCopy(
                      'playground',
                      generatedCode,
                    )
                  }
                />
              </div>

              <pre
                className="max-h-[420px] overflow-auto p-5 font-mono text-xs leading-6 scrollbar-thin"
                style={{
                  background:
                    'var(--bg-tertiary)',
                  color:
                    'var(--text-primary)',
                }}
              >
                {generatedCode}
              </pre>
            </Card>

            <Card className="p-5">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h3
                    className="text-sm font-semibold"
                    style={{
                      color:
                        'var(--text-primary)',
                    }}
                  >
                    Payment Lifecycle
                  </h3>

                  <p
                    className="mt-1 text-xs"
                    style={{
                      color:
                        'var(--text-muted)',
                    }}
                  >
                    What happens after checkout opens.
                  </p>
                </div>

                <Zap className="h-5 w-5 text-brand-500" />
              </div>

              <div className="space-y-3">
                <LifecycleStep
                  number="01"
                  title="Checkout opened"
                  description="Kipay loads the invoice and displays the amount and payment address."
                  active
                />

                <LifecycleStep
                  number="02"
                  title="Payment detected"
                  description="The checkout detects an incoming blockchain transaction."
                  active
                />

                <LifecycleStep
                  number="03"
                  title="Payment confirmed"
                  description="The transaction is verified and the success callback is triggered."
                  active
                />

                <LifecycleStep
                  number="04"
                  title="Merchant continues"
                  description="Your application can update the order, show confirmation, or redirect the customer."
                  active={false}
                />
              </div>
            </Card>
          </div>
        </div>
      </div>

      {/* Widget */}
      {widgetOpen && (
        <CheckoutWidget
          widgetState={widgetState}
          timeStr={timeStr}
          timeLeft={timeLeft}
          amount={usdAmount}
          cryptoAmount={cryptoAmount}
          currency={currency}
          network={network}
          depositAddress={depositAddress}
          qrData={qrData}
          txHash={txHash}
          availableCurrencies={
            availableCurrencies
          }
          copied={copied}
          simulating={simulating}
          onClose={() => {
            setWidgetOpen(false);
            setWidgetState('PENDING');
          }}
          onCopy={handleCopyAddress}
          onCurrencyChange={setCurrency}
          onSimulate={handleSimulate}
        />
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Documentation                                                               */
/* -------------------------------------------------------------------------- */

function QuickStartDocs({
  openSections,
  toggleSection,
  handleCopy,
  copiedBlock,
  apiKey,
  invoiceId,
  generatedCode,
  navigate,
}: {
  openSections: Record<string, boolean>;
  toggleSection: (id: string) => void;
  handleCopy: (
    id: string,
    value: string,
  ) => void;
  copiedBlock: string | null;
  apiKey: string;
  invoiceId: string;
  generatedCode: string;
  navigate: (to: string) => void;
}) {
  return (
    <div className="space-y-4 animate-fade-in">
      <DocAccordion
        id="quickstart"
        title="Quick Start"
        description="Get your first Kipay checkout running in minutes."
        icon={Rocket}
        open={openSections.quickstart}
        onToggle={() =>
          toggleSection('quickstart')
        }
      >
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <InfoCard
            number="01"
            title="Create an invoice"
            description="Create the payment invoice from your secure e-commerce backend."
            icon={Server}
          />

          <InfoCard
            number="02"
            title="Load the SDK"
            description="Add checkout.js to your storefront or application."
            icon={Code2}
          />

          <InfoCard
            number="03"
            title="Open checkout"
            description="Pass the invoice ID to Kipay.open() and let your customer pay."
            icon={Play}
          />
        </div>
      </DocAccordion>

      <DocAccordion
        id="install"
        title="1. Install the Kipay SDK"
        description="Add one script to your storefront."
        icon={Code2}
        open={openSections.install}
        onToggle={() =>
          toggleSection('install')
        }
      >
        <CodeBlock
          id="script"
          language="HTML"
          code={`<script src="https://cdn.kipay.xyz/checkout.js"></script>`}
          copied={
            copiedBlock === 'script'
          }
          onCopy={() =>
            handleCopy(
              'script',
              `<script src="https://cdn.kipay.xyz/checkout.js"></script>`,
            )
          }
        />

        <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
          <Tip
            icon={Zap}
            title="No npm dependency"
            text="The browser SDK can be loaded directly from the Kipay CDN."
          />

          <Tip
            icon={ShieldCheck}
            title="Keep secrets server-side"
            text="Never put your private API key into this script or your frontend bundle."
          />
        </div>
      </DocAccordion>

      <DocAccordion
        id="invoice"
        title="2. Create the invoice"
        description="Create the payment request from your backend."
        icon={Server}
        open={openSections.invoice}
        onToggle={() =>
          toggleSection('invoice')
        }
      >
        <p
          className="mb-4 text-sm leading-6"
          style={{
            color: 'var(--text-secondary)',
          }}
        >
          Your e-commerce backend should authenticate
          with Kipay and create an invoice. The backend
          should return the generated invoice identifier
          to your storefront.
        </p>

        <CodeBlock
          id="invoice-curl"
          language="cURL"
          code={`curl https://api.kipay.xyz/api/v1/invoices \\
  -H "Authorization: Bearer ${apiKey}" \\
  -H "Content-Type: application/json" \\
  -d '{
    "amount": 49.99,
    "currency": "USDT",
    "network": "polygon",
    "order_id": "ORDER-1001"
  }'`}
          copied={
            copiedBlock ===
            'invoice-curl'
          }
          onCopy={() =>
            handleCopy(
              'invoice-curl',
              `curl https://api.kipay.xyz/api/v1/invoices \\
  -H "Authorization: Bearer ${apiKey}" \\
  -H "Content-Type: application/json" \\
  -d '{
    "amount": 49.99,
    "currency": "USDT",
    "network": "polygon",
    "order_id": "ORDER-1001"
  }'`,
            )
          }
        />

        <div className="mt-4 rounded-xl border p-4">
          <div className="flex items-start gap-3">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-brand-500" />

            <div>
              <p
                className="text-xs font-semibold"
                style={{
                  color:
                    'var(--text-primary)',
                }}
              >
                Example response
              </p>

              <pre
                className="mt-3 overflow-auto font-mono text-xs leading-6"
                style={{
                  color:
                    'var(--text-secondary)',
                }}
              >
                {`{
  "id": "${invoiceId}",
  "status": "PENDING",
  "amount": 49.99,
  "currency": "USDT",
  "network": "polygon"
}`}
              </pre>
            </div>
          </div>
        </div>
      </DocAccordion>

      <DocAccordion
        id="checkout"
        title="3. Open Kipay Checkout"
        description="Open the checkout after your backend creates the invoice."
        icon={Play}
        open={openSections.checkout}
        onToggle={() =>
          toggleSection('checkout')
        }
      >
        <CodeBlock
          id="quick-open"
          language="JavaScript"
          code={`window.Kipay.open({
  invoiceId: "${invoiceId}",

  onSuccess: (response) => {
    console.log("Payment successful!", response);
  },

  onDismiss: () => {
    console.log("Checkout dismissed");
  }
});`}
          copied={
            copiedBlock ===
            'quick-open'
          }
          onCopy={() =>
            handleCopy(
              'quick-open',
              `window.Kipay.open({
  invoiceId: "${invoiceId}",

  onSuccess: (response) => {
    console.log("Payment successful!", response);
  },

  onDismiss: () => {
    console.log("Checkout dismissed");
  }
});`,
            )
          }
        />

        <div className="mt-5 flex flex-wrap gap-3">
          <Button
            onClick={() =>
              navigate('/sdk-demo')
            }
          >
            <Play className="h-4 w-4" />
            Open Playground
          </Button>
        </div>
      </DocAccordion>

      <Card className="p-5">
        <div className="flex items-start gap-3">
          <KeyRound className="mt-0.5 h-5 w-5 text-brand-500" />

          <div>
            <h3
              className="text-sm font-semibold"
              style={{
                color:
                  'var(--text-primary)',
              }}
            >
              Your integration flow
            </h3>

            <p
              className="mt-1 text-xs leading-5"
              style={{
                color:
                  'var(--text-secondary)',
              }}
            >
              Merchant server → Kipay API → Invoice ID →
              Storefront → Kipay Checkout → Blockchain
              confirmation → Your success handler.
            </p>

            <div className="mt-4">
              <CodeBlock
                id="generated"
                language="HTML"
                code={generatedCode}
                copied={
                  copiedBlock ===
                  'generated'
                }
                onCopy={() =>
                  handleCopy(
                    'generated',
                    generatedCode,
                  )
                }
              />
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
}

function JavaScriptDocs({
  handleCopy,
  copiedBlock,
}: {
  handleCopy: (
    id: string,
    value: string,
  ) => void;
  copiedBlock: string | null;
}) {
  const code = `<!doctype html>
<html>
<head>
  <title>Kipay Checkout</title>
  <script src="https://cdn.kipay.xyz/checkout.js"></script>
</head>

<body>
  <button id="pay-button">
    Pay with Kipay
  </button>

  <script>
    document
      .getElementById("pay-button")
      .addEventListener("click", () => {
        window.Kipay.open({
          invoiceId: "inv_123456",

          onSuccess: (response) => {
            console.log("Payment successful");
            console.log(response);

            // Update your order UI here.
          },

          onDismiss: () => {
            console.log("Customer closed checkout");
          }
        });
      });
  </script>
</body>
</html>`;

  return (
    <DocsShell
      title="JavaScript Integration"
      description="Integrate Kipay into any HTML, JavaScript, Vite, or vanilla web application."
    >
      <CodeBlock
        id="javascript"
        language="HTML"
        code={code}
        copied={
          copiedBlock ===
          'javascript'
        }
        onCopy={() =>
          handleCopy(
            'javascript',
            code,
          )
        }
      />

      <DocsGrid>
        <Tip
          icon={Globe}
          title="Works with any frontend"
          text="The browser SDK does not require React, Next.js, Vue, or another framework."
        />

        <Tip
          icon={Code2}
          title="Simple API"
          text="Load the script and call window.Kipay.open() when your customer wants to pay."
        />
      </DocsGrid>
    </DocsShell>
  );
}

function ReactDocs({
  handleCopy,
  copiedBlock,
}: {
  handleCopy: (
    id: string,
    value: string,
  ) => void;
  copiedBlock: string | null;
}) {
  const code = `import { useEffect } from "react";

export default function CheckoutButton() {
  useEffect(() => {
    const script = document.createElement("script");

    script.src =
      "https://cdn.kipay.xyz/checkout.js";

    script.async = true;

    document.body.appendChild(script);

    return () => {
      document.body.removeChild(script);
    };
  }, []);

  const handleCheckout = () => {
    window.Kipay?.open({
      invoiceId: "inv_123456",

      onSuccess: (response) => {
        console.log("Payment successful", response);
      },

      onDismiss: () => {
        console.log("Checkout dismissed");
      }
    });
  };

  return (
    <button onClick={handleCheckout}>
      Pay with Kipay
    </button>
  );
}`;

  return (
    <DocsShell
      title="React Integration"
      description="Add Kipay Checkout to React applications without adding a package dependency."
    >
      <CodeBlock
        id="react"
        language="TSX"
        code={code}
        copied={
          copiedBlock === 'react'
        }
        onCopy={() =>
          handleCopy(
            'react',
            code,
          )
        }
      />

      <div className="mt-5">
        <Tip
          icon={ShieldCheck}
          title="Recommended architecture"
          text="Create invoices from your backend. Your React component should receive an invoiceId rather than your secret API key."
        />
      </div>
    </DocsShell>
  );
}

function NextDocs({
  handleCopy,
  copiedBlock,
}: {
  handleCopy: (
    id: string,
    value: string,
  ) => void;
  copiedBlock: string | null;
}) {
  const code = `"use client";

import Script from "next/script";

export default function PayButton() {
  const openCheckout = () => {
    window.Kipay?.open({
      invoiceId: "inv_123456",

      onSuccess: (response) => {
        console.log("Payment successful", response);
      },

      onDismiss: () => {
        console.log("Checkout dismissed");
      }
    });
  };

  return (
    <>
      <Script
        src="https://cdn.kipay.xyz/checkout.js"
        strategy="afterInteractive"
      />

      <button onClick={openCheckout}>
        Pay with Kipay
      </button>
    </>
  );
}`;

  return (
    <DocsShell
      title="Next.js Integration"
      description="Use next/script to load the Kipay browser SDK safely after the page becomes interactive."
    >
      <CodeBlock
        id="nextjs"
        language="TSX"
        code={code}
        copied={
          copiedBlock ===
          'nextjs'
        }
        onCopy={() =>
          handleCopy(
            'nextjs',
            code,
          )
        }
      />

      <div className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-2">
        <Tip
          icon={Globe}
          title="Client component"
          text='The checkout must run in the browser, so use "use client" for the component that calls Kipay.'
        />

        <Tip
          icon={ShieldCheck}
          title="Server API calls"
          text="Keep invoice creation inside a Next.js route handler or your backend service."
        />
      </div>
    </DocsShell>
  );
}

function ApiReferenceDocs({
  handleCopy,
  copiedBlock,
}: {
  handleCopy: (
    id: string,
    value: string,
  ) => void;
  copiedBlock: string | null;
}) {
  const request = `POST /api/v1/invoices

Authorization: Bearer <YOUR_API_KEY>
Content-Type: application/json

{
  "amount": 49.99,
  "currency": "USDT",
  "network": "polygon",
  "order_id": "ORDER-1001"
}`;

  const checkout = `window.Kipay.open({
  invoiceId: "inv_123456",

  onSuccess: (response) => {
    // Payment confirmed
  },

  onDismiss: () => {
    // Checkout closed
  }
});`;

  return (
    <DocsShell
      title="API Reference"
      description="Core values used by the Kipay checkout integration."
    >
      <div className="space-y-4">
        <ReferenceCard
          title="Create Invoice"
          method="POST"
          path="/api/v1/invoices"
        >
          <CodeBlock
            id="api-request"
            language="HTTP"
            code={request}
            copied={
              copiedBlock ===
              'api-request'
            }
            onCopy={() =>
              handleCopy(
                'api-request',
                request,
              )
            }
          />
        </ReferenceCard>

        <ReferenceCard
          title="Checkout"
          method="SDK"
          path="window.Kipay.open()"
        >
          <CodeBlock
            id="api-checkout"
            language="JavaScript"
            code={checkout}
            copied={
              copiedBlock ===
              'api-checkout'
            }
            onCopy={() =>
              handleCopy(
                'api-checkout',
                checkout,
              )
            }
          />
        </ReferenceCard>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-3 md:grid-cols-2">
        <FieldReference
          name="invoiceId"
          type="string"
          required
          description="The Kipay invoice identifier returned by your backend."
        />

        <FieldReference
          name="amount"
          type="number"
          required
          description="The amount requested for the invoice."
        />

        <FieldReference
          name="currency"
          type="string"
          required
          description="The cryptocurrency/token configured for the invoice."
        />

        <FieldReference
          name="network"
          type="string"
          required
          description="The blockchain network used by the invoice."
        />

        <FieldReference
          name="onSuccess"
          type="function"
          required={false}
          description="Called after Kipay reports a successful confirmed payment."
        />

        <FieldReference
          name="onDismiss"
          type="function"
          required={false}
          description="Called when the customer closes or dismisses checkout."
        />
      </div>
    </DocsShell>
  );
}

function CallbacksDocs({
  handleCopy,
  copiedBlock,
}: {
  handleCopy: (
    id: string,
    value: string,
  ) => void;
  copiedBlock: string | null;
}) {
  const success = `window.Kipay.open({
  invoiceId: "inv_123456",

  onSuccess: (response) => {
    console.log(response);

    // Example:
    // refresh order status
    // show success screen
    // redirect customer
  }
});`;

  const dismiss = `window.Kipay.open({
  invoiceId: "inv_123456",

  onDismiss: () => {
    console.log("Checkout dismissed");

    // Keep the order pending.
    // Allow the customer to try again.
  }
});`;

  return (
    <DocsShell
      title="Callbacks"
      description="React to checkout completion and customer dismissal."
    >
      <div className="space-y-5">
        <ReferenceCard
          title="onSuccess"
          method="EVENT"
          path="Payment confirmed"
        >
          <p
            className="mb-4 text-sm leading-6"
            style={{
              color:
                'var(--text-secondary)',
            }}
          >
            Use this callback to update the customer
            interface after Kipay reports that payment
            has been confirmed.
          </p>

          <CodeBlock
            id="success-callback"
            language="JavaScript"
            code={success}
            copied={
              copiedBlock ===
              'success-callback'
            }
            onCopy={() =>
              handleCopy(
                'success-callback',
                success,
              )
            }
          />
        </ReferenceCard>

        <ReferenceCard
          title="onDismiss"
          method="EVENT"
          path="Checkout closed"
        >
          <p
            className="mb-4 text-sm leading-6"
            style={{
              color:
                'var(--text-secondary)',
            }}
          >
            Use this callback when the customer closes
            the checkout without completing payment.
          </p>

          <CodeBlock
            id="dismiss-callback"
            language="JavaScript"
            code={dismiss}
            copied={
              copiedBlock ===
              'dismiss-callback'
            }
            onCopy={() =>
              handleCopy(
                'dismiss-callback',
                dismiss,
              )
            }
          />
        </ReferenceCard>
      </div>

      <div className="mt-5">
        <Tip
          icon={AlertTriangle}
          title="Do not trust frontend callbacks for fulfillment"
          text="For high-value orders, your backend should independently verify the invoice/payment status before marking an order as fulfilled."
        />
      </div>
    </DocsShell>
  );
}

/* -------------------------------------------------------------------------- */
/* Checkout Widget                                                             */
/* -------------------------------------------------------------------------- */

function CheckoutWidget({
  widgetState,
  timeStr,
  timeLeft,
  amount,
  cryptoAmount,
  currency,
  network,
  depositAddress,
  qrData,
  txHash,
  availableCurrencies,
  copied,
  simulating,
  onClose,
  onCopy,
  onCurrencyChange,
  onSimulate,
}: {
  widgetState: WidgetState;
  timeStr: string;
  timeLeft: number;
  amount: number;
  cryptoAmount: number;
  currency: SupportedCurrency;
  network: SupportedNetwork;
  depositAddress: string;
  qrData: string;
  txHash: string;
  availableCurrencies: SupportedCurrency[];
  copied: boolean;
  simulating: boolean;
  onClose: () => void;
  onCopy: () => void;
  onCurrencyChange: (
    currency: SupportedCurrency,
  ) => void;
  onSimulate: () => void;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 animate-fade-in">
      <div
        className="absolute inset-0 bg-black/70 backdrop-blur-md"
        onClick={onClose}
      />

      <div
        className="relative w-full max-w-md overflow-hidden rounded-2xl border shadow-2xl animate-scale-in"
        style={{
          borderColor:
            'var(--border-color)',
          background:
            'var(--bg-secondary)',
        }}
      >
        <div
          className="h-1 w-full bg-gradient-to-r from-brand-400 via-brand-500 to-brand-600"
        />

        <div
          className="flex items-center justify-between border-b px-6 py-4"
          style={{
            borderColor:
              'var(--border-color)',
          }}
        >
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-brand-400 to-brand-600 shadow-lg shadow-brand-500/20">
              <TreePine className="h-4 w-4 text-white" />
            </div>

            <div>
              <p
                className="text-sm font-bold"
                style={{
                  color:
                    'var(--text-primary)',
                }}
              >
                Kipay Checkout
              </p>

              <p
                className="text-[10px]"
                style={{
                  color:
                    'var(--text-muted)',
                }}
              >
                Secure crypto payment
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {widgetState !==
              'CONFIRMED' && (
                <div
                  className="flex items-center gap-1.5 text-sm font-semibold"
                  style={{
                    color:
                      timeLeft < 120
                        ? '#f43f5e'
                        : 'var(--text-secondary)',
                  }}
                >
                  <Clock className="h-3.5 w-3.5" />
                  {timeStr}
                </div>
              )}

            <button
              onClick={onClose}
              className="rounded-lg p-1.5 transition-colors hover:bg-brand-500/10"
              style={{
                color:
                  'var(--text-muted)',
              }}
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="p-6">
          {widgetState ===
            'CONFIRMED' ? (
            <div className="flex flex-col items-center py-7 animate-fade-in">
              <div className="relative flex h-20 w-20 items-center justify-center rounded-full bg-emerald-500/10">
                <div className="absolute inset-0 animate-ping rounded-full bg-emerald-500/5" />

                <CheckCircle2 className="relative h-11 w-11 text-emerald-500" />
              </div>

              <h3
                className="mt-5 text-xl font-bold"
                style={{
                  color:
                    'var(--text-primary)',
                }}
              >
                Payment Confirmed
              </h3>

              <p
                className="mt-1 text-sm"
                style={{
                  color:
                    'var(--text-secondary)',
                }}
              >
                {formatCrypto(
                  cryptoAmount,
                  currency,
                )}{' '}
                received on {network}
              </p>

              <div
                className="mt-5 w-full rounded-xl border p-4"
                style={{
                  borderColor:
                    'var(--border-color)',
                  background:
                    'var(--bg-tertiary)',
                }}
              >
                <div className="flex items-center justify-between">
                  <span
                    className="text-xs"
                    style={{
                      color:
                        'var(--text-secondary)',
                    }}
                  >
                    Transaction Hash
                  </span>

                  <code
                    className="font-mono text-xs"
                    style={{
                      color:
                        'var(--text-primary)',
                    }}
                  >
                    {truncateAddress(
                      txHash,
                      8,
                    )}
                  </code>
                </div>
              </div>

              <div className="mt-5 flex items-center gap-2 text-xs text-emerald-500">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Success callback triggered
              </div>
            </div>
          ) : (
            <>
              <div className="text-center">
                <p
                  className="text-xs font-medium uppercase tracking-wider"
                  style={{
                    color:
                      'var(--text-muted)',
                  }}
                >
                  Amount Due
                </p>

                <p
                  className="mt-1 text-4xl font-bold tracking-tight"
                  style={{
                    color:
                      'var(--text-primary)',
                  }}
                >
                  {formatUSD(amount)}
                </p>

                <div className="mt-2 flex items-center justify-center gap-2">
                  <span
                    className="text-sm"
                    style={{
                      color:
                        'var(--text-secondary)',
                    }}
                  >
                    {formatCrypto(
                      cryptoAmount,
                      currency,
                    )}
                  </span>

                  <NetworkBadge
                    network={network}
                  />
                </div>
              </div>

              <div className="mt-5 flex justify-center">
                <WidgetStatusPill
                  state={widgetState}
                />
              </div>

              <div className="mt-6 flex flex-col items-center">
                <div className="relative rounded-2xl border p-3 shadow-sm">
                  <QRCode
                    data={qrData}
                    size={180}
                  />

                  {widgetState ===
                    'DETECTED' && (
                      <div className="absolute inset-0 flex items-center justify-center rounded-2xl bg-sky-500/10 backdrop-blur-[2px]">
                        <div className="flex flex-col items-center gap-2 rounded-xl bg-white/90 px-4 py-3 shadow-xl">
                          <Loader2 className="h-7 w-7 animate-spin text-sky-500" />

                          <span className="text-xs font-bold text-sky-600">
                            Payment Detected
                          </span>
                        </div>
                      </div>
                    )}
                </div>

                <p
                  className="mt-3 text-xs"
                  style={{
                    color:
                      'var(--text-secondary)',
                  }}
                >
                  Scan with your crypto wallet
                </p>
              </div>

              <div className="mt-5">
                <label
                  className="mb-1.5 block text-xs font-medium"
                  style={{
                    color:
                      'var(--text-secondary)',
                  }}
                >
                  Send manually to
                </label>

                <div
                  className="flex items-center gap-2 rounded-xl border p-3"
                  style={{
                    borderColor:
                      'var(--border-color)',
                    background:
                      'var(--bg-tertiary)',
                  }}
                >
                  <code
                    className="flex-1 overflow-x-auto whitespace-nowrap font-mono text-[11px] scrollbar-thin"
                    style={{
                      color:
                        'var(--text-primary)',
                    }}
                  >
                    {depositAddress}
                  </code>

                  <button
                    onClick={onCopy}
                    className="shrink-0 rounded-lg p-2 transition-colors hover:bg-brand-500/10"
                    style={{
                      color:
                        'var(--text-muted)',
                    }}
                  >
                    {copied ? (
                      <Check className="h-4 w-4 text-emerald-500" />
                    ) : (
                      <Copy className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>

              <div className="mt-4 flex items-center justify-center gap-2">
                {availableCurrencies.map(
                  (item) => {
                    const active =
                      currency === item;

                    return (
                      <button
                        key={item}
                        onClick={() =>
                          onCurrencyChange(
                            item,
                          )
                        }
                        className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-all ${active
                            ? 'border-brand-500 bg-brand-500/10 text-brand-500'
                            : ''
                          }`}
                        style={
                          !active
                            ? {
                              borderColor:
                                'var(--border-color)',
                              color:
                                'var(--text-secondary)',
                              background:
                                'var(--bg-tertiary)',
                            }
                            : undefined
                        }
                      >
                        {item}
                      </button>
                    );
                  },
                )}
              </div>

              <button
                onClick={onSimulate}
                disabled={
                  simulating ||
                  widgetState !==
                  'PENDING'
                }
                className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-brand-500 py-3 text-sm font-bold text-white shadow-lg shadow-brand-500/20 transition-all hover:-translate-y-0.5 hover:bg-brand-600 disabled:cursor-not-allowed disabled:opacity-50"
              >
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
              </button>

              <div className="mt-4 flex items-center justify-center gap-1.5 text-[10px]">
                <ShieldCheck className="h-3 w-3 text-emerald-500" />

                <span
                  style={{
                    color:
                      'var(--text-muted)',
                  }}
                >
                  Secure Kipay payment simulation
                </span>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* UI Components                                                               */
/* -------------------------------------------------------------------------- */

function DocsShell({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <div className="animate-fade-in">
      <Card className="p-5 md:p-6">
        <div className="mb-6">
          <h2
            className="text-xl font-bold"
            style={{
              color:
                'var(--text-primary)',
            }}
          >
            {title}
          </h2>

          <p
            className="mt-1.5 text-sm leading-6"
            style={{
              color:
                'var(--text-secondary)',
            }}
          >
            {description}
          </p>
        </div>

        {children}
      </Card>
    </div>
  );
}

function DocsGrid({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-2">
      {children}
    </div>
  );
}

function DocAccordion({
  id,
  title,
  description,
  icon: Icon,
  open,
  onToggle,
  children,
}: {
  id: string;
  title: string;
  description: string;
  icon: React.ComponentType<{
    className?: string;
  }>;
  open: boolean;
  onToggle: () => void;
  children: React.ReactNode;
}) {
  return (
    <Card
      className={`overflow-hidden transition-all duration-300 ${open
          ? 'shadow-sm'
          : ''
        }`}
    >
      <button
        onClick={onToggle}
        className="flex w-full items-center justify-between p-5 text-left transition-colors hover:bg-brand-500/[0.03]"
      >
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-500/10">
            <Icon className="h-4 w-4 text-brand-500" />
          </div>

          <div>
            <h2
              className="text-sm font-bold"
              style={{
                color:
                  'var(--text-primary)',
              }}
            >
              {title}
            </h2>

            <p
              className="mt-0.5 text-xs"
              style={{
                color:
                  'var(--text-muted)',
              }}
            >
              {description}
            </p>
          </div>
        </div>

        <ChevronDown
          className={`h-4 w-4 transition-transform duration-300 ${open
              ? 'rotate-180'
              : ''
            }`}
          style={{
            color:
              'var(--text-muted)',
          }}
        />
      </button>

      <div
        className={`grid transition-all duration-300 ${open
            ? 'grid-rows-[1fr]'
            : 'grid-rows-[0fr]'
          }`}
      >
        <div className="overflow-hidden">
          <div
            className="border-t p-5"
            style={{
              borderColor:
                'var(--border-color)',
            }}
          >
            {children}
          </div>
        </div>
      </div>
    </Card>
  );
}

function CodeBlock({
  id,
  language,
  code,
  copied,
  onCopy,
}: {
  id: string;
  language: string;
  code: string;
  copied: boolean;
  onCopy: () => void;
}) {
  return (
    <div
      className="overflow-hidden rounded-xl border"
      style={{
        borderColor:
          'var(--border-color)',
      }}
    >
      <div
        className="flex items-center justify-between border-b px-3 py-2"
        style={{
          borderColor:
            'var(--border-color)',
          background:
            'var(--bg-tertiary)',
        }}
      >
        <div className="flex items-center gap-2">
          <Terminal
            className="h-3.5 w-3.5"
            style={{
              color:
                'var(--text-muted)',
            }}
          />

          <span
            className="font-mono text-[10px] font-semibold uppercase tracking-wider"
            style={{
              color:
                'var(--text-muted)',
            }}
          >
            {language}
          </span>
        </div>

        <button
          onClick={onCopy}
          className="flex items-center gap-1.5 rounded-md px-2 py-1 text-[10px] font-semibold text-brand-500 transition-colors hover:bg-brand-500/10"
        >
          {copied ? (
            <>
              <Check className="h-3 w-3" />
              Copied
            </>
          ) : (
            <>
              <Copy className="h-3 w-3" />
              Copy
            </>
          )}
        </button>
      </div>

      <pre
        className="overflow-x-auto p-4 font-mono text-xs leading-6 scrollbar-thin"
        style={{
          background:
            'var(--bg-tertiary)',
          color:
            'var(--text-primary)',
        }}
      >
        {code}
      </pre>
    </div>
  );
}

function CopyButton({
  copied,
  onClick,
}: {
  copied: boolean;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className="flex items-center gap-1.5 text-xs font-semibold text-brand-500 transition-colors hover:text-brand-600"
    >
      {copied ? (
        <>
          <Check className="h-3.5 w-3.5" />
          Copied
        </>
      ) : (
        <>
          <Copy className="h-3.5 w-3.5" />
          Copy
        </>
      )}
    </button>
  );
}

function ConfigInput({
  label,
  value,
  onChange,
  mono = false,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  mono?: boolean;
}) {
  return (
    <div>
      <label
        className="mb-1.5 block text-xs font-medium"
        style={{
          color:
            'var(--text-secondary)',
        }}
      >
        {label}
      </label>

      <input
        type="text"
        value={value}
        onChange={(e) =>
          onChange(e.target.value)
        }
        className={`w-full rounded-lg border px-3 py-2.5 text-xs outline-none transition-all focus:border-brand-500 focus:ring-2 focus:ring-brand-500/10 ${mono
            ? 'font-mono'
            : ''
          }`}
        style={{
          borderColor:
            'var(--border-color)',
          background:
            'var(--bg-tertiary)',
          color:
            'var(--text-primary)',
        }}
      />
    </div>
  );
}

function CodeEditor({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <div>
      <label
        className="mb-1.5 block text-xs font-medium"
        style={{
          color:
            'var(--text-secondary)',
        }}
      >
        {label} callback
      </label>

      <textarea
        value={value}
        onChange={(e) =>
          onChange(e.target.value)
        }
        spellCheck={false}
        rows={3}
        className="w-full resize-y rounded-lg border p-3 font-mono text-xs leading-5 outline-none transition-all focus:border-brand-500 focus:ring-2 focus:ring-brand-500/10"
        style={{
          borderColor:
            'var(--border-color)',
          background:
            'var(--bg-tertiary)',
          color:
            'var(--text-primary)',
        }}
      />
    </div>
  );
}

function InfoCard({
  number,
  title,
  description,
  icon: Icon,
}: {
  number: string;
  title: string;
  description: string;
  icon: React.ComponentType<{
    className?: string;
  }>;
}) {
  return (
    <div
      className="group rounded-xl border p-4 transition-all duration-300 hover:-translate-y-0.5 hover:border-brand-500/30"
      style={{
        borderColor:
          'var(--border-color)',
        background:
          'var(--bg-tertiary)',
      }}
    >
      <div className="flex items-center justify-between">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-500/10">
          <Icon className="h-4 w-4 text-brand-500" />
        </div>

        <span className="font-mono text-[10px] font-bold text-brand-500/60">
          {number}
        </span>
      </div>

      <h3
        className="mt-4 text-sm font-bold"
        style={{
          color:
            'var(--text-primary)',
        }}
      >
        {title}
      </h3>

      <p
        className="mt-1.5 text-xs leading-5"
        style={{
          color:
            'var(--text-secondary)',
        }}
      >
        {description}
      </p>
    </div>
  );
}

function Tip({
  icon: Icon,
  title,
  text,
}: {
  icon: React.ComponentType<{
    className?: string;
  }>;
  title: string;
  text: string;
}) {
  return (
    <div
      className="flex gap-3 rounded-xl border p-4"
      style={{
        borderColor:
          'var(--border-color)',
        background:
          'var(--bg-tertiary)',
      }}
    >
      <Icon className="mt-0.5 h-4 w-4 shrink-0 text-brand-500" />

      <div>
        <p
          className="text-xs font-bold"
          style={{
            color:
              'var(--text-primary)',
          }}
        >
          {title}
        </p>

        <p
          className="mt-1 text-xs leading-5"
          style={{
            color:
              'var(--text-secondary)',
          }}
        >
          {text}
        </p>
      </div>
    </div>
  );
}

function LifecycleStep({
  number,
  title,
  description,
  active,
}: {
  number: string;
  title: string;
  description: string;
  active: boolean;
}) {
  return (
    <div className="flex gap-3">
      <div
        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[10px] font-bold ${active
            ? 'bg-brand-500/10 text-brand-500'
            : ''
          }`}
        style={
          !active
            ? {
              background:
                'var(--bg-tertiary)',
              color:
                'var(--text-muted)',
            }
            : undefined
        }
      >
        {number}
      </div>

      <div className="min-w-0">
        <p
          className="text-xs font-bold"
          style={{
            color:
              'var(--text-primary)',
          }}
        >
          {title}
        </p>

        <p
          className="mt-0.5 text-xs leading-5"
          style={{
            color:
              'var(--text-secondary)',
          }}
        >
          {description}
        </p>
      </div>
    </div>
  );
}

function ReferenceCard({
  title,
  method,
  path,
  children,
}: {
  title: string;
  method: string;
  path: string;
  children: React.ReactNode;
}) {
  return (
    <div
      className="rounded-xl border p-4"
      style={{
        borderColor:
          'var(--border-color)',
        background:
          'var(--bg-tertiary)',
      }}
    >
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <span className="rounded-md bg-brand-500/10 px-2 py-1 font-mono text-[10px] font-bold text-brand-500">
          {method}
        </span>

        <span
          className="font-mono text-xs"
          style={{
            color:
              'var(--text-primary)',
          }}
        >
          {path}
        </span>

        <span
          className="text-xs font-semibold"
          style={{
            color:
              'var(--text-secondary)',
          }}
        >
          {title}
        </span>
      </div>

      {children}
    </div>
  );
}

function FieldReference({
  name,
  type,
  required,
  description,
}: {
  name: string;
  type: string;
  required: boolean;
  description: string;
}) {
  return (
    <div
      className="rounded-xl border p-4"
      style={{
        borderColor:
          'var(--border-color)',
        background:
          'var(--bg-tertiary)',
      }}
    >
      <div className="flex items-center gap-2">
        <code className="font-mono text-xs font-bold text-brand-500">
          {name}
        </code>

        <span
          className="font-mono text-[10px]"
          style={{
            color:
              'var(--text-muted)',
          }}
        >
          {type}
        </span>

        {required && (
          <span className="text-[9px] font-bold uppercase text-rose-500">
            required
          </span>
        )}
      </div>

      <p
        className="mt-2 text-xs leading-5"
        style={{
          color:
            'var(--text-secondary)',
        }}
      >
        {description}
      </p>
    </div>
  );
}

function WidgetStatusPill({
  state,
}: {
  state: WidgetState;
}) {
  const config: Record<
    WidgetState,
    {
      bg: string;
      text: string;
      dot: string;
      label: string;
      pulse: boolean;
    }
  > = {
    PENDING: {
      bg: 'bg-amber-500/10',
      text: 'text-amber-500',
      dot: 'bg-amber-500',
      label: 'Awaiting Payment',
      pulse: true,
    },

    DETECTED: {
      bg: 'bg-sky-500/10',
      text: 'text-sky-500',
      dot: 'bg-sky-500',
      label: 'Payment Detected',
      pulse: true,
    },

    CONFIRMED: {
      bg: 'bg-emerald-500/10',
      text: 'text-emerald-500',
      dot: 'bg-emerald-500',
      label: 'Confirmed',
      pulse: false,
    },
  };

  const item = config[state];

  return (
    <span
      className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-bold ${item.bg} ${item.text}`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${item.dot} ${item.pulse
            ? 'animate-pulse'
            : ''
          }`}
      />

      {item.label}
    </span>
  );
}

function generateCode(
  apiKey: string,
  invoiceId: string,
  onSuccess: string,
  onDismiss: string,
): string {
  return `<script src="${SDK_URL}"></script>

<script>
  // The invoice should be created by your backend.
  // Do not expose your secret API key in browser code.

  window.Kipay.open({
    invoiceId: "${invoiceId}",

    onSuccess: (response) => {
      ${onSuccess}
    },

    onDismiss: () => {
      ${onDismiss}
    }
  });
</script>`;
}

function delay(
  ms: number,
): Promise<void> {
  return new Promise((resolve) =>
    setTimeout(resolve, ms),
  );
}
