import React from 'react';
import { AlertCircle, CheckCircle2, Clock, RotateCcw, XCircle } from 'lucide-react';
import type { Invoice, SearchScope } from '../types/invoice';
import { formatDate, formatMoney, formatNumber } from '../utils/invoiceEngine';
import { HighlightText } from './HighlightText';

interface InvoiceTableProps {
  invoices: Invoice[];
  tokens: string[];
  scope: SearchScope;
  selectedKey?: string | null;
  onSelect: (invoice: Invoice) => void;
}

export const InvoiceTable: React.FC<InvoiceTableProps> = ({
  invoices,
  tokens,
  scope,
  selectedKey,
  onSelect,
}) => {
  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
      <table className="w-full table-fixed border-collapse text-left text-[13.5px]">
        <thead>
          <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold text-slate-500 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-400">
            <th className="hidden px-3 py-2.5 lg:table-cell lg:w-[98px] xl:px-4">Date</th>
            <th className="hidden px-3 py-2.5 sm:table-cell sm:w-[106px] lg:w-[86px] xl:px-4">
              Invoice
            </th>
            <th className="w-auto px-3 py-2.5 sm:px-3.5 xl:px-4">
              <span className="sm:hidden">Invoice &amp; Customer</span>
              <span className="hidden sm:inline lg:hidden">Customer &amp; Items</span>
              <span className="hidden lg:inline">Customer</span>
            </th>
            <th className="hidden px-3 py-2.5 lg:table-cell lg:w-[23%] xl:px-4">Items</th>
            <th className="hidden px-3 py-2.5 sm:table-cell sm:w-[152px] lg:w-[96px] xl:px-4">
              <span className="lg:hidden">Status &amp; Pay</span>
              <span className="hidden lg:inline">Status</span>
            </th>
            <th className="hidden px-3 py-2.5 lg:table-cell lg:w-[162px] xl:px-4">Payment</th>
            <th className="w-[108px] px-3 py-2.5 text-right sm:w-[110px] lg:w-[106px] xl:px-4">
              Total
            </th>
            <th className="hidden px-3 py-2.5 text-right lg:table-cell lg:w-[74px] xl:px-4">
              By
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
          {invoices.map((inv) => {
            const isAdj = inv.kind !== 'sale';
            const custTokens = scope === 'item' || scope === 'invoice' || isAdj ? [] : tokens;
            const noTokens = scope === 'item' || scope === 'customer' ? [] : tokens;
            const hitItems = inv.hits.map((idx) => inv.items[idx]);
            const isSelected = selectedKey === inv.key;

            const paySegments: string[] = [];
            if (inv.cash > 0) paySegments.push(`Cash ${formatMoney(inv.cash)}`);
            if (inv.card > 0) paySegments.push(`Card ${formatMoney(inv.card)}`);
            if (inv.check > 0) paySegments.push(`Check ${formatMoney(inv.check)}`);

            const statusBadge =
              inv.kind === 'cancel' ? (
                <span className="inline-flex items-center gap-1 text-red-700 dark:text-red-400">
                  <XCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  Cancelled
                </span>
              ) : inv.kind === 'return' ? (
                <span className="inline-flex items-center gap-1 text-red-700 dark:text-red-400">
                  <RotateCcw className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  Returned
                </span>
              ) : inv.status === 'Served' ? (
                <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400">
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  Served
                </span>
              ) : inv.status === 'Order' ? (
                <span className="inline-flex items-center gap-1 text-amber-700 dark:text-amber-400">
                  <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  On order
                </span>
              ) : (
                <span className="text-slate-400">—</span>
              );

            const paymentContent =
              inv.kind !== 'sale' ? (
                <span className="text-slate-400">—</span>
              ) : (
                <div className="flex flex-wrap items-center gap-x-1.5 text-slate-600 dark:text-slate-300">
                  {paySegments.length > 0 && <span>{paySegments.join(' · ')}</span>}
                  {inv.ar > 0 && (
                    <span className="inline-flex items-center gap-1 font-semibold text-amber-700 dark:text-amber-400">
                      {paySegments.length > 0 && (
                        <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">
                          ·
                        </span>
                      )}
                      <AlertCircle className="h-3 w-3 shrink-0" aria-hidden="true" />
                      A/R {formatMoney(inv.ar)}
                    </span>
                  )}
                  {paySegments.length === 0 && inv.ar <= 0 && (
                    <span className="text-slate-400 dark:text-slate-500">Unpaid</span>
                  )}
                </div>
              );

            const itemPreview =
              hitItems.length > 0 ? (
                <div className="space-y-0.5 font-mono text-xs">
                  {hitItems.slice(0, 2).map((it, i) => (
                    <div key={i} className="truncate text-slate-800 dark:text-slate-200">
                      {it.q != null ? `${formatNumber(it.q)}× ` : ''}
                      <HighlightText text={it.d} tokens={tokens} />
                    </div>
                  ))}
                  {hitItems.length > 2 && (
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      +{hitItems.length - 2} more match{hitItems.length - 2 > 1 ? 'es' : ''}
                    </div>
                  )}
                </div>
              ) : (
                <div className="truncate text-xs text-slate-600 dark:text-slate-400">
                  <span className="font-medium text-slate-700 dark:text-slate-300">
                    {inv.items.length} item{inv.items.length === 1 ? '' : 's'}
                  </span>
                  {inv.items.length > 0 && (
                    <span className="ml-1.5 font-mono text-slate-500 dark:text-slate-400">
                      · {inv.items.slice(0, 2).map((x) => x.d).join(', ')}
                      {inv.items.length > 2 ? '…' : ''}
                    </span>
                  )}
                </div>
              );

            return (
              <tr
                key={inv.key}
                tabIndex={0}
                onClick={() => onSelect(inv)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelect(inv);
                  }
                }}
                className={`cursor-pointer align-top transition-colors focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-[#162d4c] lg:align-middle dark:focus-visible:outline-blue-400 ${
                  isSelected
                    ? 'bg-blue-50/70 dark:bg-blue-950/40'
                    : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'
                }`}
              >
                {/* Date (Desktop only; folded on mobile/tablet) */}
                <td className="hidden whitespace-nowrap px-3 py-2.5 font-mono text-xs tabular-nums text-slate-600 lg:table-cell xl:px-4 dark:text-slate-400">
                  {formatDate(inv.date)}
                </td>

                {/* Invoice # (Tablet & Desktop; folded on mobile) */}
                <td className="hidden px-3 py-2.5 font-mono tabular-nums sm:table-cell xl:px-4">
                  <div className="font-semibold text-[#162d4c] dark:text-blue-300">
                    #<HighlightText text={String(inv.no)} tokens={noTokens} />
                  </div>
                  <div className="mt-0.5 text-[11px] text-slate-500 lg:hidden dark:text-slate-400">
                    {formatDate(inv.date)}
                  </div>
                </td>

                {/* Customer (+ Mobile/Tablet inline details) */}
                <td className="min-w-0 px-3 py-2.5 sm:px-3.5 xl:px-4">
                  {/* Mobile kicker: #Invoice · Date */}
                  <div className="mb-0.5 flex items-center gap-1.5 font-mono text-[11px] tabular-nums text-slate-500 sm:hidden dark:text-slate-400">
                    <span className="font-semibold text-[#162d4c] dark:text-blue-300">
                      #<HighlightText text={String(inv.no)} tokens={noTokens} />
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{formatDate(inv.date)}</span>
                  </div>

                  <div className="truncate font-medium text-slate-900 dark:text-slate-100">
                    {isAdj ? (
                      <span className="italic text-slate-500 dark:text-slate-400">
                        {inv.kind === 'cancel' ? 'Cancelled invoice' : 'Returned item'}
                      </span>
                    ) : (
                      <HighlightText text={inv.cust} tokens={custTokens} />
                    )}
                  </div>

                  {/* Mobile & Tablet compact items preview */}
                  <div className="mt-1 lg:hidden">{itemPreview}</div>

                  {/* Mobile compact payment/AR summary */}
                  {inv.kind === 'sale' && (
                    <div className="mt-1 font-mono text-[11px] tabular-nums sm:hidden">
                      {paymentContent}
                    </div>
                  )}
                </td>

                {/* Items (Desktop column) */}
                <td className="hidden min-w-0 px-3 py-2.5 lg:table-cell xl:px-4">
                  {itemPreview}
                </td>

                {/* Status (+ Tablet payment details) */}
                <td className="hidden px-3 py-2.5 text-xs font-medium sm:table-cell xl:px-4">
                  <div className="whitespace-nowrap">{statusBadge}</div>
                  {inv.kind === 'sale' && (
                    <div className="mt-1 font-mono text-[11px] font-normal tabular-nums lg:hidden">
                      {paymentContent}
                    </div>
                  )}
                </td>

                {/* Payment (Desktop column) */}
                <td className="hidden px-3 py-2.5 font-mono text-xs tabular-nums lg:table-cell xl:px-4">
                  {paymentContent}
                </td>

                {/* Total (+ Mobile/Tablet Status & Seller) */}
                <td className="px-3 py-2.5 text-right font-mono tabular-nums xl:px-4">
                  <div
                    className={`whitespace-nowrap font-semibold ${
                      inv.total < 0
                        ? 'text-red-700 dark:text-red-400'
                        : 'text-slate-900 dark:text-slate-100'
                    }`}
                  >
                    {formatMoney(inv.total)}
                  </div>
                  <div className="mt-0.5 text-[11px] font-medium sm:hidden">{statusBadge}</div>
                  {inv.by && (
                    <div className="mt-0.5 truncate text-[11px] text-slate-500 lg:hidden dark:text-slate-400">
                      {inv.by}
                    </div>
                  )}
                </td>

                {/* Seller (Desktop column) */}
                <td className="hidden whitespace-nowrap px-3 py-2.5 text-right font-mono text-xs text-slate-500 lg:table-cell xl:px-4 dark:text-slate-400">
                  {inv.by || '—'}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
};
