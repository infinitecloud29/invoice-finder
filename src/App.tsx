import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Download,
  Filter,
  LayoutGrid,
  List,
  Moon,
  Search,
  Sun,
  X,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import { onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth';
import { DataManagerModal } from './components/DataManagerModal';
import { CustomersDirectory, ItemsDirectory } from './components/DirectoryViews';
import { InvoiceCard } from './components/InvoiceCard';
import { InvoiceDrawer } from './components/InvoiceDrawer';
import { InvoiceTable } from './components/InvoiceTable';
import { Pagination } from './components/Pagination';
import { SignInScreen } from './components/SignInScreen';
import { SummaryStrip } from './components/SummaryStrip';
import { TopBar } from './components/TopBar';
import { SAMPLE_NAME } from './data/sampleRows';
import { auth, googleProvider } from './lib/firebase';
import type {
  FilterState,
  Invoice,
  PaymentFilter,
  PersistedStore,
  SearchScope,
  SortOption,
  StatusFilter,
  ViewMode,
  WorkspaceTab,
} from './types/invoice';
import {
  clearAllCloudDatasets,
  deleteCloudDatasetByName,
  loadCloudStore,
  saveCloudDataset,
  setCloudHideSample,
} from './utils/cloudStorage';
import {
  MONTHS_LONG,
  buildInvoices,
  exportInvoicesCsv,
  filterAndSortInvoices,
  formatMoney,
  formatNumber,
  parseSpreadsheetFile,
  round2,
} from './utils/invoiceEngine';
import { loadPersistedStore, savePersistedStore } from './utils/storage';

const PLACEHOLDERS: Record<SearchScope, string> = {
  all: 'Search by customer, item code, invoice number, or seller…',
  customer: 'Type a customer or company name…',
  item: 'Type an item code or description, e.g. JL-SP-007…',
  invoice: 'Type an invoice number, e.g. 15208…',
};

const PAYMENT_LABELS: Record<Exclude<PaymentFilter, ''>, string> = {
  cash: 'Cash',
  card: 'Card',
  check: 'Check',
  ar: 'A/R balance',
  none: 'No payment recorded',
};

const DEFAULT_FILTERS: FilterState = {
  q: '',
  scope: 'all',
  year: '',
  month: '',
  pay: '',
  status: '',
  seller: '',
  sort: 'new',
  view: 'cards',
  page: 1,
  size: 12,
};

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [guestMode, setGuestMode] = useState(false);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [store, setStore] = useState<PersistedStore>({
    datasets: {},
    hideSample: false,
  });
  const [isLoaded, setIsLoaded] = useState(false);
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('invoices');
  const [filters, setFilters] = useState<FilterState>(DEFAULT_FILTERS);
  const [searchDraft, setSearchDraft] = useState('');
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const [dataModalOpen, setDataModalOpen] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    const saved = localStorage.getItem('invoice-finder-theme');
    if (saved === 'dark') return true;
    if (saved === 'light') return false;
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  });

  const searchInputRef = useRef<HTMLInputElement>(null);
  const toastTimerRef = useRef<number | null>(null);
  const resultsTopRef = useRef<HTMLDivElement>(null);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToastMsg(null), 3500);
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) root.classList.add('dark');
    else root.classList.remove('dark');
    try {
      localStorage.setItem('invoice-finder-theme', darkMode ? 'dark' : 'light');
    } catch {
      // Ignore localStorage failures
    }
  }, [darkMode]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      if (nextUser) {
        setAuthError(null);
      }
      setAuthReady(true);
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (!authReady) return;
    if (!user && !guestMode) {
      setStore({ datasets: {}, hideSample: false });
      setIsLoaded(false);
      return;
    }

    let active = true;
    setIsLoaded(false);

    if (user) {
      loadCloudStore(user)
        .then((loaded) => {
          if (!active) return;
          setStore(loaded);
          setIsLoaded(true);
        })
        .catch(() => {
          if (!active) return;
          setIsLoaded(true);
          showToast('Could not load synced data from your account.');
        });
    } else {
      loadPersistedStore().then((loaded) => {
        if (!active) return;
        setStore(loaded);
        setIsLoaded(true);
      });
    }

    return () => {
      active = false;
    };
  }, [authReady, user, guestMode, showToast]);

  // Debounce search text -> filters.q
  useEffect(() => {
    const t = window.setTimeout(() => {
      setFilters((prev) =>
        prev.q === searchDraft ? prev : { ...prev, q: searchDraft, page: 1 },
      );
    }, 100);
    return () => window.clearTimeout(t);
  }, [searchDraft]);

  // Global "/" shortcut to focus search
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (
        e.key === '/' &&
        !['INPUT', 'SELECT', 'TEXTAREA'].includes(
          (document.activeElement?.tagName || '').toUpperCase(),
        ) &&
        !selectedKey &&
        !dataModalOpen
      ) {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selectedKey, dataModalOpen]);

  const allInvoices = useMemo(
    () => buildInvoices(store.datasets, store.hideSample),
    [store.datasets, store.hideSample],
  );

  const availableYears = useMemo(
    () => Array.from(new Set(allInvoices.map((i) => i.y))).sort((a, b) => b - a),
    [allInvoices],
  );

  const availableSellers = useMemo(
    () =>
      Array.from(
        new Set(allInvoices.map((i) => i.by).filter(Boolean)),
      ).sort(),
    [allInvoices],
  );

  // Effective filter state adapts for A/R tab
  const effectiveFilters = useMemo<FilterState>(() => {
    if (activeTab === 'ar') {
      return {
        ...filters,
        pay: 'ar',
        sort: filters.sort === 'new' ? 'ar' : filters.sort,
      };
    }
    return filters;
  }, [activeTab, filters]);

  const { filtered, tokens } = useMemo(
    () => filterAndSortInvoices(allInvoices, effectiveFilters),
    [allInvoices, effectiveFilters],
  );

  // Outstanding A/R accounts summary for A/R tab
  const arCustomerBreakdown = useMemo(() => {
    if (activeTab !== 'ar') return [];
    const map = new Map<string, { name: string; count: number; balance: number }>();
    for (const inv of allInvoices) {
      if (inv.kind !== 'sale' || !(inv.ar > 0)) continue;
      const cur = map.get(inv.hCust);
      if (!cur) {
        map.set(inv.hCust, { name: inv.cust, count: 1, balance: inv.ar });
      } else {
        cur.count += 1;
        cur.balance = round2(cur.balance + inv.ar);
      }
    }
    return Array.from(map.values()).sort((a, b) => b.balance - a.balance);
  }, [activeTab, allInvoices]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / filters.size));
  const safePage = Math.min(Math.max(1, filters.page), totalPages);
  const pageStart = (safePage - 1) * filters.size;
  const pageInvoices = useMemo(
    () => filtered.slice(pageStart, pageStart + filters.size),
    [filtered, pageStart, filters.size],
  );

  const selectedIndex = useMemo(
    () => (selectedKey ? filtered.findIndex((i) => i.key === selectedKey) : -1),
    [filtered, selectedKey],
  );
  const selectedInvoice =
    selectedIndex >= 0
      ? filtered[selectedIndex]
      : selectedKey
        ? allInvoices.find((i) => i.key === selectedKey) ?? null
        : null;

  const handleSignIn = async () => {
    setIsSigningIn(true);
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
      setGuestMode(false);
      showToast('Signed in');
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code || '';
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        setAuthError('Sign-in popup was closed before completing.');
      } else if (code === 'auth/popup-blocked') {
        setAuthError('Popup was blocked by your browser. Please allow popups and try again.');
      } else {
        setAuthError('Could not sign in with Google. Please try again.');
      }
      if (!user && guestMode) {
        showToast('Sign-in was cancelled.');
      }
    } finally {
      setIsSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    try {
      await signOut(auth);
      setGuestMode(false);
      setSelectedKey(null);
      setDataModalOpen(false);
      setStore({ datasets: {}, hideSample: false });
      showToast('Signed out');
    } catch {
      showToast('Could not sign out. Please try again.');
    }
  };

  const persistLocalStore = useCallback(
    async (next: PersistedStore) => {
      setStore(next);
      const ok = await savePersistedStore(next);
      if (!ok) {
        showToast('Could not persist in browser storage. Changes apply for this session.');
      }
    },
    [showToast],
  );

  const handleImportFiles = async (fileList: FileList) => {
    let importedRows = 0;
    let skipped = 0;
    const nextDatasets = { ...store.datasets };

    for (const file of Array.from(fileList)) {
      try {
        const rows = await parseSpreadsheetFile(file);
        if (user) {
          await saveCloudDataset(user.uid, file.name, rows);
        }
        nextDatasets[file.name] = rows;
        importedRows += rows.length;
      } catch (err) {
        skipped += 1;
        const msg = err instanceof Error ? err.message : 'Failed to parse file';
        showToast(`${file.name}: ${msg}`);
      }
    }

    if (importedRows > 0) {
      if (user) {
        setStore((prev) => ({ ...prev, datasets: nextDatasets }));
      } else {
        await persistLocalStore({ ...store, datasets: nextDatasets });
      }
      showToast(
        `Imported ${formatNumber(importedRows)} rows${
          skipped ? ` (${skipped} file skipped)` : ''
        }`,
      );
    }
  };

  const handleRemoveDataset = async (name: string) => {
    if (name === SAMPLE_NAME) {
      if (user) {
        await setCloudHideSample(user.uid, true);
        setStore((prev) => ({ ...prev, hideSample: true }));
      } else {
        await persistLocalStore({ ...store, hideSample: true });
      }
      showToast('Removed sample dataset');
    } else {
      const nextDatasets = { ...store.datasets };
      delete nextDatasets[name];
      if (user) {
        await deleteCloudDatasetByName(user.uid, name);
        setStore((prev) => ({ ...prev, datasets: nextDatasets }));
      } else {
        await persistLocalStore({ ...store, datasets: nextDatasets });
      }
      showToast(`Removed ${name}`);
    }
  };

  const handleRestoreSample = async () => {
    if (user) {
      await setCloudHideSample(user.uid, false);
      setStore((prev) => ({ ...prev, hideSample: false }));
    } else {
      await persistLocalStore({ ...store, hideSample: false });
    }
    showToast('Restored sample dataset');
  };

  const handleClearImported = async () => {
    if (user) {
      await clearAllCloudDatasets(user.uid);
      setStore((prev) => ({ ...prev, datasets: {} }));
    } else {
      await persistLocalStore({ ...store, datasets: {} });
    }
    showToast('Cleared imported datasets');
  };

  const resetFilters = () => {
    setSearchDraft('');
    setFilters((prev) => ({
      ...DEFAULT_FILTERS,
      view: prev.view,
      size: prev.size,
      sort: prev.sort,
    }));
  };

  const jumpToSearch = (scope: SearchScope, query: string) => {
    setSelectedKey(null);
    setActiveTab('invoices');
    setSearchDraft(query);
    setFilters((prev) => ({
      ...prev,
      scope,
      q: query,
      year: '',
      month: '',
      pay: '',
      status: '',
      seller: '',
      page: 1,
    }));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const activeFilterCount = [
    filters.year,
    filters.month,
    activeTab === 'ar' ? '' : filters.pay,
    filters.status,
    filters.seller,
  ].filter(Boolean).length;

  const hasAnyFilter = Boolean(
    filters.q ||
      filters.year ||
      filters.month ||
      (activeTab !== 'ar' && filters.pay) ||
      filters.status ||
      filters.seller,
  );

  const showItemHits =
    tokens.length > 0 && (filters.scope === 'all' || filters.scope === 'item');

  const isDirectoryTab = activeTab === 'customers' || activeTab === 'items';

  if (!authReady) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f6f7f9] text-slate-500 dark:bg-[#0b111b] dark:text-slate-400">
        <div className="text-sm font-medium">Loading workspace…</div>
      </div>
    );
  }

  if (!user && !guestMode) {
    return (
      <>
        <SignInScreen
          onSignIn={() => void handleSignIn()}
          onContinueLocal={() => {
            setAuthError(null);
            setGuestMode(true);
          }}
          isSigningIn={isSigningIn}
          errorMessage={authError}
          darkMode={darkMode}
          onToggleDark={() => setDarkMode((d) => !d)}
        />
        {toastMsg && (
          <div
            role="status"
            className="fixed bottom-5 left-1/2 z-[60] -translate-x-1/2 rounded-lg bg-slate-900 px-4 py-2.5 text-xs font-medium text-white shadow-lg dark:bg-slate-100 dark:text-slate-950"
          >
            {toastMsg}
          </div>
        )}
      </>
    );
  }

  return (
    <div className="min-h-screen bg-[#f6f7f9] text-slate-900 dark:bg-[#0b111b] dark:text-slate-100">
      <TopBar
        activeTab={activeTab}
        onTabChange={(tab) => {
          setActiveTab(tab);
          setFilters((prev) => ({ ...prev, page: 1 }));
        }}
        onOpenData={() => setDataModalOpen(true)}
        totalInvoices={allInvoices.length}
        user={user}
        onSignIn={() => void handleSignIn()}
        onSignOut={() => void handleSignOut()}
      />

      <main className="mx-auto max-w-[1360px] px-2.5 pb-12 pt-3 sm:px-4 sm:pt-4 lg:px-5">
        {/* Mobile Workspace Tab Switcher */}
        <div
          role="tablist"
          aria-label="Workspace sections"
          className="mb-4 grid grid-cols-4 gap-1 rounded-xl border border-slate-200 bg-white p-1 md:hidden dark:border-slate-800 dark:bg-slate-900"
        >
          {(
            [
              ['invoices', 'Invoices'],
              ['ar', 'A/R'],
              ['customers', 'Customers'],
              ['items', 'Items'],
            ] as Array<[WorkspaceTab, string]>
          ).map(([id, label]) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                role="tab"
                type="button"
                aria-selected={active}
                onClick={() => {
                  setActiveTab(id);
                  setFilters((prev) => ({ ...prev, page: 1 }));
                }}
                className={`rounded-lg py-1.5 text-xs font-semibold transition-colors ${
                  active
                    ? 'bg-[#162d4c] text-white dark:bg-blue-500 dark:text-slate-950'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>

        {/* Directory Views (Customers / Items) */}
        {isDirectoryTab ? (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h1 className="font-display text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
                  {activeTab === 'customers' ? 'Customer Directory' : 'Item Sales Index'}
                </h1>
                <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
                  {activeTab === 'customers'
                    ? 'Select any customer to inspect their invoices and payment history.'
                    : 'Select any item code to see every invoice and buyer for that product.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDarkMode((d) => !d)}
                aria-label={darkMode ? 'Switch to light theme' : 'Switch to dark theme'}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 transition-colors hover:border-slate-400 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-slate-600"
              >
                {darkMode ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
                <span>{darkMode ? 'Light' : 'Dark'}</span>
              </button>
            </div>

            {!isLoaded ? (
              <div className="h-64 animate-pulse rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900" />
            ) : allInvoices.length === 0 ? (
              <div className="rounded-xl border border-slate-200 bg-white px-6 py-16 text-center dark:border-slate-800 dark:bg-slate-900">
                <h2 className="font-display text-lg font-semibold">No invoice data loaded</h2>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                  Import an Excel or CSV file to build your customer and item directories.
                </p>
                <button
                  type="button"
                  onClick={() => setDataModalOpen(true)}
                  className="mt-4 inline-flex h-9 items-center rounded-lg bg-[#162d4c] px-4 text-xs font-semibold text-white hover:bg-[#1e3a61] dark:bg-blue-500 dark:text-slate-950"
                >
                  Open Data Manager
                </button>
              </div>
            ) : activeTab === 'customers' ? (
              <CustomersDirectory
                invoices={allInvoices}
                onSelectCustomer={(name) => jumpToSearch('customer', name)}
              />
            ) : (
              <ItemsDirectory
                invoices={allInvoices}
                onSelectItem={(item) => jumpToSearch('item', item)}
              />
            )}
          </div>
        ) : (
          /* Invoices & A/R Balances Workspace */
          <div className="space-y-4">
            {/* Search Bar */}
            <div className="relative" role="search">
              <Search
                className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <label htmlFor="invoice-search" className="sr-only">
                Search invoices
              </label>
              <input
                ref={searchInputRef}
                id="invoice-search"
                type="search"
                value={searchDraft}
                onChange={(e) => setSearchDraft(e.target.value)}
                placeholder={PLACEHOLDERS[filters.scope]}
                autoComplete="off"
                spellCheck={false}
                enterKeyHint="search"
                className="h-12 w-full rounded-xl border border-slate-200 bg-white pl-12 pr-14 text-[15px] text-slate-900 shadow-xs transition-colors placeholder:text-slate-400 focus:border-[#162d4c] focus:outline-none focus:ring-2 focus:ring-[#162d4c]/15 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100 dark:focus:border-blue-400 dark:focus:ring-blue-400/20"
              />
              {searchDraft ? (
                <button
                  type="button"
                  onClick={() => {
                    setSearchDraft('');
                    searchInputRef.current?.focus();
                  }}
                  aria-label="Clear search"
                  className="absolute right-3 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-md bg-slate-100 text-slate-500 transition-colors hover:bg-slate-200 hover:text-slate-800 dark:bg-slate-800 dark:text-slate-400 dark:hover:bg-slate-700"
                >
                  <X className="h-4 w-4" />
                </button>
              ) : (
                <kbd
                  aria-hidden="true"
                  className="pointer-events-none absolute right-3.5 top-1/2 hidden -translate-y-1/2 rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 font-mono text-[11px] font-medium text-slate-400 sm:inline-block dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400"
                >
                  /
                </kbd>
              )}
            </div>

            {/* Scope + Filter + View Toolbar */}
            <div className="flex flex-wrap items-center gap-2.5">
              {/* Scope Segmented Control */}
              <div
                role="group"
                aria-label="Search scope"
                className="inline-flex max-w-full rounded-lg border border-slate-200 bg-white p-0.5 dark:border-slate-800 dark:bg-slate-900"
              >
                {(
                  [
                    ['all', 'All'],
                    ['customer', 'Customer'],
                    ['item', 'Item'],
                    ['invoice', 'Invoice No.'],
                  ] as Array<[SearchScope, string]>
                ).map(([val, label]) => {
                  const active = filters.scope === val;
                  return (
                    <button
                      key={val}
                      type="button"
                      aria-pressed={active}
                      onClick={() => {
                        setFilters((prev) => ({ ...prev, scope: val, page: 1 }));
                        searchInputRef.current?.focus();
                      }}
                      className={`whitespace-nowrap rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors sm:px-3 ${
                        active
                          ? 'bg-[#162d4c] text-white dark:bg-blue-500 dark:text-slate-950'
                          : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>

              {/* Mobile Filters Toggle */}
              <button
                type="button"
                onClick={() => setMobileFiltersOpen((o) => !o)}
                aria-expanded={mobileFiltersOpen}
                className={`inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold sm:hidden ${
                  activeFilterCount > 0
                    ? 'border-[#162d4c] bg-blue-50 text-[#162d4c] dark:border-blue-400 dark:bg-blue-950/40 dark:text-blue-300'
                    : 'border-slate-200 bg-white text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200'
                }`}
              >
                <Filter className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Filters{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}</span>
              </button>

              {/* Filter Selects */}
              <div
                className={`${
                  mobileFiltersOpen ? 'grid' : 'hidden'
                } w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:flex-wrap sm:items-center`}
              >
                <select
                  aria-label="Filter by year"
                  value={filters.year}
                  onChange={(e) =>
                    setFilters((prev) => ({ ...prev, year: e.target.value, page: 1 }))
                  }
                  className={`h-9 rounded-lg border px-2.5 text-xs font-medium focus:border-[#162d4c] focus:outline-none dark:focus:border-blue-400 ${
                    filters.year
                      ? 'border-[#162d4c] bg-blue-50/70 text-[#162d4c] dark:border-blue-400 dark:bg-blue-950/40 dark:text-blue-200'
                      : 'border-slate-200 bg-white text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200'
                  }`}
                >
                  <option value="">All years</option>
                  {availableYears.map((y) => (
                    <option key={y} value={String(y)}>
                      {y}
                    </option>
                  ))}
                </select>

                <select
                  aria-label="Filter by month"
                  value={filters.month}
                  onChange={(e) =>
                    setFilters((prev) => ({ ...prev, month: e.target.value, page: 1 }))
                  }
                  className={`h-9 rounded-lg border px-2.5 text-xs font-medium focus:border-[#162d4c] focus:outline-none dark:focus:border-blue-400 ${
                    filters.month
                      ? 'border-[#162d4c] bg-blue-50/70 text-[#162d4c] dark:border-blue-400 dark:bg-blue-950/40 dark:text-blue-200'
                      : 'border-slate-200 bg-white text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200'
                  }`}
                >
                  <option value="">All months</option>
                  {MONTHS_LONG.map((m, idx) => (
                    <option key={m} value={String(idx + 1)}>
                      {m}
                    </option>
                  ))}
                </select>

                {activeTab !== 'ar' && (
                  <select
                    aria-label="Filter by payment method"
                    value={filters.pay}
                    onChange={(e) =>
                      setFilters((prev) => ({
                        ...prev,
                        pay: e.target.value as PaymentFilter,
                        page: 1,
                      }))
                    }
                    className={`h-9 rounded-lg border px-2.5 text-xs font-medium focus:border-[#162d4c] focus:outline-none dark:focus:border-blue-400 ${
                      filters.pay
                        ? 'border-[#162d4c] bg-blue-50/70 text-[#162d4c] dark:border-blue-400 dark:bg-blue-950/40 dark:text-blue-200'
                        : 'border-slate-200 bg-white text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200'
                    }`}
                  >
                    <option value="">Any payment</option>
                    <option value="cash">Cash</option>
                    <option value="card">Card</option>
                    <option value="check">Check</option>
                    <option value="ar">A/R balance</option>
                    <option value="none">No payment recorded</option>
                  </select>
                )}

                <select
                  aria-label="Filter by status"
                  value={filters.status}
                  onChange={(e) =>
                    setFilters((prev) => ({
                      ...prev,
                      status: e.target.value as StatusFilter,
                      page: 1,
                    }))
                  }
                  className={`h-9 rounded-lg border px-2.5 text-xs font-medium focus:border-[#162d4c] focus:outline-none dark:focus:border-blue-400 ${
                    filters.status
                      ? 'border-[#162d4c] bg-blue-50/70 text-[#162d4c] dark:border-blue-400 dark:bg-blue-950/40 dark:text-blue-200'
                      : 'border-slate-200 bg-white text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200'
                  }`}
                >
                  <option value="">Any status</option>
                  <option value="Served">Served</option>
                  <option value="Order">On order</option>
                </select>

                <select
                  aria-label="Filter by seller"
                  value={filters.seller}
                  onChange={(e) =>
                    setFilters((prev) => ({ ...prev, seller: e.target.value, page: 1 }))
                  }
                  className={`h-9 rounded-lg border px-2.5 text-xs font-medium focus:border-[#162d4c] focus:outline-none dark:focus:border-blue-400 ${
                    filters.seller
                      ? 'border-[#162d4c] bg-blue-50/70 text-[#162d4c] dark:border-blue-400 dark:bg-blue-950/40 dark:text-blue-200'
                      : 'border-slate-200 bg-white text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200'
                  }`}
                >
                  <option value="">Any seller</option>
                  {availableSellers.map((s) => (
                    <option key={s} value={s}>
                      Sold by {s}
                    </option>
                  ))}
                </select>

                <select
                  aria-label="Sort results"
                  value={effectiveFilters.sort}
                  onChange={(e) =>
                    setFilters((prev) => ({
                      ...prev,
                      sort: e.target.value as SortOption,
                      page: 1,
                    }))
                  }
                  className="h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 focus:border-[#162d4c] focus:outline-none dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:focus:border-blue-400"
                >
                  <option value="new">Newest first</option>
                  <option value="old">Oldest first</option>
                  <option value="high">Highest amount</option>
                  <option value="low">Lowest amount</option>
                  <option value="ar">Highest A/R balance</option>
                </select>
              </div>

              <div className="ml-auto flex items-center gap-2">
                {filtered.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      exportInvoicesCsv(filtered);
                      showToast(`Exported ${formatNumber(filtered.length)} invoices to CSV`);
                    }}
                    title="Export current results to CSV"
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 transition-colors hover:border-slate-400 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-slate-600"
                  >
                    <Download className="h-3.5 w-3.5" aria-hidden="true" />
                    <span className="hidden sm:inline">Export CSV</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setDarkMode((d) => !d)}
                  aria-label={darkMode ? 'Switch to light theme' : 'Switch to dark theme'}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 transition-colors hover:border-slate-400 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-slate-600"
                >
                  {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
                </button>

                <div
                  role="group"
                  aria-label="View mode"
                  className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 dark:border-slate-800 dark:bg-slate-900"
                >
                  {(
                    [
                      ['cards', 'Cards', LayoutGrid],
                      ['table', 'List', List],
                    ] as Array<[ViewMode, string, React.ComponentType<{ className?: string }>]>
                  ).map(([val, label, Icon]) => {
                    const active = filters.view === val;
                    return (
                      <button
                        key={val}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setFilters((prev) => ({ ...prev, view: val }))}
                        className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                          active
                            ? 'bg-[#162d4c] text-white dark:bg-blue-500 dark:text-slate-950'
                            : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                        }`}
                      >
                        <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Active Filters Strip */}
            {hasAnyFilter && (
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="text-slate-500 dark:text-slate-400">Active filters:</span>
                {filters.q && (
                  <button
                    type="button"
                    onClick={() => setSearchDraft('')}
                    className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-1 font-medium text-slate-700 hover:border-slate-400 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
                  >
                    <span>
                      {filters.scope === 'all' ? 'Search' : filters.scope}: “{filters.q}”
                    </span>
                    <X className="h-3 w-3 text-slate-400" />
                  </button>
                )}
                {filters.year && (
                  <button
                    type="button"
                    onClick={() => setFilters((p) => ({ ...p, year: '', page: 1 }))}
                    className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-1 font-medium text-slate-700 hover:border-slate-400 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
                  >
                    <span>Year: {filters.year}</span>
                    <X className="h-3 w-3 text-slate-400" />
                  </button>
                )}
                {filters.month && (
                  <button
                    type="button"
                    onClick={() => setFilters((p) => ({ ...p, month: '', page: 1 }))}
                    className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-1 font-medium text-slate-700 hover:border-slate-400 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
                  >
                    <span>Month: {MONTHS_LONG[Number(filters.month) - 1]}</span>
                    <X className="h-3 w-3 text-slate-400" />
                  </button>
                )}
                {activeTab !== 'ar' && filters.pay && (
                  <button
                    type="button"
                    onClick={() => setFilters((p) => ({ ...p, pay: '', page: 1 }))}
                    className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-1 font-medium text-slate-700 hover:border-slate-400 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
                  >
                    <span>Payment: {PAYMENT_LABELS[filters.pay]}</span>
                    <X className="h-3 w-3 text-slate-400" />
                  </button>
                )}
                {filters.status && (
                  <button
                    type="button"
                    onClick={() => setFilters((p) => ({ ...p, status: '', page: 1 }))}
                    className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-1 font-medium text-slate-700 hover:border-slate-400 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
                  >
                    <span>Status: {filters.status}</span>
                    <X className="h-3 w-3 text-slate-400" />
                  </button>
                )}
                {filters.seller && (
                  <button
                    type="button"
                    onClick={() => setFilters((p) => ({ ...p, seller: '', page: 1 }))}
                    className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-1 font-medium text-slate-700 hover:border-slate-400 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
                  >
                    <span>Seller: {filters.seller}</span>
                    <X className="h-3 w-3 text-slate-400" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={resetFilters}
                  className="ml-1 font-semibold text-[#162d4c] hover:underline dark:text-blue-400"
                >
                  Clear all
                </button>
              </div>
            )}

            {/* A/R Accounts Quick Breakdown (only in A/R Balances tab) */}
            {activeTab === 'ar' && arCustomerBreakdown.length > 0 && (
              <section
                aria-label="Accounts with unpaid balances"
                className="rounded-xl border border-amber-200 bg-amber-50/50 p-4 dark:border-amber-900/50 dark:bg-amber-950/20"
              >
                <div className="mb-2.5 flex items-center justify-between gap-2">
                  <h2 className="font-display text-sm font-semibold text-amber-950 dark:text-amber-200">
                    Outstanding A/R by customer ({arCustomerBreakdown.length})
                  </h2>
                  <span className="text-xs text-amber-800 dark:text-amber-300">
                    Click an account to filter
                  </span>
                </div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
                  {arCustomerBreakdown.map((acc) => (
                    <button
                      key={acc.name}
                      type="button"
                      onClick={() => {
                        setSearchDraft(acc.name);
                        setFilters((prev) => ({
                          ...prev,
                          scope: 'customer',
                          q: acc.name,
                          page: 1,
                        }));
                      }}
                      className="flex items-center justify-between gap-2 rounded-lg border border-amber-200/80 bg-white px-3 py-2 text-left text-xs transition-colors hover:border-amber-400 dark:border-amber-900/60 dark:bg-slate-900 dark:hover:border-amber-700"
                    >
                      <div className="min-w-0">
                        <div className="truncate font-semibold text-slate-900 dark:text-slate-100">
                          {acc.name}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">
                          {acc.count} invoice{acc.count > 1 ? 's' : ''}
                        </div>
                      </div>
                      <span className="shrink-0 font-mono font-bold tabular-nums text-amber-800 dark:text-amber-300">
                        {formatMoney(acc.balance)}
                      </span>
                    </button>
                  ))}
                </div>
              </section>
            )}

            {/* Summary KPIs */}
            <div ref={resultsTopRef} className="scroll-mt-20">
              {allInvoices.length > 0 && (
                <SummaryStrip invoices={filtered} showItemHits={showItemHits} />
              )}
            </div>

            {/* Result count header */}
            {isLoaded && allInvoices.length > 0 && (
              <div
                aria-live="polite"
                className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400"
              >
                <span>
                  <strong className="font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                    {formatNumber(filtered.length)}
                  </strong>{' '}
                  invoice{filtered.length === 1 ? '' : 's'}{' '}
                  {hasAnyFilter ? 'matching filters' : activeTab === 'ar' ? 'with A/R balance' : 'in total'}
                </span>
              </div>
            )}

            {/* Main Results Grid / Table / States */}
            {!isLoaded ? (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {Array.from({ length: 6 }).map((_, idx) => (
                  <div
                    key={idx}
                    className="h-52 animate-pulse rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
                  />
                ))}
              </div>
            ) : allInvoices.length === 0 ? (
              <div className="rounded-xl border border-slate-200 bg-white px-6 py-16 text-center dark:border-slate-800 dark:bg-slate-900">
                <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
                  No invoice data loaded
                </h2>
                <p className="mx-auto mt-1 max-w-md text-sm text-slate-500 dark:text-slate-400">
                  Import an Excel or CSV spreadsheet to begin searching customers, items, and payment balances.
                </p>
                <button
                  type="button"
                  onClick={() => setDataModalOpen(true)}
                  className="mt-4 inline-flex h-9 items-center rounded-lg bg-[#162d4c] px-4 text-xs font-semibold text-white hover:bg-[#1e3a61] dark:bg-blue-500 dark:text-slate-950"
                >
                  Open Data Manager
                </button>
              </div>
            ) : filtered.length === 0 ? (
              <div className="rounded-xl border border-slate-200 bg-white px-6 py-16 text-center dark:border-slate-800 dark:bg-slate-900">
                <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
                  No matching invoices
                </h2>
                <p className="mx-auto mt-1 max-w-md text-sm text-slate-500 dark:text-slate-400">
                  Try adjusting your search terms, switching scope to “All”, or clearing active filters.
                </p>
                {hasAnyFilter && (
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="mt-4 inline-flex h-9 items-center rounded-lg bg-[#162d4c] px-4 text-xs font-semibold text-white hover:bg-[#1e3a61] dark:bg-blue-500 dark:text-slate-950"
                  >
                    Clear all filters
                  </button>
                )}
              </div>
            ) : (
              <>
                {filters.view === 'cards' ? (
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {pageInvoices.map((inv) => (
                      <InvoiceCard
                        key={inv.key}
                        invoice={inv}
                        tokens={tokens}
                        scope={filters.scope}
                        isSelected={selectedKey === inv.key}
                        onSelect={(selected) => setSelectedKey(selected.key)}
                      />
                    ))}
                  </div>
                ) : (
                  <InvoiceTable
                    invoices={pageInvoices}
                    tokens={tokens}
                    scope={filters.scope}
                    selectedKey={selectedKey}
                    onSelect={(selected) => setSelectedKey(selected.key)}
                  />
                )}

                <Pagination
                  total={filtered.length}
                  page={safePage}
                  size={filters.size}
                  onPageChange={(nextPage) => {
                    setFilters((prev) => ({ ...prev, page: nextPage }));
                    resultsTopRef.current?.scrollIntoView({
                      behavior: 'smooth',
                      block: 'start',
                    });
                  }}
                  onSizeChange={(nextSize) =>
                    setFilters((prev) => ({ ...prev, size: nextSize, page: 1 }))
                  }
                />
              </>
            )}
          </div>
        )}
      </main>

      <InvoiceDrawer
        invoice={selectedInvoice}
        allInvoices={allInvoices}
        tokens={tokens}
        hasPrev={selectedIndex > 0}
        hasNext={selectedIndex >= 0 && selectedIndex < filtered.length - 1}
        onPrev={() => {
          if (selectedIndex > 0) setSelectedKey(filtered[selectedIndex - 1].key);
        }}
        onNext={() => {
          if (selectedIndex >= 0 && selectedIndex < filtered.length - 1) {
            setSelectedKey(filtered[selectedIndex + 1].key);
          }
        }}
        onClose={() => setSelectedKey(null)}
        onJumpCustomer={(customer) => jumpToSearch('customer', customer)}
        onJumpItem={(item) => jumpToSearch('item', item)}
        onSelectInvoice={(inv: Invoice) => setSelectedKey(inv.key)}
        onToast={showToast}
      />

      <DataManagerModal
        isOpen={dataModalOpen}
        isSignedIn={Boolean(user)}
        datasets={store.datasets}
        hideSample={store.hideSample}
        onClose={() => setDataModalOpen(false)}
        onImportFiles={handleImportFiles}
        onRemoveDataset={handleRemoveDataset}
        onRestoreSample={handleRestoreSample}
        onClearImported={handleClearImported}
      />

      {toastMsg && (
        <div
          role="status"
          className="fixed bottom-5 left-1/2 z-[60] -translate-x-1/2 rounded-lg bg-slate-900 px-4 py-2.5 text-xs font-medium text-white shadow-lg dark:bg-slate-100 dark:text-slate-950"
        >
          {toastMsg}
        </div>
      )}
    </div>
  );
}
