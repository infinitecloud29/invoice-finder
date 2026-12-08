import React, { useMemo, useState } from 'react';
import { ArrowUpRight, Search, X } from 'lucide-react';
import type { Invoice } from '../types/invoice';
import {
  aggregateCustomers,
  aggregateItems,
  formatDate,
  formatMoney,
  formatNumber,
} from '../utils/invoiceEngine';
import { HighlightText } from './HighlightText';

interface CustomersDirectoryProps {
  invoices: Invoice[];
  onSelectCustomer: (customerName: string) => void;
}

export const CustomersDirectory: React.FC<CustomersDirectoryProps> = ({
  invoices,
  onSelectCustomer,
}) => {
  const [query, setQuery] = useState('');
  const [sortBy, setSortBy] = useState<'spent' | 'ar' | 'count' | 'recent'>('spent');

  const allCustomers = useMemo(() => aggregateCustomers(invoices), [invoices]);

  const filtered = useMemo(() => {
    const tokens = query.toLowerCase().split(/\s+/).filter(Boolean);
    const list = tokens.length
      ? allCustomers.filter((c) => tokens.every((t) => c.key.includes(t)))
      : [...allCustomers];

    list.sort((a, b) => {
      if (sortBy === 'ar') return b.arBalance - a.arBalance || b.totalSpent - a.totalSpent;
      if (sortBy === 'count') return b.invoiceCount - a.invoiceCount || b.totalSpent - a.totalSpent;
      if (sortBy === 'recent') return b.lastDate.localeCompare(a.lastDate) || b.lastInvoiceNo - a.lastInvoiceNo;
      return b.totalSpent - a.totalSpent;
    });
    return { list, tokens };
  }, [allCustomers, query, sortBy]);

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 sm:max-w-md">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter customers by name or company…"
            aria-label="Filter customers"
            className="h-10 w-full rounded-lg border border-slate-200 bg-white pl-9 pr-8 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#162d4c] focus:outline-none dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100 dark:focus:border-blue-400"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Clear customer filter"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-3">
          <span className="text-xs text-slate-500 tabular-nums dark:text-slate-400">
            <strong className="font-semibold text-slate-900 dark:text-slate-100">
              {formatNumber(filtered.list.length)}
            </strong>{' '}
            customer{filtered.list.length === 1 ? '' : 's'}
          </span>
          <select
            aria-label="Sort customers"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
            className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 focus:border-[#162d4c] focus:outline-none dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
          >
            <option value="spent">Highest total spend</option>
            <option value="ar">Highest A/R balance</option>
            <option value="count">Most invoices</option>
            <option value="recent">Most recent purchase</option>
          </select>
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] border-collapse text-left text-[13.5px]">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold text-slate-500 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-400">
                <th className="px-4 py-2.5">Customer / Company</th>
                <th className="px-4 py-2.5 text-right">Invoices</th>
                <th className="px-4 py-2.5">Last Invoice</th>
                <th className="px-4 py-2.5 text-right">Paid</th>
                <th className="px-4 py-2.5 text-right">A/R Balance</th>
                <th className="px-4 py-2.5 text-right">Total Spend</th>
                <th className="w-10 px-4 py-2.5" aria-label="Open" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {filtered.list.map((c) => (
                <tr
                  key={c.key}
                  tabIndex={0}
                  onClick={() => onSelectCustomer(c.name)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onSelectCustomer(c.name);
                    }
                  }}
                  className="cursor-pointer transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/50"
                >
                  <td className="px-4 py-2.5 font-medium text-slate-900 dark:text-slate-100">
                    <HighlightText text={c.name} tokens={filtered.tokens} />
                    {c.orderCount > 0 && (
                      <span className="ml-2 text-xs font-normal text-amber-700 dark:text-amber-400">
                        · {c.orderCount} on order
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-2.5 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300">
                    {formatNumber(c.invoiceCount)}
                  </td>
                  <td className="whitespace-nowrap px-4 py-2.5 font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
                    {formatDate(c.lastDate)} · #{c.lastInvoiceNo}
                  </td>
                  <td className="px-4 py-2.5 text-right font-mono tabular-nums text-slate-600 dark:text-slate-300">
                    {formatMoney(c.paidAmount)}
                  </td>
                  <td
                    className={`px-4 py-2.5 text-right font-mono tabular-nums ${
                      c.arBalance > 0
                        ? 'font-semibold text-amber-700 dark:text-amber-400'
                        : 'text-slate-400 dark:text-slate-500'
                    }`}
                  >
                    {c.arBalance > 0 ? formatMoney(c.arBalance) : '—'}
                  </td>
                  <td className="px-4 py-2.5 text-right font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                    {formatMoney(c.totalSpent)}
                  </td>
                  <td className="px-4 py-2.5 text-right text-slate-400">
                    <ArrowUpRight className="inline h-4 w-4" aria-hidden="true" />
                  </td>
                </tr>
              ))}
              {filtered.list.length === 0 && (
                <tr>
                  <td
                    colSpan={7}
                    className="px-4 py-12 text-center text-sm text-slate-500 dark:text-slate-400"
                  >
                    No customers match “{query}”.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

interface ItemsDirectoryProps {
  invoices: Invoice[];
  onSelectItem: (itemName: string) => void;
}

export const ItemsDirectory: React.FC<ItemsDirectoryProps> = ({
  invoices,
  onSelectItem,
}) => {
  const [query, setQuery] = useState('');
  const [sortBy, setSortBy] = useState<'revenue' | 'units' | 'buyers' | 'recent'>('revenue');

  const allItems = useMemo(() => aggregateItems(invoices), [invoices]);

  const filtered = useMemo(() => {
    const tokens = query.toLowerCase().split(/\s+/).filter(Boolean);
    const list = tokens.length
      ? allItems.filter((it) => tokens.every((t) => it.key.includes(t)))
      : [...allItems];

    list.sort((a, b) => {
      if (sortBy === 'units') return b.unitsSold - a.unitsSold || b.totalRevenue - a.totalRevenue;
      if (sortBy === 'buyers') return b.buyerCount - a.buyerCount || b.totalRevenue - a.totalRevenue;
      if (sortBy === 'recent') return b.lastDate.localeCompare(a.lastDate);
      return b.totalRevenue - a.totalRevenue;
    });
    return { list, tokens };
  }, [allItems, query, sortBy]);

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 sm:max-w-md">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter by item code or description…"
            aria-label="Filter items"
            className="h-10 w-full rounded-lg border border-slate-200 bg-white pl-9 pr-8 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#162d4c] focus:outline-none dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100 dark:focus:border-blue-400"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Clear item filter"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-3">
          <span className="text-xs text-slate-500 tabular-nums dark:text-slate-400">
            <strong className="font-semibold text-slate-900 dark:text-slate-100">
              {formatNumber(filtered.list.length)}
            </strong>{' '}
            item{filtered.list.length === 1 ? '' : 's'}
          </span>
          <select
            aria-label="Sort items"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
            className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 focus:border-[#162d4c] focus:outline-none dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
          >
            <option value="revenue">Highest sales revenue</option>
            <option value="units">Most units sold</option>
            <option value="buyers">Most buyers</option>
            <option value="recent">Most recently sold</option>
          </select>
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] border-collapse text-left text-[13.5px]">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold text-slate-500 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-400">
                <th className="px-4 py-2.5">Item Code / Description</th>
                <th className="px-4 py-2.5 text-right">Units Sold</th>
                <th className="px-4 py-2.5 text-right">Buyers</th>
                <th className="px-4 py-2.5 text-right">Avg. Unit Price</th>
                <th className="px-4 py-2.5">Last Sold</th>
                <th className="px-4 py-2.5 text-right">Total Revenue</th>
                <th className="w-10 px-4 py-2.5" aria-label="Open" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {filtered.list.map((it) => (
                <tr
                  key={it.key}
                  tabIndex={0}
                  onClick={() => onSelectItem(it.name)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onSelectItem(it.name);
                    }
                  }}
                  className="cursor-pointer transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/50"
                >
                  <td className="px-4 py-2.5 font-mono text-[13px] font-medium text-slate-900 dark:text-slate-100">
                    <HighlightText text={it.name} tokens={filtered.tokens} />
                  </td>
                  <td className="px-4 py-2.5 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300">
                    {formatNumber(it.unitsSold)}
                  </td>
                  <td className="px-4 py-2.5 text-right font-mono tabular-nums text-slate-600 dark:text-slate-400">
                    {formatNumber(it.buyerCount)}
                  </td>
                  <td className="px-4 py-2.5 text-right font-mono tabular-nums text-slate-600 dark:text-slate-400">
                    {it.avgUnitPrice != null ? formatMoney(it.avgUnitPrice) : '—'}
                  </td>
                  <td className="whitespace-nowrap px-4 py-2.5 font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
                    {formatDate(it.lastDate)}
                  </td>
                  <td className="px-4 py-2.5 text-right font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                    {formatMoney(it.totalRevenue)}
                  </td>
                  <td className="px-4 py-2.5 text-right text-slate-400">
                    <ArrowUpRight className="inline h-4 w-4" aria-hidden="true" />
                  </td>
                </tr>
              ))}
              {filtered.list.length === 0 && (
                <tr>
                  <td
                    colSpan={7}
                    className="px-4 py-12 text-center text-sm text-slate-500 dark:text-slate-400"
                  >
                    No items match “{query}”.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
