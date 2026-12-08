import React from 'react';
import { Database } from 'lucide-react';
import type { WorkspaceTab } from '../types/invoice';
import { formatNumber } from '../utils/invoiceEngine';

interface TopBarProps {
  activeTab: WorkspaceTab;
  onTabChange: (tab: WorkspaceTab) => void;
  onOpenData: () => void;
  totalInvoices: number;
}

const NAV_ITEMS: Array<{ id: WorkspaceTab; label: string }> = [
  { id: 'invoices', label: 'All Invoices' },
  { id: 'ar', label: 'A/R Balances' },
  { id: 'customers', label: 'Customers' },
  { id: 'items', label: 'Items' },
];

export const TopBar: React.FC<TopBarProps> = ({
  activeTab,
  onTabChange,
  onOpenData,
  totalInvoices,
}) => {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-md dark:border-slate-800 dark:bg-slate-950/95">
      <div className="mx-auto flex h-14 max-w-[1280px] items-center justify-between gap-8 px-4 sm:px-6">
        <button
          type="button"
          onClick={() => onTabChange('invoices')}
          className="font-display shrink-0 whitespace-nowrap text-left text-[17px] font-bold tracking-tight text-slate-900 transition-colors hover:text-[#162d4c] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#162d4c] dark:text-slate-100 dark:hover:text-blue-300 dark:focus-visible:outline-blue-400"
        >
          Invoice Finder
        </button>

        <nav
          aria-label="Workspace sections"
          className="hidden items-center gap-6 md:flex"
        >
          {NAV_ITEMS.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onTabChange(item.id)}
                aria-current={active ? 'page' : undefined}
                className={`relative shrink-0 whitespace-nowrap py-4 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#162d4c] dark:focus-visible:outline-blue-400 ${
                  active
                    ? 'text-[#162d4c] dark:text-blue-300'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                }`}
              >
                {item.label}
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 bottom-0 h-[2px] bg-[#162d4c] dark:bg-blue-400"
                  />
                )}
              </button>
            );
          })}
        </nav>

        <div className="shrink-0">
          <button
            type="button"
            onClick={onOpenData}
            className="inline-flex h-9 shrink-0 items-center gap-2 whitespace-nowrap rounded-lg bg-[#162d4c] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#1e3a61] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#162d4c] dark:bg-blue-500 dark:text-slate-950 dark:hover:bg-blue-400 dark:focus-visible:outline-blue-400"
          >
            <Database className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Import & Data</span>
            {totalInvoices > 0 && (
              <span className="font-mono tabular-nums opacity-80">
                ({formatNumber(totalInvoices)})
              </span>
            )}
          </button>
        </div>
      </div>
    </header>
  );
};
