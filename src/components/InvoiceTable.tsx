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
      {/* Mobile dense list fallback */}
      <div className="divide-y divide-slate-200 sm:hidden dark:divide-slate-800">
        {invoices.map((inv) => {
          const isAdj = inv.kind !== 'sale';
          const custTokens = scope === 'item' || scope === 'invoice' || isAdj ? [] : tokens;
          const noTokens = scope === 'item' || scope === 'customer' ? [] : tokens;
          return (
            <button
              key={inv.key}
              type="button"
              onClick={() => onSelect(inv)}
              className="flex w-full flex-col gap-1 px-4 py-3 text-left transition-colors hover:bg-slate-50 active:bg-slate-100 dark:hover:bg-slate-800/50 dark:active:bg-slate-800"
            >
              <div className="flex w-full items-baseline justify-between gap-3">
                <span className="font-display truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {isAdj ? (
                    inv.kind === 'cancel' ? 'Cancelled invoice' : 'Returned item'
                  ) : (
                    <HighlightText text={inv.cust} tokens={custTokens} />
                  )}
                </span>
                <span
                  className={`shrink-0 font-mono text-sm font-semibold tabular-nums ${
                    inv.total < 0
                      ? 'text-red-700 dark:text-red-400'
                      : 'text-slate-900 dark:text-slate-100'
                  }`}
                >
                  {formatMoney(inv.total)}
                </span>
              </div>
              <div className="flex items-center gap-1.5 font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
                <span>#<HighlightText text={String(inv.no)} tokens={noTokens} /></span>
                <span aria-hidden="true">·</span>
                <span>{formatDate(inv.date)}</span>
                <span aria-hidden="true">·</span>
                <span>{inv.items.length} item{inv.items.length === 1 ? '' : 's'}</span>
                {inv.ar > 0 && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-semibold text-amber-700 dark:text-amber-400">
                      A/R {formatMoney(inv.ar)}
                    </span>
                  </>
                )}
              </div>
              {inv.hits.length > 0 && (
                <div className="mt-1 space-y-0.5 rounded-md bg-blue-50/80 px-2 py-1 font-mono text-xs text-slate-800 dark:bg-blue-950/40 dark:text-slate-200">
                  {inv.hits.slice(0, 3).map((idx) => {
                    const it = inv.items[idx];
                    return (
                      <div key={idx} className="truncate">
                        {it.q != null ? `${formatNumber(it.q)}× ` : ''}
                        <HighlightText text={it.d} tokens={tokens} />
                      </div>
                    );
                  })}
                </div>
              )}
            </button>
          );
        })}
      </div>

      {/* Desktop high-density financial table */}
      <div className="hidden overflow-x-auto sm:block">
        <table className="w-full min-w-[880px] border-collapse text-left text-[13.5px]">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold text-slate-500 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-400">
              <th className="px-4 py-2.5">Date</th>
              <th className="px-4 py-2.5">Invoice</th>
              <th className="px-4 py-2.5">Customer</th>
              <th className="px-4 py-2.5">Items</th>
              <th className="px-4 py-2.5">Status</th>
              <th className="px-4 py-2.5">Payment</th>
              <th className="px-4 py-2.5 text-right">Total</th>
              <th className="px-4 py-2.5 text-right">By</th>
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
                  className={`cursor-pointer transition-colors focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-[#162d4c] dark:focus-visible:outline-blue-400 ${
                    isSelected
                      ? 'bg-blue-50/70 dark:bg-blue-950/40'
                      : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'
                  }`}
                >
                  <td className="whitespace-nowrap px-4 py-2.5 font-mono text-xs tabular-nums text-slate-600 dark:text-slate-400">
                    {formatDate(inv.date)}
                  </td>
                  <td className="whitespace-nowrap px-4 py-2.5 font-mono font-semibold tabular-nums text-[#162d4c] dark:text-blue-300">
                    #<HighlightText text={String(inv.no)} tokens={noTokens} />
                  </td>
                  <td className="max-w-[220px] px-4 py-2.5 font-medium text-slate-900 dark:text-slate-100">
                    <div className="truncate">
                      {isAdj ? (
                        <span className="italic text-slate-500 dark:text-slate-400">
                          {inv.kind === 'cancel' ? 'Cancelled' : 'Returned'}
                        </span>
                      ) : (
                        <HighlightText text={inv.cust} tokens={custTokens} />
                      )}
                    </div>
                  </td>
                  <td className="max-w-[280px] px-4 py-2.5">
                    {hitItems.length > 0 ? (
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
                        <span className="font-medium text-slate-800 dark:text-slate-200">
                          {inv.items.length} item{inv.items.length === 1 ? '' : 's'}
                        </span>
                        {inv.items.length > 0 && (
                          <span className="ml-1.5 font-mono text-slate-500 dark:text-slate-400">
                            · {inv.items.slice(0, 2).map((x) => x.d).join(', ')}
                            {inv.items.length > 2 ? '…' : ''}
                          </span>
                        )}
                      </div>
                    )}
                  </td>
                  <td className="whitespace-nowrap px-4 py-2.5 text-xs font-medium">
                    {inv.kind === 'cancel' ? (
                      <span className="inline-flex items-center gap-1 text-red-700 dark:text-red-400">
                        <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                        Cancelled
                      </span>
                    ) : inv.kind === 'return' ? (
                      <span className="inline-flex items-center gap-1 text-red-700 dark:text-red-400">
                        <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                        Returned
                      </span>
                    ) : inv.status === 'Served' ? (
                      <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400">
                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                        Served
                      </span>
                    ) : inv.status === 'Order' ? (
                      <span className="inline-flex items-center gap-1 text-amber-700 dark:text-amber-400">
                        <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                        On order
                      </span>
                    ) : (
                      <span className="text-slate-400">—</span>
                    )}
                  </td>
                  <td className="px-4 py-2.5 font-mono text-xs tabular-nums">
                    {inv.kind !== 'sale' ? (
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
                            <AlertCircle className="h-3 w-3" aria-hidden="true" />
                            A/R {formatMoney(inv.ar)}
                          </span>
                        )}
                        {paySegments.length === 0 && inv.ar <= 0 && (
                          <span className="text-slate-400 dark:text-slate-500">Unpaid</span>
                        )}
                      </div>
                    )}
                  </td>
                  <td
                    className={`whitespace-nowrap px-4 py-2.5 text-right font-mono font-semibold tabular-nums ${
                      inv.total < 0
                        ? 'text-red-700 dark:text-red-400'
                        : 'text-slate-900 dark:text-slate-100'
                    }`}
                  >
                    {formatMoney(inv.total)}
                  </td>
                  <td className="whitespace-nowrap px-4 py-2.5 text-right font-mono text-xs text-slate-500 dark:text-slate-400">
                    {inv.by || '—'}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};
