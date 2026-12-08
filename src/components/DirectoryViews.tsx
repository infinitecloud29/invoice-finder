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

        <div className="flex items-center justify-between gap-3 sm:justify-end">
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
        <table className="w-full table-fixed border-collapse text-left text-[13.5px]">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold text-slate-500 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-400">
              <th className="w-auto px-3 py-2.5 sm:px-4">Customer / Company</th>
              <th className="hidden px-3 py-2.5 text-right sm:table-cell sm:w-[104px] lg:w-[82px] xl:px-4">
                <span className="lg:hidden">Invoices / Last</span>
                <span className="hidden lg:inline">Invoices</span>
              </th>
              <th className="hidden px-3 py-2.5 lg:table-cell lg:w-[154px] xl:px-4">
                Last Invoice
              </th>
              <th className="hidden px-3 py-2.5 text-right lg:table-cell lg:w-[114px] xl:px-4">
                Paid
              </th>
              <th className="hidden px-3 py-2.5 text-right sm:table-cell sm:w-[104px] lg:w-[114px] xl:px-4">
                A/R Balance
              </th>
              <th className="w-[112px] px-3 py-2.5 text-right sm:w-[114px] xl:px-4">
                Total Spend
              </th>
              <th
                className="hidden w-9 px-2 py-2.5 sm:table-cell sm:px-3"
                aria-label="Open"
              />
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
                className="cursor-pointer align-top transition-colors hover:bg-slate-50 sm:align-middle dark:hover:bg-slate-800/50"
              >
                <td className="min-w-0 px-3 py-2.5 sm:px-4">
                  <div className="truncate font-medium text-slate-900 dark:text-slate-100">
                    <HighlightText text={c.name} tokens={filtered.tokens} />
                  </div>
                  {c.orderCount > 0 && (
                    <div className="mt-0.5 text-[11px] font-medium text-amber-700 dark:text-amber-400">
                      {c.orderCount} on order
                    </div>
                  )}
                  {/* Mobile compact summary */}
                  <div className="mt-0.5 truncate font-mono text-[11px] tabular-nums text-slate-500 sm:hidden dark:text-slate-400">
                    {formatNumber(c.invoiceCount)} inv · {formatDate(c.lastDate)} · Paid{' '}
                    {formatMoney(c.paidAmount)}
                  </div>
                  {/* Tablet compact Paid figure */}
                  <div className="mt-0.5 hidden truncate font-mono text-[11px] tabular-nums text-slate-500 sm:block lg:hidden dark:text-slate-400">
                    Paid {formatMoney(c.paidAmount)}
                  </div>
                </td>

                <td className="hidden px-3 py-2.5 text-right font-mono tabular-nums text-slate-700 sm:table-cell xl:px-4 dark:text-slate-300">
                  <div>{formatNumber(c.invoiceCount)}</div>
                  <div className="mt-0.5 text-[11px] text-slate-500 lg:hidden dark:text-slate-400">
                    {formatDate(c.lastDate)}
                  </div>
                </td>

                <td className="hidden whitespace-nowrap px-3 py-2.5 font-mono text-xs tabular-nums text-slate-500 lg:table-cell xl:px-4 dark:text-slate-400">
                  {formatDate(c.lastDate)} · #{c.lastInvoiceNo}
                </td>

                <td className="hidden px-3 py-2.5 text-right font-mono tabular-nums text-slate-600 lg:table-cell xl:px-4 dark:text-slate-300">
                  {formatMoney(c.paidAmount)}
                </td>

                <td
                  className={`hidden px-3 py-2.5 text-right font-mono tabular-nums sm:table-cell xl:px-4 ${
                    c.arBalance > 0
                      ? 'font-semibold text-amber-700 dark:text-amber-400'
                      : 'text-slate-400 dark:text-slate-500'
                  }`}
                >
                  {c.arBalance > 0 ? formatMoney(c.arBalance) : '—'}
                </td>

                <td className="px-3 py-2.5 text-right font-mono tabular-nums xl:px-4">
                  <div className="font-semibold text-slate-900 dark:text-slate-100">
                    {formatMoney(c.totalSpent)}
                  </div>
                  {c.arBalance > 0 && (
                    <div className="mt-0.5 text-[11px] font-semibold text-amber-700 sm:hidden dark:text-amber-400">
                      A/R {formatMoney(c.arBalance)}
                    </div>
                  )}
                </td>

                <td className="hidden px-2 py-2.5 text-right text-slate-400 sm:table-cell sm:px-3">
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

        <div className="flex items-center justify-between gap-3 sm:justify-end">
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
        <table className="w-full table-fixed border-collapse text-left text-[13.5px]">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold text-slate-500 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-400">
              <th className="w-auto px-3 py-2.5 sm:px-4">Item Code / Description</th>
              <th className="hidden px-3 py-2.5 text-right sm:table-cell sm:w-[98px] lg:w-[92px] xl:px-4">
                <span className="lg:hidden">Units / Buyers</span>
                <span className="hidden lg:inline">Units Sold</span>
              </th>
              <th className="hidden px-3 py-2.5 text-right lg:table-cell lg:w-[74px] xl:px-4">
                Buyers
              </th>
              <th className="hidden px-3 py-2.5 text-right sm:table-cell sm:w-[106px] lg:w-[114px] xl:px-4">
                Avg. Price
              </th>
              <th className="hidden px-3 py-2.5 lg:table-cell lg:w-[112px] xl:px-4">
                Last Sold
              </th>
              <th className="w-[112px] px-3 py-2.5 text-right sm:w-[118px] xl:px-4">
                Total Revenue
              </th>
              <th
                className="hidden w-9 px-2 py-2.5 sm:table-cell sm:px-3"
                aria-label="Open"
              />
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
                className="cursor-pointer align-top transition-colors hover:bg-slate-50 sm:align-middle dark:hover:bg-slate-800/50"
              >
                <td className="min-w-0 px-3 py-2.5 font-mono text-[13px] font-medium text-slate-900 sm:px-4 dark:text-slate-100">
                  <div className="truncate">
                    <HighlightText text={it.name} tokens={filtered.tokens} />
                  </div>
                  {/* Mobile compact summary */}
                  <div className="mt-0.5 truncate text-[11px] font-normal tabular-nums text-slate-500 sm:hidden dark:text-slate-400">
                    {formatNumber(it.unitsSold)} units · {formatNumber(it.buyerCount)} buyers
                    {it.avgUnitPrice != null ? ` · Avg ${formatMoney(it.avgUnitPrice)}` : ''}
                  </div>
                  {/* Tablet compact Last Sold */}
                  <div className="mt-0.5 hidden truncate text-[11px] font-normal tabular-nums text-slate-500 sm:block lg:hidden dark:text-slate-400">
                    Last sold {formatDate(it.lastDate)}
                  </div>
                </td>

                <td className="hidden px-3 py-2.5 text-right font-mono tabular-nums text-slate-700 sm:table-cell xl:px-4 dark:text-slate-300">
                  <div>{formatNumber(it.unitsSold)}</div>
                  <div className="mt-0.5 text-[11px] text-slate-500 lg:hidden dark:text-slate-400">
                    {formatNumber(it.buyerCount)} buyer{it.buyerCount === 1 ? '' : 's'}
                  </div>
                </td>

                <td className="hidden px-3 py-2.5 text-right font-mono tabular-nums text-slate-600 lg:table-cell xl:px-4 dark:text-slate-400">
                  {formatNumber(it.buyerCount)}
                </td>

                <td className="hidden px-3 py-2.5 text-right font-mono tabular-nums text-slate-600 sm:table-cell xl:px-4 dark:text-slate-400">
                  {it.avgUnitPrice != null ? formatMoney(it.avgUnitPrice) : '—'}
                </td>

                <td className="hidden whitespace-nowrap px-3 py-2.5 font-mono text-xs tabular-nums text-slate-500 lg:table-cell xl:px-4 dark:text-slate-400">
                  {formatDate(it.lastDate)}
                </td>

                <td className="px-3 py-2.5 text-right font-mono tabular-nums xl:px-4">
                  <div className="font-semibold text-slate-900 dark:text-slate-100">
                    {formatMoney(it.totalRevenue)}
                  </div>
                  <div className="mt-0.5 text-[11px] font-normal text-slate-500 sm:hidden dark:text-slate-400">
                    {formatDate(it.lastDate)}
                  </div>
                </td>

                <td className="hidden px-2 py-2.5 text-right text-slate-400 sm:table-cell sm:px-3">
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
  );
};
