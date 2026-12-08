import React from 'react';
import { AlertCircle, CheckCircle2, Clock, RotateCcw, XCircle } from 'lucide-react';
import type { Invoice, SearchScope } from '../types/invoice';
import { formatDate, formatMoney, formatNumber } from '../utils/invoiceEngine';
import { HighlightText } from './HighlightText';

interface InvoiceCardProps {
  invoice: Invoice;
  tokens: string[];
  scope: SearchScope;
  isSelected?: boolean;
  onSelect: (invoice: Invoice) => void;
}

export const InvoiceCard: React.FC<InvoiceCardProps> = ({
  invoice,
  tokens,
  scope,
  isSelected,
  onSelect,
}) => {
  const isAdjustment = invoice.kind !== 'sale';
  const order = invoice.items.map((_, idx) => idx);
  const prioritized =
    invoice.hits.length > 0
      ? [...invoice.hits, ...order.filter((idx) => !invoice.hits.includes(idx))]
      : order;

  const maxShown = Math.max(3, Math.min(invoice.hits.length, 5));
  const shown = prioritized.slice(0, maxShown);
  const remaining = invoice.items.length - shown.length;

  const customerTokens =
    scope === 'item' || scope === 'invoice' || isAdjustment ? [] : tokens;
  const invoiceTokens = scope === 'item' || scope === 'customer' ? [] : tokens;

  const paymentParts: Array<{ label: string; highlight?: 'ar' | 'none' }> = [];
  if (invoice.kind === 'sale') {
    if (invoice.cash > 0) paymentParts.push({ label: `Cash ${formatMoney(invoice.cash)}` });
    if (invoice.card > 0) paymentParts.push({ label: `Card ${formatMoney(invoice.card)}` });
    if (invoice.check > 0) paymentParts.push({ label: `Check ${formatMoney(invoice.check)}` });
    if (invoice.ar > 0)
      paymentParts.push({ label: `A/R ${formatMoney(invoice.ar)}`, highlight: 'ar' });
    if (paymentParts.length === 0)
      paymentParts.push({ label: 'No payment recorded', highlight: 'none' });
  }

  return (
    <article
      tabIndex={0}
      role="button"
      onClick={() => onSelect(invoice)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelect(invoice);
        }
      }}
      aria-label={`Open invoice ${invoice.no} for ${invoice.cust}`}
      className={`group flex cursor-pointer flex-col rounded-xl border p-4 text-left transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#162d4c] dark:focus-visible:outline-blue-400 ${
        isSelected
          ? 'border-[#162d4c] bg-blue-50/30 dark:border-blue-400 dark:bg-blue-950/20'
          : isAdjustment
            ? 'border-dashed border-slate-300 bg-slate-50/80 hover:border-slate-400 dark:border-slate-700 dark:bg-slate-900/50 dark:hover:border-slate-600'
            : 'border-slate-200 bg-white hover:border-slate-400 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-600'
      }`}
    >
      {/* Top kicker row: invoice no · date + semantic status */}
      <div className="flex items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2 font-mono tabular-nums">
          <span className="font-semibold text-[#162d4c] dark:text-blue-300">
            #<HighlightText text={String(invoice.no)} tokens={invoiceTokens} />
          </span>
          <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">
            ·
          </span>
          <span className="text-slate-500 dark:text-slate-400">
            {formatDate(invoice.date)}
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-1 font-medium">
          {invoice.kind === 'cancel' ? (
            <span className="inline-flex items-center gap-1 text-red-700 dark:text-red-400">
              <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
              Cancelled
            </span>
          ) : invoice.kind === 'return' ? (
            <span className="inline-flex items-center gap-1 text-red-700 dark:text-red-400">
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Returned
            </span>
          ) : invoice.status === 'Served' ? (
            <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400">
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              Served
            </span>
          ) : invoice.status === 'Order' ? (
            <span className="inline-flex items-center gap-1 text-amber-700 dark:text-amber-400">
              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
              On order
            </span>
          ) : null}
        </div>
      </div>

      {/* Customer title */}
      <h3 className="font-display mt-2 line-clamp-1 text-base font-semibold tracking-tight text-slate-900 group-hover:text-[#162d4c] dark:text-slate-100 dark:group-hover:text-blue-300">
        {isAdjustment ? (
          invoice.kind === 'cancel' ? (
            'Cancelled invoice'
          ) : (
            'Returned item'
          )
        ) : (
          <HighlightText text={invoice.cust} tokens={customerTokens} />
        )}
      </h3>

      {/* Line items preview */}
      <ul className="mt-3 flex-1 space-y-1 border-y border-slate-100 py-2.5 text-[13px] dark:border-slate-800">
        {shown.map((idx) => {
          const it = invoice.items[idx];
          const isHit = invoice.hits.includes(idx);
          return (
            <li
              key={idx}
              className={`grid grid-cols-[auto_1fr_auto] items-baseline gap-2 rounded-md py-0.5 ${
                isHit
                  ? 'bg-blue-50/90 px-1.5 -mx-1.5 font-medium text-slate-900 dark:bg-blue-950/50 dark:text-slate-100'
                  : 'text-slate-700 dark:text-slate-300'
              }`}
            >
              <span className="min-w-[26px] font-mono text-xs tabular-nums text-slate-400 dark:text-slate-500">
                {it.q != null ? `${formatNumber(it.q)}×` : ''}
              </span>
              <span className="truncate font-mono text-[12.5px]">
                <HighlightText text={it.d} tokens={isHit ? tokens : []} />
              </span>
              <span className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
                {it.t ? formatMoney(it.t) : ''}
              </span>
            </li>
          );
        })}
        {remaining > 0 && (
          <li className="pt-0.5 text-xs text-slate-500 dark:text-slate-400">
            +{remaining} more item{remaining > 1 ? 's' : ''}
          </li>
        )}
      </ul>

      {/* Footer: Total + Payment & Seller */}
      <div className="mt-3 flex items-end justify-between gap-3">
        <div>
          <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
            Total sales
          </div>
          <div
            className={`font-mono text-lg font-bold tabular-nums tracking-tight ${
              invoice.total < 0
                ? 'text-red-700 dark:text-red-400'
                : 'text-slate-900 dark:text-slate-100'
            }`}
          >
            {formatMoney(invoice.total)}
          </div>
        </div>

        <div className="flex flex-col items-end gap-0.5 text-right text-xs">
          {paymentParts.length > 0 && (
            <div className="flex flex-wrap items-center justify-end gap-x-1.5 gap-y-0.5 font-mono tabular-nums">
              {paymentParts.map((part, i) => (
                <React.Fragment key={part.label}>
                  {i > 0 && (
                    <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">
                      ·
                    </span>
                  )}
                  <span
                    className={
                      part.highlight === 'ar'
                        ? 'inline-flex items-center gap-1 font-semibold text-amber-700 dark:text-amber-400'
                        : part.highlight === 'none'
                          ? 'text-slate-400 dark:text-slate-500'
                          : 'text-slate-600 dark:text-slate-300'
                    }
                  >
                    {part.highlight === 'ar' && (
                      <AlertCircle className="h-3 w-3 shrink-0" aria-hidden="true" />
                    )}
                    {part.label}
                  </span>
                </React.Fragment>
              ))}
            </div>
          )}
          {invoice.by && (
            <div className="text-[11.5px] text-slate-500 dark:text-slate-400">
              Sold by <span className="font-medium text-slate-700 dark:text-slate-300">{invoice.by}</span>
            </div>
          )}
        </div>
      </div>
    </article>
  );
};
