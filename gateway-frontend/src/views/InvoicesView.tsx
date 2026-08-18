import { useEffect, useState } from 'react';
import {
  Search,
  FileText,
  Eye,
  ExternalLink,
  ChevronLeft,
  ChevronRight,
  Copy,
  Check,
} from 'lucide-react';



import {
  formatUSD,
  formatCrypto,
  formatDate,
  timeAgo,
  truncateAddress,
} from '@/lib/utils';

import {
  Card,
  StatusBadge,
  NetworkBadge,
} from '@/components/ui/Badges';

import { Modal } from '@/components/ui/Modal';

import type { LinkInvoice, InvoiceStatus } from '@/types';
import { invoicesApi } from '@/api/invoice';

interface InvoicesViewProps {
  onOpenCheckout?: (invoice: LinkInvoice) => void;
  navigate: (to: string) => void;
}

const PAGE_SIZE = 10;

export function InvoicesView({
  navigate,
}: InvoicesViewProps) {
  const [invoices, setInvoices] = useState<LinkInvoice[]>([]);

  const [loading, setLoading] =
    useState(true);

  const [search, setSearch] =
    useState('');

  const [statusFilter, setStatusFilter] =
    useState<InvoiceStatus | 'ALL'>('ALL');

  const [selectedInvoice, setSelectedInvoice] =
    useState<LinkInvoice | null>(null);

  const [page, setPage] =
    useState(1);

  const [hasNextPage, setHasNextPage] =
    useState(false);

  const [error, setError] =
    useState('');

  /*
   * Load invoices whenever:
   * - page changes
   * - status changes
   */
  useEffect(() => {
    loadInvoices();
  }, [page, statusFilter]);

  async function loadInvoices() {
    try {
      setLoading(true);
      setError('');

      const offset =
        (page - 1) * PAGE_SIZE;

      const response =
        await invoicesApi.getAllLinkInvoice({
          status:
            statusFilter === 'ALL'
              ? undefined
              : statusFilter,

          limit: PAGE_SIZE,

          offset,
        });

      /*
       * Backend response:
       *
       * {
       *   success: true,
       *   message: "...",
       *   data: [...]
       * }
       */

      const data: LinkInvoice[] =
        response?.data || [];

      setInvoices(data);

      /*
       * If backend returns PAGE_SIZE records,
       * assume another page may exist.
       *
       * If less than PAGE_SIZE,
       * this is the last page.
       */
      setHasNextPage(
        data.length === PAGE_SIZE
      );

    } catch (err) {
      console.error(
        'Failed to load invoices:',
        err
      );

      setInvoices([]);

      setHasNextPage(false);

      setError(
        err instanceof Error
          ? err.message
          : 'Failed to load invoices'
      );
    } finally {
      setLoading(false);
    }
  }

  /*
   * Search is done on currently loaded page.
   */
  const filteredInvoices =
    invoices.filter((invoice) => {
      if (!search.trim()) {
        return true;
      }

      const value =
        search.toLowerCase();

      return (
        invoice.id
          ?.toLowerCase()
          .includes(value) ||
        invoice.currency
          ?.toLowerCase()
          .includes(value) ||
        invoice.network
          ?.toLowerCase()
          .includes(value) ||
        invoice.deposit_address
          ?.toLowerCase()
          .includes(value) ||
        invoice.paymentlink_id
          ?.toLowerCase()
          .includes(value)
      );
    });

  /*
   * Status counts for current page.
   */
  const statusCounts =
    invoices.reduce(
      (acc, invoice) => {
        acc[invoice.status] =
          (acc[invoice.status] || 0) + 1;

        return acc;
      },
      {} as Record<string, number>
    );

  function handleStatusChange(
    status: InvoiceStatus | 'ALL'
  ) {
    setStatusFilter(status);
    setPage(1);
    setSearch('');
  }

  function handlePrevious() {
    if (page <= 1) {
      return;
    }

    setPage((current) =>
      current - 1
    );
  }

  function handleNext() {
    if (!hasNextPage) {
      return;
    }

    setPage((current) =>
      current + 1
    );
  }

  return (
    <div className="space-y-6 animate-fade-in">

      {/* ================================================================ */}
      {/* HEADER                                                           */}
      {/* ================================================================ */}

      <div>
        <h1
          className="text-2xl font-bold"
          style={{
            color:
              'var(--text-primary)',
          }}
        >
          Link Invoices
        </h1>

        <p
          className="mt-1 text-sm"
          style={{
            color:
              'var(--text-secondary)',
          }}
        >
          View and manage invoices generated
          through your payment links.
        </p>
      </div>

      {/* ================================================================ */}
      {/* FILTERS                                                          */}
      {/* ================================================================ */}

      <div className="flex flex-wrap gap-2">

        <FilterPill
          label="All"
          count={invoices.length}
          active={
            statusFilter === 'ALL'
          }
          onClick={() =>
            handleStatusChange(
              'ALL'
            )
          }
        />

        {(
          [
            'PENDING',
            'DETECTED',
            'CONFIRMED',
            'EXPIRED',
            'FAILED',
          ] as InvoiceStatus[]
        ).map((status) => (
          <FilterPill
            key={status}
            label={
              status.charAt(0) +
              status
                .slice(1)
                .toLowerCase()
            }
            count={
              statusCounts[
              status
              ] || 0
            }
            active={
              statusFilter === status
            }
            onClick={() =>
              handleStatusChange(
                status
              )
            }
          />
        ))}

      </div>

      {/* ================================================================ */}
      {/* SEARCH                                                           */}
      {/* ================================================================ */}

      <div className="relative max-w-md">

        <Search
          className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2"
          style={{
            color:
              'var(--text-muted)',
          }}
        />

        <input
          type="text"
          placeholder="Search invoice, address, network..."
          value={search}
          onChange={(event) =>
            setSearch(
              event.target.value
            )
          }
          className="w-full rounded-lg border py-2.5 pl-10 pr-4 text-sm outline-none transition-colors focus:border-brand-500"
          style={{
            borderColor:
              'var(--border-color)',
            background:
              'var(--bg-secondary)',
            color:
              'var(--text-primary)',
          }}
        />

      </div>

      {/* ================================================================ */}
      {/* ERROR                                                            */}
      {/* ================================================================ */}

      {error && (
        <div className="rounded-lg border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-500">
          {error}
        </div>
      )}

      {/* ================================================================ */}
      {/* TABLE                                                            */}
      {/* ================================================================ */}

      <Card className="overflow-hidden">

        {loading ? (

          <div className="flex h-64 items-center justify-center">

            <div className="h-8 w-8 animate-spin rounded-full border-2 border-brand-500 border-t-transparent" />

          </div>

        ) : filteredInvoices.length === 0 ? (

          <div
            className="flex h-64 flex-col items-center justify-center gap-3"
            style={{
              color:
                'var(--text-secondary)',
            }}
          >

            <FileText
              className="h-12 w-12"
              style={{
                color:
                  'var(--text-faint)',
              }}
            />

            <p>
              No invoices found
            </p>

          </div>

        ) : (

          <div className="overflow-x-auto scrollbar-thin">

            <table className="w-full">

              <thead>

                <tr
                  className="border-b text-left text-xs uppercase tracking-wider"
                  style={{
                    borderColor:
                      'var(--border-color)',
                    color:
                      'var(--text-secondary)',
                  }}
                >

                  <th className="px-6 py-3 font-medium">
                    Invoice
                  </th>

                  <th className="px-6 py-3 font-medium">
                    Amount
                  </th>

                  <th className="px-6 py-3 font-medium">
                    Network
                  </th>

                  <th className="px-6 py-3 font-medium">
                    Deposit Address
                  </th>

                  <th className="px-6 py-3 font-medium">
                    Status
                  </th>

                  <th className="px-6 py-3 font-medium">
                    Created
                  </th>

                  <th className="px-6 py-3 text-right font-medium">
                    Action
                  </th>

                </tr>

              </thead>

              <tbody
                className="divide-y"
                style={{
                  borderColor:
                    'var(--border-color)',
                }}
              >

                {filteredInvoices.map(
                  (invoice) => (

                    <tr
                      key={invoice.id}
                      className="group transition-colors hover:bg-brand-500/5"
                    >

                      {/* INVOICE */}
                      <td className="px-6 py-4">

                        <div>

                          <p
                            className="font-mono text-xs font-medium"
                            style={{
                              color:
                                'var(--text-primary)',
                            }}
                          >
                            {truncateAddress(
                              invoice.id,
                              8
                            )}
                          </p>

                          <p
                            className="mt-1 text-xs"
                            style={{
                              color:
                                'var(--text-muted)',
                            }}
                          >
                            {invoice.paymentlink_id
                              ? truncateAddress(
                                invoice.paymentlink_id,
                                8
                              )
                              : 'api-generated'}
                          </p>

                        </div>

                      </td>

                      {/* AMOUNT */}
                      <td className="px-6 py-4">

                        <div>

                          <p
                            className="text-sm font-semibold"
                            style={{
                              color:
                                'var(--text-primary)',
                            }}
                          >
                            {formatUSD(
                              Number(
                                invoice.amount_usd
                              )
                            )}
                          </p>

                          <p
                            className="mt-1 text-xs"
                            style={{
                              color:
                                'var(--text-secondary)',
                            }}
                          >
                            {formatCrypto(
                              Number(
                                invoice.amount_crypto
                              ),
                              invoice.currency
                            )}{' '}
                            {invoice.currency}
                          </p>

                        </div>

                      </td>

                      {/* NETWORK */}
                      <td className="px-6 py-4">

                        <NetworkBadge
                          network={
                            invoice.network
                          }
                        />

                      </td>

                      {/* ADDRESS */}
                      <td className="px-6 py-4">

                        <span
                          className="font-mono text-xs"
                          style={{
                            color:
                              'var(--text-secondary)',
                          }}
                        >
                          {truncateAddress(
                            invoice.deposit_address,
                            7
                          )}
                        </span>

                      </td>

                      {/* STATUS */}
                      <td className="px-6 py-4">

                        <StatusBadge
                          status={
                            invoice.status
                          }
                        />

                      </td>

                      {/* CREATED */}
                      <td className="px-6 py-4">

                        <span
                          className="text-sm"
                          style={{
                            color:
                              'var(--text-secondary)',
                          }}
                        >
                          {timeAgo(
                            invoice.created_at
                          )}
                        </span>

                      </td>

                      {/* ACTION */}
                      <td className="px-6 py-4">

                        <div className="flex justify-end">

                          <button
                            onClick={() =>
                              setSelectedInvoice(
                                invoice
                              )
                            }
                            className="rounded-lg p-2 transition-colors hover:bg-brand-500/10"
                            style={{
                              color:
                                'var(--text-muted)',
                            }}
                            title="View full invoice"
                          >
                            <Eye className="h-4 w-4" />
                          </button>

                        </div>

                      </td>

                    </tr>

                  )
                )}

              </tbody>

            </table>

          </div>

        )}

      </Card>

      {/* ================================================================ */}
      {/* PAGINATION                                                       */}
      {/* ================================================================ */}

      {!loading &&
        invoices.length > 0 && (
          <div
            className="flex items-center justify-between rounded-xl border px-4 py-3"
            style={{
              borderColor:
                'var(--border-color)',
              background:
                'var(--bg-secondary)',
            }}
          >

            <p
              className="text-sm"
              style={{
                color:
                  'var(--text-secondary)',
              }}
            >
              Page{' '}
              <span
                className="font-medium"
                style={{
                  color:
                    'var(--text-primary)',
                }}
              >
                {page}
              </span>

              <span className="mx-1">
                •
              </span>

              Showing{' '}
              <span
                className="font-medium"
                style={{
                  color:
                    'var(--text-primary)',
                }}
              >
                {invoices.length}
              </span>{' '}
              invoices
            </p>

            <div className="flex items-center gap-2">

              <button
                onClick={
                  handlePrevious
                }
                disabled={page === 1}
                className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-40 hover:bg-brand-500/10"
                style={{
                  borderColor:
                    'var(--border-color)',
                  color:
                    'var(--text-secondary)',
                }}
              >

                <ChevronLeft className="h-4 w-4" />

                Previous

              </button>

              <button
                onClick={handleNext}
                disabled={
                  !hasNextPage
                }
                className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-40 hover:bg-brand-500/10"
                style={{
                  borderColor:
                    'var(--border-color)',
                  color:
                    'var(--text-secondary)',
                }}
              >

                Next

                <ChevronRight className="h-4 w-4" />

              </button>

            </div>

          </div>
        )}

      {/* ================================================================ */}
      {/* FULL INVOICE POPUP                                               */}
      {/* ================================================================ */}

      <Modal
        open={
          !!selectedInvoice
        }
        onClose={() =>
          setSelectedInvoice(
            null
          )
        }
        title="Invoice Details"
        maxWidth="max-w-3xl"
      >

        {selectedInvoice && (
          <InvoiceFullDetails
            invoice={
              selectedInvoice
            }
            navigate={
              navigate
            }
          />
        )}

      </Modal>

    </div>
  );
}

/* ========================================================================== */
/* FILTER PILL                                                                */
/* ========================================================================== */

function FilterPill({
  label,
  count,
  active,
  onClick,
}: {
  label: string;
  count: number;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className={`inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-sm font-medium transition-all ${active
          ? 'bg-brand-500/10 text-brand-500 ring-1 ring-brand-500/20'
          : 'border'
        }`}
      style={
        active
          ? {}
          : {
            borderColor:
              'var(--border-color)',
            color:
              'var(--text-secondary)',
            background:
              'var(--bg-secondary)',
          }
      }
    >

      {label}

      <span
        className={`rounded-full px-1.5 py-0.5 text-xs ${active
            ? 'bg-brand-500/20'
            : ''
          }`}
        style={
          active
            ? {}
            : {
              background:
                'var(--bg-tertiary)',
            }
        }
      >
        {count}
      </span>

    </button>
  );
}

/* ========================================================================== */
/* FULL DETAILS POPUP                                                         */
/* ========================================================================== */

function InvoiceFullDetails({
  invoice,
  navigate,
}: {
  invoice: LinkInvoice;
  navigate: (to: string) => void;
}) {
  return (
    <div className="space-y-6">

      {/* TOP SUMMARY */}
      <div
        className="rounded-xl border p-5"
        style={{
          borderColor:
            'var(--border-color)',
          background:
            'var(--bg-tertiary)',
        }}
      >

        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">

          <div>

            <p
              className="text-xs uppercase tracking-wider"
              style={{
                color:
                  'var(--text-muted)',
              }}
            >
              Invoice Amount
            </p>

            <h2
              className="mt-1 text-3xl font-bold"
              style={{
                color:
                  'var(--text-primary)',
              }}
            >
              {formatUSD(
                Number(
                  invoice.amount_usd
                )
              )}
            </h2>

            <p
              className="mt-1 text-sm"
              style={{
                color:
                  'var(--text-secondary)',
              }}
            >
              {formatCrypto(
                Number(
                  invoice.amount_crypto
                ),
                invoice.currency
              )}{' '}
              {invoice.currency}
            </p>

          </div>

          <div>

            <StatusBadge
              status={
                invoice.status
              }
            />

          </div>

        </div>

      </div>

      {/* INFORMATION GRID */}
      <div>

        <h3
          className="mb-3 text-sm font-semibold"
          style={{
            color:
              'var(--text-primary)',
          }}
        >
          Invoice Information
        </h3>

        <div className="grid gap-4 sm:grid-cols-2">

          <InfoBox
            label="Invoice ID"
            value={
              invoice.id
            }
            mono
            copyable
          />

          <InfoBox
            label="Payment Link ID"
            value={
              invoice.paymentlink_id ||
              'api-generated'
            }
            mono
            copyable
          />

          <InfoBox
            label="Currency"
            value={
              invoice.currency
            }
          />

          <InfoBox
            label="Network"
            value={
              <NetworkBadge
                network={
                  invoice.network
                }
              />
            }
          />

          <InfoBox
            label="USD Amount"
            value={formatUSD(
              Number(
                invoice.amount_usd
              )
            )}
          />

          <InfoBox
            label="Crypto Amount"
            value={formatCrypto(
              Number(
                invoice.amount_crypto
              ),
              invoice.currency
            )}
          />

          <InfoBox
            label="Status"
            value={
              <StatusBadge
                status={
                  invoice.status
                }
              />
            }
          />

          <InfoBox
            label="Created At"
            value={formatDate(
              invoice.created_at
            )}
          />

        </div>

      </div>

      {/* DEPOSIT ADDRESS */}
      <div>

        <h3
          className="mb-3 text-sm font-semibold"
          style={{
            color:
              'var(--text-primary)',
          }}
        >
          Deposit Address
        </h3>

        <CopyableValue
          value={
            invoice.deposit_address
          }
        />

      </div>


    </div>
  );
}

/* ========================================================================== */
/* INFO BOX                                                                   */
/* ========================================================================== */

function InfoBox({
  label,
  value,
  mono = false,
  copyable = false,
}: {
  label: string;
  value: React.ReactNode;
  mono?: boolean;
  copyable?: boolean;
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

      <p
        className="mb-1.5 text-xs"
        style={{
          color:
            'var(--text-muted)',
        }}
      >
        {label}
      </p>

      <div className="flex items-center gap-2">

        <div
          className={`min-w-0 flex-1 text-sm ${mono
              ? 'break-all font-mono text-xs'
              : ''
            }`}
          style={{
            color:
              'var(--text-primary)',
          }}
        >
          {value}
        </div>

        {copyable &&
          typeof value ===
          'string' && (
            <CopySmall
              text={value}
            />
          )}

      </div>

    </div>
  );
}

/* ========================================================================== */
/* COPYABLE VALUE                                                             */
/* ========================================================================== */

function CopyableValue({
  value,
}: {
  value: string;
}) {
  return (
    <div
      className="flex items-start gap-3 rounded-xl border p-4"
      style={{
        borderColor:
          'var(--border-color)',
        background:
          'var(--bg-tertiary)',
      }}
    >

      <code
        className="min-w-0 flex-1 break-all font-mono text-xs leading-6"
        style={{
          color:
            'var(--text-primary)',
        }}
      >
        {value}
      </code>

      <CopySmall
        text={value}
      />

    </div>
  );
}

/* ========================================================================== */
/* COPY SMALL                                                                 */
/* ========================================================================== */

function CopySmall({
  text,
}: {
  text: string;
}) {
  const [copied, setCopied] =
    useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(
        text
      );

      setCopied(true);

      setTimeout(
        () =>
          setCopied(false),
        1500
      );
    } catch (error) {
      console.error(
        'Copy failed:',
        error
      );
    }
  }

  return (
    <button
      onClick={copy}
      className="shrink-0 rounded-md p-1.5 text-brand-500 transition-colors hover:bg-brand-500/10"
      title="Copy"
    >
      {copied ? (
        <Check className="h-4 w-4" />
      ) : (
        <Copy className="h-4 w-4" />
      )}
    </button>
  );
}
