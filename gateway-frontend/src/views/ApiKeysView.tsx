import { apiKeysApi } from '@/api/apiKeys';
import { Card, StatusBadge } from '@/components/ui/Badges';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { formatDate } from '@/lib/utils';
import type { ApiKey } from '@/types';
import {
  AlertCircle,
  ArrowRight,
  Check,
  ChevronDown,
  Copy,
  ExternalLink,
  KeyRound,
  Lock,
  Plus,
  Server,
  ShieldCheck,
  Trash2,
  Terminal,
  Webhook,
} from 'lucide-react';
import { useEffect, useState } from 'react';

export function ApiKeysView() {
  const [keys, setKeys] = useState<ApiKey[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [creating, setCreating] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    loadKeys();
  }, []);

  async function loadKeys() {
    try {
      setLoading(true);

      const response = await apiKeysApi.getApiKeys();

      setKeys(response.data ?? []);
    } catch (error) {
      console.error('Failed to load API keys:', error);
      setKeys([]);
    } finally {
      setLoading(false);
    }
  }

  async function handleCreate(name: string) {
    try {
      setCreating(true);

      await apiKeysApi.createApiKey({
        name,
      });

      setShowCreate(false);

      await loadKeys();
    } catch (error) {
      console.error('Failed to create API key:', error);
    } finally {
      setCreating(false);
    }
  }

  async function deleteKey(key: ApiKey) {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${key.name}"? This action cannot be undone.`,
    );

    if (!confirmed) {
      return;
    }

    try {
      setDeletingId(key.id);

      await apiKeysApi.deleteApiKey(key.id);

      setKeys((current) =>
        current.filter((item) => item.id !== key.id),
      );
    } catch (error) {
      console.error('Failed to delete API key:', error);
    } finally {
      setDeletingId(null);
    }
  }

  async function copyKey(key: ApiKey) {
    try {
      await navigator.clipboard.writeText(key.key_prefix);

      setCopiedId(key.id);

      setTimeout(() => {
        setCopiedId(null);
      }, 1500);
    } catch (error) {
      console.error('Failed to copy API key:', error);
    }
  }

  return (
    <div className="space-y-6 animate-fade-in">

      {/* =========================================================
          HEADER
      ========================================================== */}

      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <KeyRound
              className="h-6 w-6 text-brand-500"
            />

            <h1
              className="text-2xl font-bold"
              style={{ color: 'var(--text-primary)' }}
            >
              API Keys
            </h1>
          </div>

          <p
            className="mt-1 text-sm"
            style={{ color: 'var(--text-secondary)' }}
          >
            Manage API keys and connect your e-commerce backend
            to Kipay.xyz.
          </p>
        </div>

        <Button
          onClick={() => setShowCreate(true)}
          disabled={creating}
        >
          <Plus className="h-4 w-4" />
          Generate Key
        </Button>
      </div>

      {/* =========================================================
          E-COMMERCE INTEGRATION GUIDE
      ========================================================== */}

      <IntegrationGuide />

      {/* =========================================================
          API KEYS
      ========================================================== */}

      <Card className="overflow-hidden">

        <div
          className="border-b px-6 py-4"
          style={{
            borderColor: 'var(--border-color)',
          }}
        >
          <div className="flex items-center gap-2">
            <KeyRound
              className="h-4 w-4 text-brand-500"
            />

            <h2
              className="text-sm font-semibold"
              style={{
                color: 'var(--text-primary)',
              }}
            >
              Your API Keys
            </h2>
          </div>

          <p
            className="mt-1 text-xs"
            style={{
              color: 'var(--text-secondary)',
            }}
          >
            Use these keys from your server-side application.
          </p>
        </div>

        {loading ? (
          <div className="flex h-64 items-center justify-center">
            <div className="h-8 w-8 animate-spin rounded-full border-2 border-brand-500 border-t-transparent" />
          </div>
        ) : keys.length === 0 ? (
          <div className="flex h-64 flex-col items-center justify-center px-6 text-center">

            <div
              className="flex h-14 w-14 items-center justify-center rounded-2xl"
              style={{
                background: 'var(--bg-tertiary)',
              }}
            >
              <KeyRound
                className="h-7 w-7"
                style={{
                  color: 'var(--text-muted)',
                }}
              />
            </div>

            <p
              className="mt-4 text-sm font-medium"
              style={{
                color: 'var(--text-primary)',
              }}
            >
              No API keys yet
            </p>

            <p
              className="mt-1 max-w-md text-sm"
              style={{
                color: 'var(--text-secondary)',
              }}
            >
              Generate your first API key to start creating
              invoices from your e-commerce backend.
            </p>

            <Button
              className="mt-4"
              onClick={() => setShowCreate(true)}
            >
              <Plus className="h-4 w-4" />
              Generate API Key
            </Button>

          </div>
        ) : (
          <div className="overflow-x-auto scrollbar-thin">

            <table className="w-full">

              <thead>
                <tr
                  className="border-b text-left text-xs uppercase tracking-wider"
                  style={{
                    borderColor: 'var(--border-color)',
                    color: 'var(--text-secondary)',
                  }}
                >
                  <th className="px-6 py-3 font-medium">
                    Name
                  </th>

                  <th className="px-6 py-3 font-medium">
                    API Key
                  </th>

                  <th className="px-6 py-3 font-medium">
                    Status
                  </th>

                  <th className="px-6 py-3 font-medium">
                    Created
                  </th>

                  <th className="px-6 py-3 font-medium text-right">
                    Actions
                  </th>
                </tr>
              </thead>

              <tbody
                className="divide-y"
                style={{
                  borderColor: 'var(--border-color)',
                }}
              >
                {keys.map((key) => (
                  <tr
                    key={key.id}
                    className="group transition-colors hover:bg-brand-500/5"
                  >

                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">

                        <div
                          className="flex h-9 w-9 items-center justify-center rounded-lg"
                          style={{
                            background: 'var(--bg-tertiary)',
                          }}
                        >
                          <KeyRound
                            className="h-4 w-4"
                            style={{
                              color: 'var(--text-muted)',
                            }}
                          />
                        </div>

                        <span
                          className="text-sm font-medium"
                          style={{
                            color: 'var(--text-primary)',
                          }}
                        >
                          {key.name}
                        </span>

                      </div>
                    </td>

                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">

                        <code
                          className="font-mono text-xs"
                          style={{
                            color: 'var(--text-secondary)',
                          }}
                        >
                          {key.key_prefix}
                        </code>

                        <button
                          onClick={() => copyKey(key)}
                          className="flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-brand-500 transition-colors hover:bg-brand-500/10"
                        >
                          {copiedId === key.id ? (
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

                      </div>
                    </td>

                    <td className="px-6 py-4">
                      <StatusBadge
                        status={
                          key.is_active
                            ? 'ACTIVE'
                            : 'REVOKED'
                        }
                        variant="active"
                      />
                    </td>

                    <td className="px-6 py-4">
                      <span
                        className="text-sm"
                        style={{
                          color: 'var(--text-secondary)',
                        }}
                      >
                        {formatDate(key.created_at)}
                      </span>
                    </td>

                    <td className="px-6 py-4">
                      <div className="flex justify-end">

                        <button
                          onClick={() => deleteKey(key)}
                          disabled={deletingId === key.id}
                          className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium text-rose-500 transition-colors hover:bg-rose-500/10 disabled:opacity-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />

                          {deletingId === key.id
                            ? 'Deleting...'
                            : 'Delete'}
                        </button>

                      </div>
                    </td>

                  </tr>
                ))}
              </tbody>

            </table>
          </div>
        )}
      </Card>

      {/* =========================================================
          CREATE KEY MODAL
      ========================================================== */}

      <CreateKeyModal
        open={showCreate}
        onClose={() => setShowCreate(false)}
        onCreate={handleCreate}
        loading={creating}
      />

    </div>
  );
}


/* ================================================================
   INTEGRATION GUIDE
================================================================ */

function IntegrationGuide() {
  const [openStep, setOpenStep] = useState<number | null>(1);
  const [copied, setCopied] = useState<string | null>(null);

  async function copyCode(code: string, id: string) {
    try {
      await navigator.clipboard.writeText(code);

      setCopied(id);

      setTimeout(() => {
        setCopied(null);
      }, 1500);
    } catch (error) {
      console.error('Copy failed:', error);
    }
  }

  function toggleStep(step: number) {
    setOpenStep((current) =>
      current === step ? null : step,
    );
  }

  const steps = [
    {
      number: 1,
      icon: KeyRound,
      title: 'Get your API key',
      description:
        'Generate an API key and keep it on your server.',
      content: (
        <div className="space-y-4">

          <InfoBox>
            Your API key authenticates requests made by your
            e-commerce backend to Kipay.xyz.
          </InfoBox>

          <div className="grid gap-3 sm:grid-cols-2">

            <MiniCard
              icon={Server}
              title="Server-side only"
              text="Use the key from your backend."
            />

            <MiniCard
              icon={Lock}
              title="Keep it secret"
              text="Never expose it in browser code."
            />

          </div>

          <CodeBlock
            code={`# .env

KIPAY_API_KEY=pine_live_your_secret_key`}
            language="Environment"
            id="env"
            copied={copied}
            onCopy={copyCode}
          />

        </div>
      ),
    },

    {
      number: 2,
      icon: Server,
      title: 'Create an invoice',
      description:
        'Create a Kipay invoice when your customer starts checkout.',
      content: (
        <div className="space-y-4">

          <p
            className="text-sm"
            style={{
              color: 'var(--text-secondary)',
            }}
          >
            Your backend should create the invoice using
            your secret API key.
          </p>

          <CodeBlock
            code={`curl https://api.kipay.xyz/api/v1/invoices \\
  -X POST \\
  -H "Authorization: Bearer $KIPAY_API_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{
    "amountUSD": 45.00,
    "currency": "USDT",
    "network": "polygon",
    "redirectUrl": "https://yourstore.com/order/complete"
  }'`}
            language="cURL"
            id="create-invoice"
            copied={copied}
            onCopy={copyCode}
          />

          <InfoBox>
            Store the returned <code>invoiceId</code> in your
            order/payment record.
          </InfoBox>

        </div>
      ),
    },

    {
      number: 3,
      icon: ExternalLink,
      title: 'Open the Kipay checkout',
      description:
        'Redirect your customer to the hosted payment page.',
      content: (
        <div className="space-y-4">

          <p
            className="text-sm"
            style={{
              color: 'var(--text-secondary)',
            }}
          >
            After creating an invoice, the API returns the
            hosted checkout URL.
          </p>

          <CodeBlock
            code={`{
  "invoiceId": "inv_xxxxxxxxx",
  "status": "PENDING",
  "hostedUrl": "https://kipay.xyz/pay/inv_xxxxxxxxx"
}`}
            language="Response"
            id="hosted-response"
            copied={copied}
            onCopy={copyCode}
          />

          <CodeBlock
            code={`// Example

window.location.href = response.hostedUrl;`}
            language="JavaScript"
            id="redirect"
            copied={copied}
            onCopy={copyCode}
          />

        </div>
      ),
    },

    {
      number: 4,
      icon: ShieldCheck,
      title: 'Wait for payment confirmation',
      description:
        'Do not trust the customer browser for payment verification.',
      content: (
        <div className="space-y-4">

          <div
            className="rounded-xl border p-4"
            style={{
              borderColor: 'var(--border-color)',
              background: 'var(--bg-tertiary)',
            }}
          >

            <div className="flex items-start gap-3">

              <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-emerald-500" />

              <div>
                <p
                  className="text-sm font-semibold"
                  style={{
                    color: 'var(--text-primary)',
                  }}
                >
                  Server-side verification
                </p>

                <p
                  className="mt-1 text-xs leading-relaxed"
                  style={{
                    color: 'var(--text-secondary)',
                  }}
                >
                  Your backend should verify the invoice/payment
                  status with Kipay before marking an order as paid.
                </p>
              </div>

            </div>
          </div>

          <CodeBlock
            code={`GET /api/v1/invoices/:invoiceId`}
            language="API"
            id="invoice-status"
            copied={copied}
            onCopy={copyCode}
          />

          <p
            className="text-xs"
            style={{
              color: 'var(--text-secondary)',
            }}
          >
            Recommended flow:
            <span className="font-medium text-brand-500">
              {' '}PENDING → DETECTED → CONFIRMED
            </span>
          </p>

        </div>
      ),
    },

    {
      number: 5,
      icon: Check,
      title: 'Mark the order as paid',
      description:
        'Only fulfill the order after confirmed payment.',
      content: (
        <div className="space-y-4">

          <CodeBlock
            code={`if (invoice.status === "CONFIRMED") {
  await markOrderAsPaid(orderId);

  await fulfillOrder(orderId);
}`}
            language="JavaScript"
            id="fulfillment"
            copied={copied}
            onCopy={copyCode}
          />

          <InfoBox>
            Never mark an order as paid simply because the
            customer returned to your success URL.
          </InfoBox>

        </div>
      ),
    },

    {
      number: 6,
      icon: Webhook,
      title: 'Handle your payment workflow',
      description:
        'Connect Kipay payment confirmation with your order system.',
      content: (
        <div className="space-y-4">

          <div className="grid gap-3 sm:grid-cols-3">

            <FlowCard
              number="01"
              title="Order"
              text="Create pending order"
            />

            <FlowCard
              number="02"
              title="Payment"
              text="Customer completes Kipay checkout"
            />

            <FlowCard
              number="03"
              title="Fulfill"
              text="Confirm payment and process order"
            />

          </div>

          <div
            className="rounded-xl border p-4"
            style={{
              borderColor: 'var(--border-color)',
              background: 'var(--bg-tertiary)',
            }}
          >

            <div className="flex items-center gap-2 text-xs font-mono">
              <span className="text-brand-500">
                Your Store
              </span>

              <ArrowRight className="h-3 w-3" />

              <span className="text-brand-500">
                Kipay API
              </span>

              <ArrowRight className="h-3 w-3" />

              <span className="text-brand-500">
                Checkout
              </span>

              <ArrowRight className="h-3 w-3" />

              <span className="text-emerald-500">
                Confirmed
              </span>
            </div>

          </div>

        </div>
      ),
    },
  ];

  return (
    <Card className="overflow-hidden">

      {/* Guide Header */}

      <div
        className="border-b px-6 py-5"
        style={{
          borderColor: 'var(--border-color)',
        }}
      >

        <div className="flex items-start gap-4">

          <div
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl"
            style={{
              background: 'var(--bg-tertiary)',
            }}
          >
            <Terminal className="h-5 w-5 text-brand-500" />
          </div>

          <div className="flex-1">

            <div className="flex flex-wrap items-center gap-2">

              <h2
                className="text-base font-semibold"
                style={{
                  color: 'var(--text-primary)',
                }}
              >
                E-commerce Integration
              </h2>

              <span className="rounded-full bg-brand-500/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-brand-500">
                Developer Guide
              </span>

            </div>

            <p
              className="mt-1 text-sm"
              style={{
                color: 'var(--text-secondary)',
              }}
            >
              Connect Kipay.xyz to your store in a few simple
              backend steps.
            </p>

          </div>

        </div>

        {/* Security warning */}

        <div className="mt-4 flex items-start gap-3 rounded-xl border border-amber-500/20 bg-amber-500/5 p-3">

          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />

          <div>

            <p className="text-xs font-semibold text-amber-500">
              Keep your API key private
            </p>

            <p className="mt-0.5 text-xs leading-relaxed text-amber-500/80">
              API requests containing your secret key must be
              made from your backend. Never put the key in React,
              Next.js client components, mobile apps, or browser
              JavaScript.
            </p>

          </div>

        </div>

      </div>

      {/* Steps */}

      <div>

        {steps.map((step, index) => {
          const Icon = step.icon;
          const isOpen = openStep === step.number;
          const isLast = index === steps.length - 1;

          return (
            <div
              key={step.number}
              className={!isLast ? 'border-b' : ''}
              style={{
                borderColor: 'var(--border-color)',
              }}
            >

              <button
                type="button"
                onClick={() => toggleStep(step.number)}
                className="flex w-full items-center gap-4 px-6 py-4 text-left transition-colors hover:bg-brand-500/5"
              >

                {/* Number */}

                <div className="relative flex shrink-0">

                  <div
                    className={`flex h-9 w-9 items-center justify-center rounded-xl text-xs font-bold transition-all ${isOpen
                        ? 'bg-brand-500 text-white'
                        : 'text-brand-500'
                      }`}
                    style={
                      !isOpen
                        ? {
                          background:
                            'var(--bg-tertiary)',
                        }
                        : undefined
                    }
                  >
                    {step.number}
                  </div>

                </div>

                {/* Text */}

                <div className="min-w-0 flex-1">

                  <div className="flex items-center gap-2">

                    <Icon
                      className={`h-4 w-4 ${isOpen
                          ? 'text-brand-500'
                          : ''
                        }`}
                      style={
                        !isOpen
                          ? {
                            color:
                              'var(--text-muted)',
                          }
                          : undefined
                      }
                    />

                    <span
                      className="text-sm font-semibold"
                      style={{
                        color: 'var(--text-primary)',
                      }}
                    >
                      {step.title}
                    </span>

                  </div>

                  <p
                    className="mt-0.5 text-xs"
                    style={{
                      color: 'var(--text-secondary)',
                    }}
                  >
                    {step.description}
                  </p>

                </div>

                <ChevronDown
                  className={`h-4 w-4 shrink-0 transition-transform ${isOpen ? 'rotate-180' : ''
                    }`}
                  style={{
                    color: 'var(--text-muted)',
                  }}
                />

              </button>

              {/* Content */}

              {isOpen && (
                <div className="px-6 pb-6 pl-[76px] animate-fade-in">
                  {step.content}
                </div>
              )}

            </div>
          );
        })}

      </div>

      {/* Production checklist */}

      <div
        className="border-t px-6 py-5"
        style={{
          borderColor: 'var(--border-color)',
          background: 'var(--bg-tertiary)',
        }}
      >

        <div className="flex items-center gap-2">

          <ShieldCheck className="h-4 w-4 text-emerald-500" />

          <h3
            className="text-sm font-semibold"
            style={{
              color: 'var(--text-primary)',
            }}
          >
            Production checklist
          </h3>

        </div>

        <div className="mt-3 grid gap-2 sm:grid-cols-2">

          {[
            'API key stored in environment variables',
            'API requests made only from your backend',
            'Invoice ID stored with your order',
            'Payment status verified server-side',
            'Order fulfilled only after CONFIRMED',
            'HTTPS enabled on your production application',
          ].map((item) => (
            <div
              key={item}
              className="flex items-center gap-2 text-xs"
              style={{
                color: 'var(--text-secondary)',
              }}
            >
              <Check className="h-3.5 w-3.5 shrink-0 text-emerald-500" />
              {item}
            </div>
          ))}

        </div>

      </div>

    </Card>
  );
}


/* ================================================================
   CODE BLOCK
================================================================ */

function CodeBlock({
  code,
  language,
  id,
  copied,
  onCopy,
}: {
  code: string;
  language: string;
  id: string;
  copied: string | null;
  onCopy: (
    code: string,
    id: string,
  ) => void;
}) {
  return (
    <div
      className="overflow-hidden rounded-xl border"
      style={{
        borderColor: 'var(--border-color)',
        background: 'var(--bg-tertiary)',
      }}
    >

      <div
        className="flex items-center justify-between border-b px-3 py-2"
        style={{
          borderColor: 'var(--border-color)',
        }}
      >

        <span
          className="text-[10px] font-semibold uppercase tracking-wider"
          style={{
            color: 'var(--text-muted)',
          }}
        >
          {language}
        </span>

        <button
          type="button"
          onClick={() => onCopy(code, id)}
          className="flex items-center gap-1.5 rounded-md px-2 py-1 text-[11px] font-medium text-brand-500 transition-colors hover:bg-brand-500/10"
        >
          {copied === id ? (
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
        className="overflow-x-auto p-4 font-mono text-xs leading-relaxed scrollbar-thin"
        style={{
          color: 'var(--text-primary)',
        }}
      >
        {code}
      </pre>

    </div>
  );
}


/* ================================================================
   INFO BOX
================================================================ */

function InfoBox({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div
      className="rounded-xl border border-brand-500/20 bg-brand-500/5 p-3 text-xs leading-relaxed"
      style={{
        color: 'var(--text-secondary)',
      }}
    >
      {children}
    </div>
  );
}


/* ================================================================
   MINI CARD
================================================================ */

function MiniCard({
  icon: Icon,
  title,
  text,
}: {
  icon: typeof Server;
  title: string;
  text: string;
}) {
  return (
    <div
      className="rounded-xl border p-3"
      style={{
        borderColor: 'var(--border-color)',
        background: 'var(--bg-tertiary)',
      }}
    >

      <Icon className="h-4 w-4 text-brand-500" />

      <p
        className="mt-2 text-xs font-semibold"
        style={{
          color: 'var(--text-primary)',
        }}
      >
        {title}
      </p>

      <p
        className="mt-1 text-[11px] leading-relaxed"
        style={{
          color: 'var(--text-secondary)',
        }}
      >
        {text}
      </p>

    </div>
  );
}


/* ================================================================
   FLOW CARD
================================================================ */

function FlowCard({
  number,
  title,
  text,
}: {
  number: string;
  title: string;
  text: string;
}) {
  return (
    <div
      className="rounded-xl border p-3"
      style={{
        borderColor: 'var(--border-color)',
        background: 'var(--bg-tertiary)',
      }}
    >

      <span className="text-[10px] font-bold text-brand-500">
        {number}
      </span>

      <p
        className="mt-1 text-xs font-semibold"
        style={{
          color: 'var(--text-primary)',
        }}
      >
        {title}
      </p>

      <p
        className="mt-1 text-[11px]"
        style={{
          color: 'var(--text-secondary)',
        }}
      >
        {text}
      </p>

    </div>
  );
}


/* ================================================================
   CREATE API KEY MODAL
   LOGIC UNCHANGED
================================================================ */

function CreateKeyModal({
  open,
  onClose,
  onCreate,
  loading,
}: {
  open: boolean;
  onClose: () => void;
  onCreate: (name: string) => void;
  loading: boolean;
}) {
  const [name, setName] = useState('');

  function handleSubmit() {
    if (!name.trim() || loading) {
      return;
    }

    onCreate(name.trim());
  }

  function handleClose() {
    if (loading) {
      return;
    }

    setName('');
    onClose();
  }

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title="Generate API Key"
      maxWidth="max-w-md"
    >
      <div className="space-y-5">

        <div>

          <label
            className="mb-1.5 block text-sm font-medium"
            style={{
              color: 'var(--text-secondary)',
            }}
          >
            Key Name
          </label>

          <input
            type="text"
            placeholder="e.g. Production Store"
            value={name}
            onChange={(e) => setName(e.target.value)}
            autoFocus
            disabled={loading}
            className="w-full rounded-lg border px-3 py-2.5 text-sm outline-none transition-colors focus:border-brand-500"
            style={{
              borderColor: 'var(--border-color)',
              background: 'var(--bg-tertiary)',
              color: 'var(--text-primary)',
            }}
          />

          <p className="mt-1.5 flex items-center gap-1.5 text-xs text-amber-500">
            <AlertCircle className="h-3.5 w-3.5" />
            Keep your API key secure. Anyone with it can access your
            Kipay API account.
          </p>

        </div>

        <div className="flex gap-3">

          <Button
            variant="secondary"
            onClick={handleClose}
            disabled={loading}
            className="flex-1"
          >
            Cancel
          </Button>

          <Button
            onClick={handleSubmit}
            disabled={!name.trim() || loading}
            className="flex-1"
          >
            {loading
              ? 'Generating...'
              : 'Generate Key'}
          </Button>

        </div>

      </div>
    </Modal>
  );
}
