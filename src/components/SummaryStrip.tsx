import React from 'react';
import type { Invoice } from '../types/invoice';
import { formatMoney, formatNumber, round2 } from '../utils/invoiceEngine';

interface SummaryStripProps {
  invoices: Invoice[];
  showItemHits: boolean;
}

export const SummaryStrip: React.FC<SummaryStripProps> = ({
  invoices,
  showItemHits,
}) => {
  const sales = invoices.filter((i) => i.kind === 'sale');
  const totalAmount = round2(invoices.reduce((sum, i) => sum + i.total, 0));
  const customers = new Set(sales.map((i) => i.hCust)).size;
  const lineItems = sales.flatMap((i) => i.items.filter((it) => it.q != null && it.d));
  const uniqueItems = new Set(lineItems.map((it) => it.d.toLowerCase())).size;
  const arInvoices = invoices.filter((i) => i.ar > 0);
  const arBalance = round2(arInvoices.reduce((sum, i) => sum + i.ar, 0));

  const hitInvoices = showItemHits ? invoices.filter((i) => i.hits.length > 0) : [];
  const unitsSold = hitInvoices.reduce(
    (acc, inv) =>
      acc + inv.hits.reduce((inner, idx) => inner + (inv.items[idx]?.q || 0), 0),
    0,
  );
  const matchingBuyers = new Set(
    hitInvoices.filter((i) => i.kind === 'sale').map((i) => i.hCust),
  ).size;

  return (
    <section
      aria-label="Results summary"
      className={`grid grid-cols-2 gap-3 sm:grid-cols-3 ${
        hitInvoices.length > 0 ? 'lg:grid-cols-6' : 'lg:grid-cols-5'
      }`}
    >
      {hitInvoices.length > 0 && (
        <>
          <div className="rounded-xl border border-blue-200 bg-blue-50/70 px-4 py-3 dark:border-blue-900/70 dark:bg-blue-950/40">
            <div className="text-xs font-medium text-blue-800 dark:text-blue-300">
              Matching units sold
            </div>
            <div className="mt-1 font-mono text-xl font-semibold tabular-nums text-blue-950 dark:text-blue-100">
              {formatNumber(unitsSold)}
            </div>
          </div>
          <div className="rounded-xl border border-blue-200 bg-blue-50/70 px-4 py-3 dark:border-blue-900/70 dark:bg-blue-950/40">
            <div className="text-xs font-medium text-blue-800 dark:text-blue-300">
              Distinct buyers
            </div>
            <div className="mt-1 font-mono text-xl font-semibold tabular-nums text-blue-950 dark:text-blue-100">
              {formatNumber(matchingBuyers)}
            </div>
          </div>
        </>
      )}

      <div className="rounded-xl border border-slate-200 bg-white px-4 py-3 dark:border-slate-800 dark:bg-slate-900">
        <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
          Invoices
        </div>
        <div className="mt-1 font-mono text-xl font-semibold tabular-nums text-slate-900 dark:text-slate-100">
          {formatNumber(invoices.length)}
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white px-4 py-3 dark:border-slate-800 dark:bg-slate-900">
        <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
          Total sales volume
        </div>
        <div className="mt-1 font-mono text-xl font-semibold tabular-nums text-slate-900 dark:text-slate-100">
          {formatMoney(totalAmount)}
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white px-4 py-3 dark:border-slate-800 dark:bg-slate-900">
        <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
          Customers
        </div>
        <div className="mt-1 font-mono text-xl font-semibold tabular-nums text-slate-900 dark:text-slate-100">
          {formatNumber(customers)}
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white px-4 py-3 dark:border-slate-800 dark:bg-slate-900">
        <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
          Line items
        </div>
        <div className="mt-1 flex items-baseline gap-2">
          <span className="font-mono text-xl font-semibold tabular-nums text-slate-900 dark:text-slate-100">
            {formatNumber(lineItems.length)}
          </span>
          <span className="text-xs text-slate-500 tabular-nums dark:text-slate-400">
            {formatNumber(uniqueItems)} unique
          </span>
        </div>
      </div>

      <div
        className={`rounded-xl border px-4 py-3 ${
          arInvoices.length > 0
            ? 'border-amber-200 bg-amber-50/70 dark:border-amber-900/60 dark:bg-amber-950/30'
            : 'border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900'
        }`}
      >
        <div
          className={`text-xs font-medium ${
            arInvoices.length > 0
              ? 'text-amber-800 dark:text-amber-300'
              : 'text-slate-500 dark:text-slate-400'
          }`}
        >
          Unpaid A/R
        </div>
        <div className="mt-1 flex items-baseline gap-2">
          <span
            className={`font-mono text-xl font-semibold tabular-nums ${
              arInvoices.length > 0
                ? 'text-amber-950 dark:text-amber-100'
                : 'text-slate-900 dark:text-slate-100'
            }`}
          >
            {formatMoney(arBalance)}
          </span>
          <span className="text-xs text-slate-500 tabular-nums dark:text-slate-400">
            {arInvoices.length > 0 ? `${formatNumber(arInvoices.length)} inv.` : 'Settled'}
          </span>
        </div>
      </div>
    </section>
  );
};
