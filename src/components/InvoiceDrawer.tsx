import React, { useEffect, useMemo } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Copy,
  Printer,
  RotateCcw,
  UserSearch,
  X,
  XCircle,
} from 'lucide-react';
import type { Invoice } from '../types/invoice';
import {
  formatDate,
  formatInvoiceSummaryText,
  formatMoney,
  formatMoneyExact,
  formatNumber,
  round2,
} from '../utils/invoiceEngine';
import { HighlightText } from './HighlightText';

interface InvoiceDrawerProps {
  invoice: Invoice | null;
  allInvoices: Invoice[];
  tokens: string[];
  hasPrev: boolean;
  hasNext: boolean;
  onPrev: () => void;
  onNext: () => void;
  onClose: () => void;
  onJumpCustomer: (customer: string) => void;
  onJumpItem: (item: string) => void;
  onSelectInvoice: (invoice: Invoice) => void;
  onToast: (message: string) => void;
}

export const InvoiceDrawer: React.FC<InvoiceDrawerProps> = ({
  invoice,
  allInvoices,
  tokens,
  hasPrev,
  hasNext,
  onPrev,
  onNext,
  onClose,
  onJumpCustomer,
  onJumpItem,
  onSelectInvoice,
  onToast,
}) => {
  const [copied, setCopied] = React.useState(false);

  useEffect(() => {
    setCopied(false);
  }, [invoice?.key]);

  useEffect(() => {
    if (!invoice) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowLeft' && hasPrev) {
        e.preventDefault();
        onPrev();
      } else if (e.key === 'ArrowRight' && hasNext) {
        e.preventDefault();
        onNext();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [invoice, hasPrev, hasNext, onClose, onPrev, onNext]);

  const relatedInvoices = useMemo(() => {
    if (!invoice || invoice.kind !== 'sale') return [];
    return allInvoices
      .filter(
        (other) =>
          other.key !== invoice.key &&
          other.kind === 'sale' &&
          other.hCust === invoice.hCust,
      )
      .sort((a, b) => b.date.localeCompare(a.date) || b.no - a.no)
      .slice(0, 5);
  }, [invoice, allInvoices]);

  if (!invoice) return null;

  const isAdj = invoice.kind !== 'sale';
  const discountTotal = round2(invoice.gross - invoice.total);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(formatInvoiceSummaryText(invoice));
      setCopied(true);
      onToast(`Copied Invoice #${invoice.no} summary`);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      onToast('Could not copy to clipboard');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-950/45 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="drawer-invoice-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <aside className="flex h-full w-full max-w-[580px] flex-col border-l border-slate-200 bg-white text-slate-900 shadow-2xl dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100">
        {/* Sticky Drawer Header */}
        <div className="flex items-start justify-between gap-3 border-b border-slate-200 px-5 py-4 dark:border-slate-800">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="font-mono font-semibold text-[#162d4c] dark:text-blue-300">
                Invoice #{invoice.no}
              </span>
              <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">
                ·
              </span>
              {invoice.kind === 'cancel' ? (
                <span className="inline-flex items-center gap-1 font-medium text-red-700 dark:text-red-400">
                  <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                  Cancelled
                </span>
              ) : invoice.kind === 'return' ? (
                <span className="inline-flex items-center gap-1 font-medium text-red-700 dark:text-red-400">
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  Returned
                </span>
              ) : invoice.status === 'Served' ? (
                <span className="inline-flex items-center gap-1 font-medium text-emerald-700 dark:text-emerald-400">
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Served
                </span>
              ) : invoice.status === 'Order' ? (
                <span className="inline-flex items-center gap-1 font-medium text-amber-700 dark:text-amber-400">
                  <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                  On order
                </span>
              ) : null}
            </div>
            <h2
              id="drawer-invoice-title"
              className="font-display mt-1 truncate text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100"
            >
              {isAdj
                ? invoice.kind === 'cancel'
                  ? 'Cancelled invoice'
                  : 'Returned item'
                : invoice.cust}
            </h2>
          </div>

          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              onClick={onPrev}
              disabled={!hasPrev}
              aria-label="Previous invoice"
              title="Previous invoice (Left arrow)"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition-colors hover:bg-slate-100 disabled:opacity-35 disabled:hover:bg-transparent dark:border-slate-800 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={onNext}
              disabled={!hasNext}
              aria-label="Next invoice"
              title="Next invoice (Right arrow)"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition-colors hover:bg-slate-100 disabled:opacity-35 disabled:hover:bg-transparent dark:border-slate-800 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close invoice details"
              className="ml-1 inline-flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-slate-600 transition-colors hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 space-y-6 overflow-y-auto px-5 py-5">
          {/* Quick Actions & Metadata */}
          <div className="grid grid-cols-3 gap-3">
            <div className="rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-2.5 dark:border-slate-800 dark:bg-slate-900">
              <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                Date
              </div>
              <div className="mt-0.5 font-mono text-xs font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                {formatDate(invoice.date)}
              </div>
            </div>
            <div className="rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-2.5 dark:border-slate-800 dark:bg-slate-900">
              <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                Sold by
              </div>
              <div className="mt-0.5 font-mono text-xs font-semibold text-slate-900 dark:text-slate-100">
                {invoice.by || '—'}
              </div>
            </div>
            <div className="rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-2.5 dark:border-slate-800 dark:bg-slate-900">
              <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                Total sales
              </div>
              <div
                className={`mt-0.5 font-mono text-xs font-bold tabular-nums ${
                  invoice.total < 0
                    ? 'text-red-700 dark:text-red-400'
                    : 'text-slate-900 dark:text-slate-100'
                }`}
              >
                {formatMoneyExact(invoice.total)}
              </div>
            </div>
          </div>

          {/* Action Toolbar */}
          <div className="flex flex-wrap items-center gap-2 no-print">
            {!isAdj && (
              <button
                type="button"
                onClick={() => onJumpCustomer(invoice.cust)}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 transition-colors hover:border-slate-400 hover:text-slate-900 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-slate-600"
              >
                <UserSearch className="h-3.5 w-3.5" aria-hidden="true" />
                <span>All invoices for customer</span>
              </button>
            )}
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 transition-colors hover:border-slate-400 hover:text-slate-900 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-slate-600"
            >
              {copied ? (
                <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
              ) : (
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span>{copied ? 'Copied' : 'Copy summary'}</span>
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 transition-colors hover:border-slate-400 hover:text-slate-900 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-slate-600"
            >
              <Printer className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Print</span>
            </button>
          </div>

          {/* Line Items Table */}
          <div>
            <h3 className="mb-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
              Line items ({invoice.items.length})
            </h3>
            <div className="overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800">
              <table className="w-full table-fixed border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/80 font-semibold text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
                    <th className="w-auto px-3 py-2">Item</th>
                    <th className="hidden w-[48px] px-2 py-2 text-right sm:table-cell">Qty</th>
                    <th className="hidden w-[84px] px-2 py-2 text-right sm:table-cell">Price</th>
                    <th className="hidden w-[48px] px-2 py-2 text-right sm:table-cell">Disc.</th>
                    <th className="w-[92px] px-3 py-2 text-right sm:w-[96px]">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {invoice.items.map((it, idx) => {
                    const isHit = invoice.hits.includes(idx);
                    const mobileMetaParts: string[] = [];
                    if (it.q != null) mobileMetaParts.push(`${formatNumber(it.q)}×`);
                    if (it.p) mobileMetaParts.push(`@ ${formatMoney(it.p)}`);
                    if (it.disc) mobileMetaParts.push(`${Math.round(it.disc * 100)}% off`);
                    return (
                      <tr
                        key={idx}
                        className={
                          isHit
                            ? 'bg-blue-50/70 dark:bg-blue-950/40'
                            : 'bg-white dark:bg-slate-950'
                        }
                      >
                        <td className="min-w-0 break-words px-3 py-2.5 font-mono">
                          {isAdj ? (
                            <span className="text-slate-700 dark:text-slate-300">
                              {it.d}
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => onJumpItem(it.d)}
                              title="Find all invoices with this item"
                              className="max-w-full break-words text-left font-medium text-[#162d4c] underline decoration-[#162d4c]/30 underline-offset-2 hover:decoration-[#162d4c] dark:text-blue-300 dark:decoration-blue-400/30 dark:hover:decoration-blue-400"
                            >
                              <HighlightText text={it.d} tokens={isHit ? tokens : []} />
                            </button>
                          )}
                          {mobileMetaParts.length > 0 && (
                            <div className="mt-0.5 text-[11px] tabular-nums text-slate-500 sm:hidden dark:text-slate-400">
                              {mobileMetaParts.join(' · ')}
                            </div>
                          )}
                        </td>
                        <td className="hidden whitespace-nowrap px-2 py-2.5 text-right font-mono tabular-nums text-slate-700 sm:table-cell dark:text-slate-300">
                          {it.q != null ? formatNumber(it.q) : ''}
                        </td>
                        <td className="hidden whitespace-nowrap px-2 py-2.5 text-right font-mono tabular-nums text-slate-600 sm:table-cell dark:text-slate-400">
                          {it.p ? formatMoney(it.p) : ''}
                        </td>
                        <td className="hidden whitespace-nowrap px-2 py-2.5 text-right font-mono tabular-nums text-slate-500 sm:table-cell dark:text-slate-400">
                          {it.disc ? `${Math.round(it.disc * 100)}%` : ''}
                        </td>
                        <td
                          className={`whitespace-nowrap px-3 py-2.5 text-right font-mono font-semibold tabular-nums ${
                            it.t < 0
                              ? 'text-red-700 dark:text-red-400'
                              : 'text-slate-900 dark:text-slate-100'
                          }`}
                        >
                          {formatMoney(it.t)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Totals Breakdown */}
          <div>
            <h3 className="mb-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
              Tax & totals
            </h3>
            <div className="space-y-1.5 rounded-xl border border-slate-200 bg-slate-50/50 p-3.5 text-sm dark:border-slate-800 dark:bg-slate-900/60">
              <div className="flex justify-between text-slate-600 dark:text-slate-400">
                <span>Subtotal</span>
                <span className="font-mono tabular-nums">{formatMoneyExact(invoice.gross)}</span>
              </div>
              {Math.abs(discountTotal) > 0.5 && (
                <div className="flex justify-between text-slate-600 dark:text-slate-400">
                  <span>Discounts & adjustments</span>
                  <span className="font-mono tabular-nums">
                    {discountTotal > 0 ? '−' : '+'}
                    {formatMoneyExact(Math.abs(discountTotal))}
                  </span>
                </div>
              )}
              <div className="flex justify-between text-slate-600 dark:text-slate-400">
                <span>Net of VAT</span>
                <span className="font-mono tabular-nums">{formatMoneyExact(invoice.net)}</span>
              </div>
              <div className="flex justify-between text-slate-600 dark:text-slate-400">
                <span>VAT</span>
                <span className="font-mono tabular-nums">{formatMoneyExact(invoice.vat)}</span>
              </div>
              <div className="flex justify-between border-t border-slate-200 pt-2 text-base font-bold text-slate-900 dark:border-slate-800 dark:text-slate-100">
                <span>Total sales</span>
                <span className="font-mono tabular-nums">
                  {formatMoneyExact(invoice.total)}
                </span>
              </div>
            </div>
          </div>

          {/* Payment Breakdown */}
          {!isAdj && (
            <div>
              <h3 className="mb-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
                Payment breakdown
              </h3>
              <div className="space-y-2">
                {invoice.cash > 0 && (
                  <div className="flex items-center justify-between rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm dark:border-slate-800">
                    <span className="font-medium text-slate-700 dark:text-slate-300">Cash</span>
                    <span className="font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                      {formatMoneyExact(invoice.cash)}
                    </span>
                  </div>
                )}
                {invoice.card > 0 && (
                  <div className="flex items-center justify-between rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm dark:border-slate-800">
                    <span className="font-medium text-slate-700 dark:text-slate-300">Card</span>
                    <span className="font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                      {formatMoneyExact(invoice.card)}
                    </span>
                  </div>
                )}
                {invoice.check > 0 && (
                  <div className="flex items-center justify-between rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm dark:border-slate-800">
                    <span className="font-medium text-slate-700 dark:text-slate-300">Check</span>
                    <span className="font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                      {formatMoneyExact(invoice.check)}
                    </span>
                  </div>
                )}
                {invoice.ar > 0 && (
                  <div className="flex items-center justify-between rounded-lg border border-amber-200 bg-amber-50/70 px-3.5 py-2.5 text-sm dark:border-amber-900/60 dark:bg-amber-950/30">
                    <span className="inline-flex items-center gap-1.5 font-semibold text-amber-800 dark:text-amber-300">
                      <AlertCircle className="h-4 w-4" aria-hidden="true" />
                      A/R balance (unpaid)
                    </span>
                    <span className="font-mono font-bold tabular-nums text-amber-900 dark:text-amber-100">
                      {formatMoneyExact(invoice.ar)}
                    </span>
                  </div>
                )}
                {invoice.paid === 0 && invoice.ar === 0 && (
                  <div className="rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm text-slate-500 dark:border-slate-800 dark:text-slate-400">
                    No payment recorded on this invoice.
                  </div>
                )}
              </div>
              <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                Amounts reflect the invoice’s final recorded line; combined payments can cover multiple invoices for the same customer.
              </p>
            </div>
          )}

          {/* Related Invoices for Same Customer */}
          {relatedInvoices.length > 0 && (
            <div className="no-print">
              <h3 className="mb-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
                Other invoices for {invoice.cust}
              </h3>
              <div className="divide-y divide-slate-200 rounded-xl border border-slate-200 dark:divide-slate-800 dark:border-slate-800">
                {relatedInvoices.map((rel) => (
                  <button
                    key={rel.key}
                    type="button"
                    onClick={() => onSelectInvoice(rel)}
                    className="flex w-full items-center justify-between gap-3 px-3.5 py-2.5 text-left text-xs transition-colors hover:bg-slate-50 dark:hover:bg-slate-900"
                  >
                    <div className="flex items-center gap-2 font-mono tabular-nums">
                      <span className="font-semibold text-[#162d4c] dark:text-blue-300">
                        #{rel.no}
                      </span>
                      <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">
                        ·
                      </span>
                      <span className="text-slate-500 dark:text-slate-400">
                        {formatDate(rel.date)}
                      </span>
                      {rel.ar > 0 && (
                        <>
                          <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">
                            ·
                          </span>
                          <span className="font-semibold text-amber-700 dark:text-amber-400">
                            A/R {formatMoney(rel.ar)}
                          </span>
                        </>
                      )}
                    </div>
                    <span className="font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                      {formatMoney(rel.total)}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </aside>
    </div>
  );
};
