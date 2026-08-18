import { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Check,
  ChevronDown,
  Code2,
  Copy,
  ExternalLink,
  FileJson,
  Globe,
  KeyRound,
  Loader2,
  Play,
  RefreshCw,
  ShieldCheck,
  Terminal,
  Zap,
} from 'lucide-react';

import { Card } from '@/components/ui/Badges';
import { Button } from '@/components/ui/Button';
import { useToast } from '@/lib/toast';
import { invoicesApi } from '@/api/invoice';

import type {
  SupportedCurrency,
  SupportedNetwork,
} from '@/types';

interface ApiPlaygroundProps {
  navigate: (to: string) => void;
}

interface CreateInvoiceResponse {
  success?: boolean;
  message?: string;
  data?: {
    invoice_id?: string;
    id?: string;

    merchant_id?: string;

    amount_usd?: number;
    amount_crypto?: number;

    currency?: SupportedCurrency;
    network?: SupportedNetwork;

    status?: string;

    deposit_address?: string;
    qr_code_data?: string;

    expires_at?: string;

    hosted_url?: string;
    payment_url?: string;
  };
}

type EndpointMethod = 'POST' | 'GET';

interface Endpoint {
  method: EndpointMethod;
  path: string;
  label: string;
  description: string;
  type: 'create' | 'get';
}

const ENDPOINTS: Endpoint[] = [
  {
    method: 'POST',
    path: '/v1/invoices',
    label: 'Create Invoice',
    description:
      'Create a new crypto payment invoice for your merchant account.',
    type: 'create',
  },
  {
    method: 'GET',
    path: '/v1/invoices/:invoice_id',
    label: 'Get Invoice',
    description:
      'Retrieve the current state of a previously created invoice.',
    type: 'get',
  },
  {
    method: 'GET',
    path: '/v1/transactions',
    label: 'List Transactions',
    description:
      'Retrieve transactions belonging to your merchant account.',
    type: 'get',
  },
];

const DEFAULT_BODY = `{
  "amount_usd": 45,
  "currency": "USDT",
  "network": "polygon",
  "redirect_url": "https://example.com/payment/success"
}`;

const QUICK_EXAMPLES = [
  {
    label: '$45 USDT · Polygon',
    body: `{
  "amount_usd": 45,
  "currency": "USDT",
  "network": "polygon",
  "redirect_url": "https://example.com/payment/success"
}`,
  },
  {
    label: '$199 USDC · Ethereum',
    body: `{
  "amount_usd": 199,
  "currency": "USDC",
  "network": "ethereum",
  "redirect_url": "https://example.com/payment/success"
}`,
  },
  {
    label: '$75 SOL · Solana',
    body: `{
  "amount_usd": 75,
  "currency": "SOL",
  "network": "solana",
  "redirect_url": "https://example.com/payment/success"
}`,
  },
  {
    label: '$100 POL · Polygon',
    body: `{
  "amount_usd": 100,
  "currency": "POL",
  "network": "polygon",
  "redirect_url": "https://example.com/payment/success"
}`,
  },
];

export function ApiPlaygroundView({
  navigate,
}: ApiPlaygroundProps) {
  const { showToast } = useToast();

  const [selectedEndpoint, setSelectedEndpoint] =
    useState(0);

  const [apiKey, setApiKey] = useState('');

  const [body, setBody] =
    useState(DEFAULT_BODY);

  const [invoiceId, setInvoiceId] =
    useState('');

  const [response, setResponse] =
    useState<CreateInvoiceResponse | null>(null);

  const [rawResponse, setRawResponse] =
    useState<string>('');

  const [statusCode, setStatusCode] =
    useState<number | null>(null);

  const [responseTime, setResponseTime] =
    useState<number | null>(null);

  const [sending, setSending] =
    useState(false);

  const [error, setError] =
    useState<string | null>(null);

  const [copiedField, setCopiedField] =
    useState<string | null>(null);

  const [showApiKey, setShowApiKey] =
    useState(false);

  const endpoint =
    ENDPOINTS[selectedEndpoint];

  // ============================================================
  // COPY
  // ============================================================

  const handleCopy = async (
    value: string,
    field: string,
  ) => {
    try {
      await navigator.clipboard.writeText(value);

      setCopiedField(field);

      setTimeout(() => {
        setCopiedField(null);
      }, 2000);
    } catch {
      showToast(
        'Failed to copy to clipboard',
        'error',
      );
    }
  };

  // ============================================================
  // RESET
  // ============================================================

  const resetPlayground = () => {
    setBody(DEFAULT_BODY);
    setInvoiceId('');
    setResponse(null);
    setRawResponse('');
    setStatusCode(null);
    setResponseTime(null);
    setError(null);
  };

  // ============================================================
  // REQUEST VALIDATION
  // ============================================================

  const parseBody = () => {
    try {
      return JSON.parse(body);
    } catch {
      throw new Error(
        'Invalid JSON. Please check your request body.',
      );
    }
  };

  // ============================================================
  // SEND REQUEST
  // ============================================================

  const handleSend = async () => {
    setError(null);
    setResponse(null);
    setRawResponse('');
    setStatusCode(null);
    setResponseTime(null);

    if (!apiKey.trim()) {
      setError(
        'Enter your API key before sending a request.',
      );
      return;
    }

    setSending(true);

    const startedAt = performance.now();

    try {
      // ========================================================
      // CREATE INVOICE
      // ========================================================

      if (endpoint.type === 'create') {
        const parsed = parseBody();

        if (
          typeof parsed.amount_usd !== 'number' ||
          parsed.amount_usd <= 0
        ) {
          throw new Error(
            'amount_usd must be a positive number.',
          );
        }

        if (!parsed.currency) {
          throw new Error(
            'currency is required.',
          );
        }

        if (!parsed.network) {
          throw new Error(
            'network is required.',
          );
        }

        const result =
          (await invoicesApi.createDirectInvoice(
            parsed,
            apiKey.trim(),
          )) as CreateInvoiceResponse;

        const elapsed =
          Math.round(
            performance.now() - startedAt,
          );

        setResponseTime(elapsed);
        setStatusCode(200);
        setResponse(result);

        setRawResponse(
          JSON.stringify(
            result,
            null,
            2,
          ),
        );

        if (
          result?.data?.invoice_id
        ) {
          setInvoiceId(
            result.data.invoice_id,
          );
        }

        showToast(
          'Invoice created successfully',
          'success',
        );

        return;
      }

      // ========================================================
      // GET INVOICE
      // ========================================================

      if (endpoint.type === 'get') {
        if (!invoiceId.trim()) {
          throw new Error(
            'Enter an invoice ID first.',
          );
        }

        /*
         * Your current invoicesApi has
         * getInvoiceStatus(), which maps to:
         *
         * GET /invoices/:id/status
         *
         * We use that for the playground.
         */

        const result =
          await invoicesApi.getInvoiceStatus(
            invoiceId.trim(),
          );

        const elapsed =
          Math.round(
            performance.now() - startedAt,
          );

        setResponseTime(elapsed);
        setStatusCode(200);
        setResponse(result);

        setRawResponse(
          JSON.stringify(
            result,
            null,
            2,
          ),
        );

        showToast(
          'Invoice retrieved successfully',
          'success',
        );
      }
    } catch (err: any) {
      const elapsed =
        Math.round(
          performance.now() - startedAt,
        );

      setResponseTime(elapsed);

      const message =
        err?.response?.data?.message ||
        err?.response?.data?.error ||
        err?.message ||
        'Request failed.';

      const backendResponse =
        err?.response?.data;

      setStatusCode(
        err?.response?.status || 400,
      );

      setError(message);

      if (backendResponse) {
        setRawResponse(
          JSON.stringify(
            backendResponse,
            null,
            2,
          ),
        );
      }

      showToast(
        message,
        'error',
      );
    } finally {
      setSending(false);
    }
  };

  // ============================================================
  // GENERATED CODE
  // ============================================================

  const curlCode = useMemo(() => {
    if (endpoint.type === 'create') {
      return `curl -X POST https://api.kipay.xyz/v1/invoices \\
  -H "Content-Type: application/json" \\
  -H "X-API-Key: YOUR_API_KEY" \\
  -d '${body}'`;
    }

    return `curl https://api.kipay.xyz/v1/invoices/${invoiceId || 'INVOICE_ID'} \\
  -H "X-API-Key: YOUR_API_KEY"`;
  }, [
    endpoint.type,
    body,
    invoiceId,
  ]);

  const javascriptCode = useMemo(() => {
    if (endpoint.type === 'create') {
      return `const response = await fetch(
  "https://api.kipay.xyz/v1/invoices",
  {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-API-Key": "YOUR_API_KEY"
    },
    body: JSON.stringify(${body})
  }
);

const data = await response.json();

console.log(data);`;
    }

    return `const response = await fetch(
  "https://api.kipay.xyz/v1/invoices/${invoiceId || 'INVOICE_ID'}",
  {
    headers: {
      "X-API-Key": "YOUR_API_KEY"
    }
  }
);

const data = await response.json();

console.log(data);`;
  }, [
    endpoint.type,
    body,
    invoiceId,
  ]);

  const goCode = useMemo(() => {
    if (endpoint.type === 'create') {
      return `payload := map[string]interface{}{
    "amount_usd": 45,
    "currency": "USDT",
    "network": "polygon",
    "redirect_url": "https://example.com/payment/success",
}

body, _ := json.Marshal(payload)

req, _ := http.NewRequest(
    "POST",
    "https://api.kipay.xyz/v1/invoices",
    bytes.NewBuffer(body),
)

req.Header.Set(
    "Content-Type",
    "application/json",
)

req.Header.Set(
    "X-API-Key",
    "YOUR_API_KEY",
)

resp, err := http.DefaultClient.Do(req)
if err != nil {
    panic(err)
}

defer resp.Body.Close()

json.NewDecoder(resp.Body).Decode(&result)`;
    }

    return `req, _ := http.NewRequest(
    "GET",
    "https://api.kipay.xyz/v1/invoices/${invoiceId || 'INVOICE_ID'}",
    nil,
)

req.Header.Set(
    "X-API-Key",
    "YOUR_API_KEY",
)

resp, err := http.DefaultClient.Do(req)
if err != nil {
    panic(err)
}

defer resp.Body.Close()`;
  }, [
    endpoint.type,
    body,
    invoiceId,
  ]);

  // ============================================================
  // CREATE INVOICE DATA
  // ============================================================

  const invoice =
    response?.data;

  const hostedUrl =
    invoice?.hosted_url ||
    invoice?.payment_url ||
    (invoice?.invoice_id
      ? `/pay/${invoice.invoice_id}`
      : null);

  // ============================================================
  // RENDER
  // ============================================================

  return (
    <div className="space-y-6 animate-fade-in">

      {/* ========================================================
          HEADER
      ======================================================== */}

      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">

        <div>
          <div className="mb-2 flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-500/10">
              <Zap className="h-5 w-5 text-brand-500" />
            </div>

            <span className="rounded-full border border-emerald-500/20 bg-emerald-500/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-emerald-500">
              API Online
            </span>
          </div>

          <h1
            className="text-2xl font-bold"
            style={{
              color:
                'var(--text-primary)',
            }}
          >
            API Playground
          </h1>

          <p
            className="mt-1 max-w-2xl text-sm"
            style={{
              color:
                'var(--text-secondary)',
            }}
          >
            Build, test and inspect real Kipay.xyz
            API requests directly from your dashboard.
          </p>
        </div>

        <button
          onClick={resetPlayground}
          className="flex items-center justify-center gap-2 rounded-lg border px-4 py-2 text-xs font-semibold transition-colors hover:border-brand-500 hover:text-brand-500"
          style={{
            borderColor:
              'var(--border-color)',
            color:
              'var(--text-secondary)',
          }}
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Reset
        </button>

      </div>

      {/* ========================================================
          SECURITY BAR
      ======================================================== */}

      <div
        className="flex flex-col gap-3 rounded-xl border p-4 sm:flex-row sm:items-center"
        style={{
          borderColor:
            'var(--border-color)',
          background:
            'var(--bg-secondary)',
        }}
      >

        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-500/10">
          <ShieldCheck className="h-5 w-5 text-emerald-500" />
        </div>

        <div className="flex-1">
          <p
            className="text-xs font-semibold"
            style={{
              color:
                'var(--text-primary)',
            }}
          >
            Secure API testing
          </p>

          <p
            className="mt-0.5 text-[11px]"
            style={{
              color:
                'var(--text-secondary)',
            }}
          >
            Your API key is sent directly to your
            configured API endpoint using the
            X-API-Key header.
          </p>
        </div>

        <div className="flex items-center gap-1.5 text-[10px] font-semibold text-emerald-500">
          <Globe className="h-3.5 w-3.5" />
          HTTPS
        </div>

      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">

        {/* ======================================================
            LEFT
        ======================================================= */}

        <div className="space-y-5">

          {/* API KEY */}

          <Card className="p-5">

            <div className="mb-4 flex items-center gap-2">
              <KeyRound className="h-5 w-5 text-brand-500" />

              <div>
                <h2
                  className="text-sm font-semibold"
                  style={{
                    color:
                      'var(--text-primary)',
                  }}
                >
                  Authentication
                </h2>

                <p
                  className="text-[11px]"
                  style={{
                    color:
                      'var(--text-muted)',
                  }}
                >
                  Required for every authenticated API request
                </p>
              </div>
            </div>

            <label
              className="mb-1.5 block text-xs font-medium"
              style={{
                color:
                  'var(--text-secondary)',
              }}
            >
              X-API-Key
            </label>

            <div
              className="flex items-center gap-2 rounded-lg border p-2"
              style={{
                borderColor:
                  'var(--border-color)',
                background:
                  'var(--bg-tertiary)',
              }}
            >

              <input
                type={
                  showApiKey
                    ? 'text'
                    : 'password'
                }
                value={apiKey}
                onChange={(e) =>
                  setApiKey(e.target.value)
                }
                placeholder="kp_live_..."
                className="min-w-0 flex-1 bg-transparent px-2 py-1.5 font-mono text-xs outline-none"
                style={{
                  color:
                    'var(--text-primary)',
                }}
              />

              <button
                type="button"
                onClick={() =>
                  setShowApiKey(
                    (v) => !v,
                  )
                }
                className="rounded-md px-2 py-1 text-[10px] font-semibold transition-colors hover:bg-brand-500/10 hover:text-brand-500"
                style={{
                  color:
                    'var(--text-muted)',
                }}
              >
                {showApiKey
                  ? 'Hide'
                  : 'Show'}
              </button>

            </div>

            <p
              className="mt-2 text-[10px]"
              style={{
                color:
                  'var(--text-muted)',
              }}
            >
              The key is never included in the
              generated code examples.
            </p>

          </Card>

          {/* REQUEST */}

          <Card className="p-5">

            <div className="mb-5 flex items-center gap-2">
              <Terminal className="h-5 w-5 text-brand-500" />

              <div>
                <h2
                  className="text-sm font-semibold"
                  style={{
                    color:
                      'var(--text-primary)',
                  }}
                >
                  Request
                </h2>

                <p
                  className="text-[11px]"
                  style={{
                    color:
                      'var(--text-muted)',
                  }}
                >
                  Configure your API request
                </p>
              </div>
            </div>

            {/* ENDPOINT */}

            <div className="mb-5">

              <label
                className="mb-1.5 block text-xs font-medium"
                style={{
                  color:
                    'var(--text-secondary)',
                }}
              >
                Endpoint
              </label>

              <div className="relative">

                <select
                  value={selectedEndpoint}
                  onChange={(e) => {
                    setSelectedEndpoint(
                      Number(
                        e.target.value,
                      ),
                    );

                    setResponse(null);
                    setError(null);
                    setRawResponse('');
                  }}
                  className="w-full appearance-none rounded-lg border py-3 pl-3 pr-10 text-sm font-mono outline-none transition-colors focus:border-brand-500"
                  style={{
                    borderColor:
                      'var(--border-color)',
                    background:
                      'var(--bg-tertiary)',
                    color:
                      'var(--text-primary)',
                  }}
                >
                  {ENDPOINTS.map(
                    (ep, index) => (
                      <option
                        key={ep.path}
                        value={index}
                      >
                        {ep.method}{' '}
                        {ep.path}
                      </option>
                    ),
                  )}
                </select>

                <ChevronDown
                  className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2"
                  style={{
                    color:
                      'var(--text-muted)',
                  }}
                />

              </div>

              <p
                className="mt-2 text-[11px]"
                style={{
                  color:
                    'var(--text-muted)',
                }}
              >
                {endpoint.description}
              </p>

            </div>

            {/* URL */}

            <div className="mb-5">

              <label
                className="mb-1.5 block text-xs font-medium"
                style={{
                  color:
                    'var(--text-secondary)',
                }}
              >
                Request URL
              </label>

              <div
                className="flex items-center gap-2 rounded-lg border px-3 py-2.5"
                style={{
                  borderColor:
                    'var(--border-color)',
                  background:
                    'var(--bg-tertiary)',
                }}
              >

                <span className="rounded-md bg-brand-500/10 px-2 py-1 font-mono text-[10px] font-bold text-brand-500">
                  {endpoint.method}
                </span>

                <code
                  className="min-w-0 flex-1 truncate font-mono text-xs"
                  style={{
                    color:
                      'var(--text-primary)',
                  }}
                >
                  https://api.kipay.xyz
                  {endpoint.path}
                </code>

              </div>

            </div>

            {/* INVOICE ID */}

            {endpoint.type === 'get' && (
              <div className="mb-5">

                <label
                  className="mb-1.5 block text-xs font-medium"
                  style={{
                    color:
                      'var(--text-secondary)',
                  }}
                >
                  Invoice ID
                </label>

                <input
                  value={invoiceId}
                  onChange={(e) =>
                    setInvoiceId(
                      e.target.value,
                    )
                  }
                  placeholder="inv_..."
                  className="w-full rounded-lg border px-3 py-2.5 font-mono text-xs outline-none focus:border-brand-500"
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
            )}

            {/* BODY */}

            {endpoint.type === 'create' && (
              <div>

                <div className="mb-1.5 flex items-center justify-between">

                  <label
                    className="text-xs font-medium"
                    style={{
                      color:
                        'var(--text-secondary)',
                    }}
                  >
                    Request Body
                  </label>

                  <span
                    className="font-mono text-[10px]"
                    style={{
                      color:
                        'var(--text-muted)',
                    }}
                  >
                    application/json
                  </span>

                </div>

                <textarea
                  value={body}
                  onChange={(e) =>
                    setBody(
                      e.target.value,
                    )
                  }
                  spellCheck={false}
                  rows={12}
                  className="w-full rounded-lg border p-4 font-mono text-xs leading-relaxed outline-none transition-colors focus:border-brand-500"
                  style={{
                    borderColor:
                      'var(--border-color)',
                    background:
                      'var(--bg-tertiary)',
                    color:
                      'var(--text-primary)',
                    resize: 'vertical',
                  }}
                />

              </div>
            )}

            {error && (
              <div className="mt-4 flex gap-3 rounded-lg border border-rose-500/30 bg-rose-500/5 p-3">

                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-500" />

                <div>
                  <p className="text-xs font-semibold text-rose-500">
                    Request failed
                  </p>

                  <p className="mt-1 text-[11px] text-rose-500/80">
                    {error}
                  </p>
                </div>

              </div>
            )}

            <Button
              onClick={handleSend}
              disabled={sending}
              className="mt-5 w-full"
              size="lg"
            >
              {sending ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Sending Request...
                </>
              ) : (
                <>
                  <Play className="h-4 w-4" />
                  Send Request
                </>
              )}
            </Button>

          </Card>

          {/* QUICK EXAMPLES */}

          {endpoint.type === 'create' && (
            <Card className="p-5">

              <div className="mb-4 flex items-center gap-2">

                <Code2 className="h-4 w-4 text-brand-500" />

                <h3
                  className="text-sm font-semibold"
                  style={{
                    color:
                      'var(--text-primary)',
                  }}
                >
                  Quick Examples
                </h3>

              </div>

              <div className="grid gap-2 sm:grid-cols-2">

                {QUICK_EXAMPLES.map(
                  (example) => (
                    <button
                      key={example.label}
                      onClick={() =>
                        setBody(
                          example.body,
                        )
                      }
                      className="rounded-lg border p-3 text-left transition-all hover:-translate-y-0.5 hover:border-brand-500 hover:bg-brand-500/5"
                      style={{
                        borderColor:
                          'var(--border-color)',
                        background:
                          'var(--bg-tertiary)',
                      }}
                    >
                      <div
                        className="text-xs font-semibold"
                        style={{
                          color:
                            'var(--text-primary)',
                        }}
                      >
                        {example.label}
                      </div>

                      <div
                        className="mt-1 font-mono text-[9px]"
                        style={{
                          color:
                            'var(--text-muted)',
                        }}
                      >
                        Click to load
                      </div>
                    </button>
                  ),
                )}

              </div>

            </Card>
          )}

        </div>

        {/* ======================================================
            RIGHT
        ======================================================= */}

        <div className="space-y-5">

          {/* RESPONSE */}

          <Card className="overflow-hidden">

            <div
              className="flex items-center justify-between border-b p-5"
              style={{
                borderColor:
                  'var(--border-color)',
              }}
            >

              <div className="flex items-center gap-2">

                <FileJson className="h-5 w-5 text-brand-500" />

                <div>
                  <h2
                    className="text-sm font-semibold"
                    style={{
                      color:
                        'var(--text-primary)',
                    }}
                  >
                    Response
                  </h2>

                  <p
                    className="text-[11px]"
                    style={{
                      color:
                        'var(--text-muted)',
                    }}
                  >
                    Live API response
                  </p>
                </div>

              </div>

              {statusCode !== null && (
                <div className="flex items-center gap-2">

                  <span
                    className={`rounded-md px-2 py-1 text-[10px] font-bold ${statusCode >= 200 &&
                        statusCode < 300
                        ? 'bg-emerald-500/10 text-emerald-500'
                        : 'bg-rose-500/10 text-rose-500'
                      }`}
                  >
                    {statusCode}
                  </span>

                  {responseTime !== null && (
                    <span
                      className="font-mono text-[10px]"
                      style={{
                        color:
                          'var(--text-muted)',
                      }}
                    >
                      {responseTime}ms
                    </span>
                  )}

                </div>
              )}

            </div>

            <div className="p-5">

              {!response &&
                !sending &&
                !rawResponse && (
                  <div
                    className="flex h-[420px] flex-col items-center justify-center text-center"
                    style={{
                      color:
                        'var(--text-secondary)',
                    }}
                  >

                    <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-brand-500/5">

                      <Terminal
                        className="h-8 w-8"
                        style={{
                          color:
                            'var(--text-faint)',
                        }}
                      />

                    </div>

                    <p className="text-sm font-medium">
                      Ready for request
                    </p>

                    <p
                      className="mt-1 max-w-xs text-xs"
                      style={{
                        color:
                          'var(--text-muted)',
                      }}
                    >
                      Configure your request and
                      press Send Request to see
                      the real API response.
                    </p>

                  </div>
                )}

              {sending && (
                <div className="flex h-[420px] flex-col items-center justify-center text-center">

                  <div className="relative mb-5">

                    <div className="absolute inset-0 animate-ping rounded-full bg-brand-500/20" />

                    <div className="relative flex h-16 w-16 items-center justify-center rounded-2xl border border-brand-500/20 bg-brand-500/10">

                      <Loader2 className="h-7 w-7 animate-spin text-brand-500" />

                    </div>

                  </div>

                  <p
                    className="text-sm font-semibold"
                    style={{
                      color:
                        'var(--text-primary)',
                    }}
                  >
                    Sending request
                  </p>

                  <p
                    className="mt-1 text-xs"
                    style={{
                      color:
                        'var(--text-muted)',
                    }}
                  >
                    Waiting for Kipay API...
                  </p>

                </div>
              )}

              {rawResponse &&
                !sending && (
                  <div className="space-y-4">

                    <div className="flex items-center justify-between">

                      <div className="flex items-center gap-2">

                        <span
                          className={`h-2 w-2 rounded-full ${statusCode &&
                              statusCode >= 200 &&
                              statusCode < 300
                              ? 'bg-emerald-500'
                              : 'bg-rose-500'
                            }`}
                        />

                        <span
                          className="text-xs font-semibold"
                          style={{
                            color:
                              'var(--text-primary)',
                          }}
                        >
                          Response Body
                        </span>

                      </div>

                      <button
                        onClick={() =>
                          handleCopy(
                            rawResponse,
                            'response',
                          )
                        }
                        className="flex items-center gap-1.5 text-xs font-medium text-brand-500"
                      >
                        {copiedField ===
                          'response' ? (
                          <Check className="h-3.5 w-3.5" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}

                        {copiedField ===
                          'response'
                          ? 'Copied'
                          : 'Copy'}
                      </button>

                    </div>

                    <pre
                      className="max-h-[430px] overflow-auto rounded-xl border p-4 font-mono text-[11px] leading-relaxed scrollbar-thin"
                      style={{
                        borderColor:
                          'var(--border-color)',
                        background:
                          'var(--bg-tertiary)',
                        color:
                          'var(--text-primary)',
                      }}
                    >
                      {rawResponse}
                    </pre>

                  </div>
                )}

            </div>

          </Card>

          {/* CREATED INVOICE */}

          {invoice && endpoint.type === 'create' && (
            <Card className="overflow-hidden">

              <div className="border-b p-5"
                style={{
                  borderColor:
                    'var(--border-color)',
                }}
              >

                <div className="flex items-center gap-2">

                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500/10">

                    <Check className="h-4 w-4 text-emerald-500" />

                  </div>

                  <div>
                    <h3
                      className="text-sm font-semibold"
                      style={{
                        color:
                          'var(--text-primary)',
                      }}
                    >
                      Invoice Created
                    </h3>

                    <p
                      className="text-[11px]"
                      style={{
                        color:
                          'var(--text-muted)',
                      }}
                    >
                      Your checkout is ready
                    </p>
                  </div>

                </div>

              </div>

              <div className="space-y-3 p-5">

                <ResultField
                  label="Invoice ID"
                  value={
                    invoice.invoice_id ||
                    invoice.id ||
                    ''
                  }
                  copied={
                    copiedField ===
                    'invoice'
                  }
                  onCopy={() =>
                    handleCopy(
                      invoice.invoice_id ||
                      invoice.id ||
                      '',
                      'invoice',
                    )
                  }
                />

                <ResultField
                  label="Deposit Address"
                  value={
                    invoice.deposit_address ||
                    ''
                  }
                  copied={
                    copiedField ===
                    'deposit'
                  }
                  onCopy={() =>
                    handleCopy(
                      invoice.deposit_address ||
                      '',
                      'deposit',
                    )
                  }
                />

                <div className="grid grid-cols-2 gap-3">

                  <Metric
                    label="Amount"
                    value={
                      invoice.amount_crypto !==
                        undefined
                        ? `${invoice.amount_crypto} ${invoice.currency}`
                        : '-'
                    }
                  />

                  <Metric
                    label="Network"
                    value={
                      invoice.network ||
                      '-'
                    }
                  />

                </div>

                {hostedUrl && (
                  <button
                    onClick={() =>
                      navigate(
                        hostedUrl,
                      )
                    }
                    className="group mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-brand-500 py-3.5 text-xs font-bold text-white shadow-lg shadow-brand-500/20 transition-all hover:-translate-y-0.5 hover:opacity-95"
                  >

                    <ExternalLink className="h-4 w-4" />

                    Open Checkout

                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />

                  </button>
                )}

              </div>

            </Card>
          )}

          {/* CODE EXAMPLES */}

          <Card className="p-5">

            <div className="mb-4 flex items-center gap-2">

              <Code2 className="h-5 w-5 text-brand-500" />

              <div>
                <h2
                  className="text-sm font-semibold"
                  style={{
                    color:
                      'var(--text-primary)',
                  }}
                >
                  Code Examples
                </h2>

                <p
                  className="text-[11px]"
                  style={{
                    color:
                      'var(--text-muted)',
                  }}
                >
                  Use the same request in your application
                </p>
              </div>

            </div>

            <CodeBlock
              title="cURL"
              code={curlCode}
              copied={
                copiedField ===
                'curl'
              }
              onCopy={() =>
                handleCopy(
                  curlCode,
                  'curl',
                )
              }
            />

            <CodeBlock
              title="JavaScript"
              code={javascriptCode}
              copied={
                copiedField ===
                'javascript'
              }
              onCopy={() =>
                handleCopy(
                  javascriptCode,
                  'javascript',
                )
              }
            />

            <CodeBlock
              title="Go"
              code={goCode}
              copied={
                copiedField ===
                'go'
              }
              onCopy={() =>
                handleCopy(
                  goCode,
                  'go',
                )
              }
            />

          </Card>

        </div>

      </div>

      {/* ========================================================
          API GUIDE
      ======================================================== */}

      <Card className="p-5">

        <div className="mb-5 flex items-center gap-2">

          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-500/10">

            <Code2 className="h-5 w-5 text-brand-500" />

          </div>

          <div>

            <h2
              className="text-sm font-semibold"
              style={{
                color:
                  'var(--text-primary)',
              }}
            >
              Kipay API Quick Guide
            </h2>

            <p
              className="text-[11px]"
              style={{
                color:
                  'var(--text-muted)',
              }}
            >
              Basic integration flow
            </p>

          </div>

        </div>

        <div className="grid gap-3 md:grid-cols-3">

          <GuideStep
            number="01"
            title="Create invoice"
            description="Send amount, currency and network using your X-API-Key."
          />

          <GuideStep
            number="02"
            title="Open checkout"
            description="Redirect your customer to the hosted Kipay checkout."
          />

          <GuideStep
            number="03"
            title="Verify payment"
            description="Use the invoice status or your webhook flow to confirm settlement."
          />

        </div>

      </Card>

    </div>
  );
}

// ============================================================
// RESULT FIELD
// ============================================================

function ResultField({
  label,
  value,
  copied,
  onCopy,
}: {
  label: string;
  value: string;
  copied: boolean;
  onCopy: () => void;
}) {
  return (
    <div>

      <label
        className="mb-1 block text-[10px] font-semibold uppercase tracking-wider"
        style={{
          color:
            'var(--text-muted)',
        }}
      >
        {label}
      </label>

      <div
        className="flex items-center gap-2 rounded-lg border p-2.5"
        style={{
          borderColor:
            'var(--border-color)',
          background:
            'var(--bg-tertiary)',
        }}
      >

        <code
          className="min-w-0 flex-1 truncate font-mono text-[11px]"
          style={{
            color:
              'var(--text-primary)',
          }}
        >
          {value || '-'}
        </code>

        {value && (
          <button
            onClick={onCopy}
            className="shrink-0 rounded-md p-1.5 hover:bg-brand-500/10"
            style={{
              color:
                'var(--text-muted)',
            }}
          >
            {copied ? (
              <Check className="h-3.5 w-3.5 text-emerald-500" />
            ) : (
              <Copy className="h-3.5 w-3.5" />
            )}
          </button>
        )}

      </div>

    </div>
  );
}

// ============================================================
// METRIC
// ============================================================

function Metric({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div
      className="rounded-lg border p-3"
      style={{
        borderColor:
          'var(--border-color)',
        background:
          'var(--bg-tertiary)',
      }}
    >

      <div
        className="text-[9px] font-semibold uppercase tracking-wider"
        style={{
          color:
            'var(--text-muted)',
        }}
      >
        {label}
      </div>

      <div
        className="mt-1 truncate text-xs font-bold"
        style={{
          color:
            'var(--text-primary)',
        }}
      >
        {value}
      </div>

    </div>
  );
}

// ============================================================
// CODE BLOCK
// ============================================================

function CodeBlock({
  title,
  code,
  copied,
  onCopy,
}: {
  title: string;
  code: string;
  copied: boolean;
  onCopy: () => void;
}) {
  return (
    <div className="mb-3 last:mb-0">

      <div className="mb-1.5 flex items-center justify-between">

        <span
          className="text-[10px] font-semibold uppercase tracking-wider"
          style={{
            color:
              'var(--text-muted)',
          }}
        >
          {title}
        </span>

        <button
          onClick={onCopy}
          className="flex items-center gap-1 text-[10px] font-semibold text-brand-500"
        >
          {copied ? (
            <Check className="h-3 w-3" />
          ) : (
            <Copy className="h-3 w-3" />
          )}

          {copied
            ? 'Copied'
            : 'Copy'}
        </button>

      </div>

      <pre
        className="max-h-64 overflow-auto rounded-lg border p-3 font-mono text-[10px] leading-relaxed scrollbar-thin"
        style={{
          borderColor:
            'var(--border-color)',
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

// ============================================================
// GUIDE STEP
// ============================================================

function GuideStep({
  number,
  title,
  description,
}: {
  number: string;
  title: string;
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

      <div className="mb-3 flex items-center gap-3">

        <span className="font-mono text-xs font-bold text-brand-500">
          {number}
        </span>

        <span
          className="text-xs font-bold"
          style={{
            color:
              'var(--text-primary)',
          }}
        >
          {title}
        </span>

      </div>

      <p
        className="text-[11px] leading-relaxed"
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
