import * as XLSX from 'xlsx';
import { SAMPLE_NAME, SAMPLE_ROWS } from '../data/sampleRows';
import type {
  CustomerSummary,
  FilterState,
  Invoice,
  ItemSummary,
  RawInvoiceRow,
} from '../types/invoice';

export const MONTHS_SHORT = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

export const MONTHS_LONG = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

const phpExact = new Intl.NumberFormat('en-PH', {
  style: 'currency',
  currency: 'PHP',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const phpCompact = new Intl.NumberFormat('en-PH', {
  style: 'currency',
  currency: 'PHP',
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

const intFmt = new Intl.NumberFormat('en-PH');

export const formatMoneyExact = (n: number): string => phpExact.format(n);
export const formatMoney = (n: number): string => phpCompact.format(n);
export const formatNumber = (n: number): string => intFmt.format(n);

export const round2 = (n: number): number => Math.round(n * 100) / 100;

export function formatDate(iso: string): string {
  const [y, m, d] = iso.split('-');
  const mIdx = Number(m) - 1;
  if (!y || mIdx < 0 || mIdx > 11) return iso;
  return `${MONTHS_SHORT[mIdx]} ${Number(d)}, ${y}`;
}

export function buildInvoices(
  datasets: Record<string, RawInvoiceRow[]>,
  hideSample: boolean,
): Invoice[] {
  const sets: Array<[string, RawInvoiceRow[]]> = [];
  if (!hideSample) {
    sets.push([SAMPLE_NAME, SAMPLE_ROWS]);
  }
  for (const [name, rows] of Object.entries(datasets)) {
    sets.push([name, rows]);
  }

  const merged = new Map<string, RawInvoiceRow[]>();
  for (const [, rows] of sets) {
    const local = new Map<string, RawInvoiceRow[]>();
    for (const r of rows) {
      const custKey = String(r[2] ?? '').trim().toLowerCase();
      const key = `${r[0].slice(0, 4)}|${r[1]}|${custKey}`;
      const arr = local.get(key);
      if (arr) arr.push(r);
      else local.set(key, [r]);
    }
    for (const [k, v] of local) {
      merged.set(k, v);
    }
  }

  const out: Invoice[] = [];
  for (const [key, rows] of merged.entries()) {
    const first = rows[0];
    const cust = String(first[2] ?? '').trim() || '(No name)';
    const low = cust.toLowerCase();
    const inv: Invoice = {
      key,
      no: first[1],
      date: first[0],
      y: Number(first[0].slice(0, 4)),
      m: Number(first[0].slice(5, 7)),
      cust,
      kind: low === 'cancelled' ? 'cancel' : low === 'returned' ? 'return' : 'sale',
      items: [],
      gross: 0,
      total: 0,
      net: 0,
      vat: 0,
      cash: 0,
      card: 0,
      check: 0,
      ar: 0,
      paid: 0,
      status: '',
      by: '',
      hCust: '',
      hItem: '',
      hNo: String(first[1]),
      hBy: '',
      hits: [],
    };

    for (const r of rows) {
      const desc = String(r[4] ?? '').trim();
      inv.items.push({
        q: r[3],
        d: desc,
        p: r[5],
        g: r[6] || 0,
        disc: r[7],
        t: r[8] || 0,
      });
      inv.gross += r[6] || 0;
      inv.total += r[8] || 0;
      inv.net += r[9] || 0;
      inv.vat += r[10] || 0;
      inv.cash += r[11] || 0;
      inv.card += r[12] || 0;
      inv.check += r[13] || 0;
      inv.ar += r[14] || 0;

      const s = String(r[15] ?? '').trim().toLowerCase();
      if (s.startsWith('serv')) inv.status = 'Served';
      else if (s.startsWith('order')) inv.status = 'Order';

      const seller = String(r[16] ?? '').trim().toUpperCase();
      if (seller) inv.by = seller;
    }

    inv.gross = round2(inv.gross);
    inv.total = round2(inv.total);
    inv.net = round2(inv.net);
    inv.vat = round2(inv.vat);
    inv.cash = round2(inv.cash);
    inv.card = round2(inv.card);
    inv.check = round2(inv.check);
    inv.ar = round2(inv.ar);
    inv.paid = round2(inv.cash + inv.card + inv.check);
    inv.hCust = inv.cust.toLowerCase();
    inv.hItem = inv.items.map((it) => it.d.toLowerCase()).join('\n');
    inv.hBy = inv.by.toLowerCase();

    out.push(inv);
  }

  return out;
}

export function filterAndSortInvoices(
  all: Invoice[],
  state: FilterState,
): { filtered: Invoice[]; tokens: string[] } {
  const tokens = state.q.toLowerCase().split(/\s+/).filter(Boolean);
  const out: Invoice[] = [];

  for (const inv of all) {
    if (state.year && String(inv.y) !== state.year) continue;
    if (state.month && String(inv.m) !== state.month) continue;
    if (state.seller && inv.by !== state.seller) continue;
    if (state.status && inv.status !== state.status) continue;

    if (state.pay) {
      if (state.pay === 'none') {
        if (inv.kind !== 'sale' || inv.paid + inv.ar > 0) continue;
      } else if (state.pay === 'ar') {
        if (!(inv.ar > 0)) continue;
      } else if (!(inv[state.pay] > 0)) {
        continue;
      }
    }

    if (tokens.length) {
      const haystack =
        state.scope === 'customer'
          ? inv.hCust
          : state.scope === 'item'
            ? inv.hItem
            : state.scope === 'invoice'
              ? inv.hNo
              : `${inv.hCust}\n${inv.hItem}\n${inv.hNo}\n${inv.hBy}`;
      if (!tokens.every((t) => haystack.includes(t))) continue;
    }

    const itemSearch = tokens.length > 0 && (state.scope === 'all' || state.scope === 'item');
    const hits = itemSearch
      ? inv.items
          .map((it, idx) => (tokens.some((t) => it.d.toLowerCase().includes(t)) ? idx : -1))
          .filter((idx) => idx >= 0)
      : [];

    out.push({ ...inv, hits });
  }

  out.sort((a, b) => {
    switch (state.sort) {
      case 'old':
        return a.date.localeCompare(b.date) || a.no - b.no;
      case 'high':
        return b.total - a.total || b.date.localeCompare(a.date);
      case 'low':
        return a.total - b.total || b.date.localeCompare(a.date);
      case 'ar':
        return b.ar - a.ar || b.date.localeCompare(a.date);
      case 'new':
      default:
        return b.date.localeCompare(a.date) || b.no - a.no;
    }
  });

  return { filtered: out, tokens };
}

export function aggregateCustomers(invoices: Invoice[]): CustomerSummary[] {
  const map = new Map<string, CustomerSummary>();
  for (const inv of invoices) {
    if (inv.kind !== 'sale') continue;
    const key = inv.hCust;
    const existing = map.get(key);
    if (!existing) {
      map.set(key, {
        name: inv.cust,
        key,
        invoiceCount: 1,
        totalSpent: inv.total,
        paidAmount: inv.paid,
        arBalance: inv.ar,
        lastDate: inv.date,
        lastInvoiceNo: inv.no,
        orderCount: inv.status === 'Order' ? 1 : 0,
      });
    } else {
      existing.invoiceCount += 1;
      existing.totalSpent = round2(existing.totalSpent + inv.total);
      existing.paidAmount = round2(existing.paidAmount + inv.paid);
      existing.arBalance = round2(existing.arBalance + inv.ar);
      if (inv.status === 'Order') existing.orderCount += 1;
      if (inv.date > existing.lastDate || (inv.date === existing.lastDate && inv.no > existing.lastInvoiceNo)) {
        existing.lastDate = inv.date;
        existing.lastInvoiceNo = inv.no;
        existing.name = inv.cust;
      }
    }
  }
  return Array.from(map.values()).sort((a, b) => b.totalSpent - a.totalSpent);
}

export function aggregateItems(invoices: Invoice[]): ItemSummary[] {
  const map = new Map<
    string,
    {
      name: string;
      key: string;
      unitsSold: number;
      invoiceKeys: Set<string>;
      buyers: Set<string>;
      totalRevenue: number;
      priceSum: number;
      priceCount: number;
      lastDate: string;
    }
  >();

  for (const inv of invoices) {
    if (inv.kind !== 'sale') continue;
    for (const it of inv.items) {
      if (!it.d || it.q == null) continue;
      const key = it.d.toLowerCase();
      let entry = map.get(key);
      if (!entry) {
        entry = {
          name: it.d,
          key,
          unitsSold: 0,
          invoiceKeys: new Set(),
          buyers: new Set(),
          totalRevenue: 0,
          priceSum: 0,
          priceCount: 0,
          lastDate: inv.date,
        };
        map.set(key, entry);
      }
      entry.unitsSold = round2(entry.unitsSold + it.q);
      entry.invoiceKeys.add(inv.key);
      entry.buyers.add(inv.hCust);
      entry.totalRevenue = round2(entry.totalRevenue + it.t);
      if (it.p != null && it.p > 0) {
        entry.priceSum += it.p;
        entry.priceCount += 1;
      }
      if (inv.date > entry.lastDate) {
        entry.lastDate = inv.date;
        entry.name = it.d;
      }
    }
  }

  return Array.from(map.values())
    .map((e) => ({
      name: e.name,
      key: e.key,
      unitsSold: e.unitsSold,
      invoiceCount: e.invoiceKeys.size,
      buyerCount: e.buyers.size,
      totalRevenue: e.totalRevenue,
      avgUnitPrice: e.priceCount > 0 ? round2(e.priceSum / e.priceCount) : null,
      lastDate: e.lastDate,
    }))
    .sort((a, b) => b.totalRevenue - a.totalRevenue);
}

const HEAD_ALIASES: Record<string, string[]> = {
  date: ['date'],
  no: ['salesinvoiceno', 'invoiceno', 'invoice', 'invoicenumber'],
  cust: ['customercompanyname', 'customername', 'customer', 'company'],
  q: ['qty', 'quantity'],
  d: ['itemdescription', 'item', 'description'],
  p: ['unitprice', 'price'],
  g: ['totalamnt', 'totalamount'],
  disc: ['disc', 'discount'],
  t: ['totalsales'],
  net: ['netsales'],
  vat: ['vat'],
  cash: ['cash'],
  card: ['card'],
  check: ['check', 'cheque'],
  ar: ['ar'],
  status: ['status'],
  by: ['soldby', 'salesperson', 'agent'],
};

function toNum(v: unknown): number | null {
  if (v == null || v === '') return null;
  if (typeof v === 'number') return Number.isFinite(v) ? v : null;
  const cleaned = String(v)
    .replace(/[₱,\s]/g, '')
    .replace(/^\((.*)\)$/, '-$1');
  const parsed = parseFloat(cleaned);
  return Number.isNaN(parsed) ? null : parsed;
}

function toDisc(v: unknown): number | null {
  if (v == null || v === '') return null;
  if (typeof v === 'string' && v.includes('%')) {
    return (toNum(v.replace('%', '')) ?? 0) / 100;
  }
  const n = toNum(v);
  if (n == null) return null;
  return n > 1 ? n / 100 : n;
}

function toISO(v: unknown): string | null {
  let d: Date | null = null;
  if (v instanceof Date) {
    d = new Date(v.getTime() + 12 * 3600e3);
  } else if (typeof v === 'number') {
    d = new Date(Date.UTC(1899, 11, 30) + Math.round(v) * 864e5 + 12 * 3600e3);
  } else if (typeof v === 'string' && v.trim()) {
    const t = new Date(v);
    if (!Number.isNaN(t.getTime())) {
      d = new Date(t.getTime() + 12 * 3600e3);
    }
  }
  if (!d || Number.isNaN(d.getTime())) return null;
  const utc = typeof v === 'number';
  const y = utc ? d.getUTCFullYear() : d.getFullYear();
  const m = (utc ? d.getUTCMonth() : d.getMonth()) + 1;
  const day = utc ? d.getUTCDate() : d.getDate();
  return `${y}-${String(m).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

export async function parseSpreadsheetFile(file: File): Promise<RawInvoiceRow[]> {
  const buffer = await file.arrayBuffer();
  const wb = XLSX.read(buffer, { type: 'array', cellDates: true });
  const sheetName =
    wb.SheetNames.find((n) => n.toLowerCase() === 'table4') ?? wb.SheetNames[0];
  if (!sheetName) {
    throw new Error('No worksheets found in file.');
  }

  const ws = wb.Sheets[sheetName];
  const grid = XLSX.utils.sheet_to_json<unknown[]>(ws, {
    header: 1,
    raw: true,
    defval: null,
  });

  const norm = (s: unknown) =>
    String(s ?? '')
      .toLowerCase()
      .replace(/[^a-z0-9]/g, '');

  const headerIdx = grid.findIndex(
    (row) => Array.isArray(row) && row.some((cell) => norm(cell).includes('invoice')),
  );
  if (headerIdx < 0) {
    throw new Error('Could not find header row (needs a "Sales Invoice No." column).');
  }

  const hdr = grid[headerIdx].map(norm);
  const colIdx: Record<string, number> = {};
  for (const [k, aliases] of Object.entries(HEAD_ALIASES)) {
    colIdx[k] = hdr.findIndex((h) => aliases.includes(h));
  }

  if (colIdx.no < 0 || colIdx.date < 0) {
    throw new Error('Missing "Date" or "Sales Invoice No." column.');
  }

  const getCell = (row: unknown[], k: string) =>
    colIdx[k] >= 0 ? row[colIdx[k]] : null;

  const rows: RawInvoiceRow[] = [];
  for (const r of grid.slice(headerIdx + 1)) {
    if (!Array.isArray(r)) continue;
    const date = toISO(getCell(r, 'date'));
    const no = toNum(getCell(r, 'no'));
    if (!date || no == null) continue;

    rows.push([
      date,
      no,
      getCell(r, 'cust') != null ? String(getCell(r, 'cust')) : null,
      toNum(getCell(r, 'q')),
      getCell(r, 'd') != null ? String(getCell(r, 'd')) : null,
      toNum(getCell(r, 'p')),
      toNum(getCell(r, 'g')),
      toDisc(getCell(r, 'disc')),
      toNum(getCell(r, 't')),
      toNum(getCell(r, 'net')),
      toNum(getCell(r, 'vat')),
      toNum(getCell(r, 'cash')),
      toNum(getCell(r, 'card')),
      toNum(getCell(r, 'check')),
      toNum(getCell(r, 'ar')),
      getCell(r, 'status') != null ? String(getCell(r, 'status')) : null,
      getCell(r, 'by') != null ? String(getCell(r, 'by')) : null,
    ]);
  }

  if (!rows.length) {
    throw new Error('No invoice rows found.');
  }

  return rows;
}

export function exportInvoicesCsv(invoices: Invoice[], filename = 'invoices-export.csv'): void {
  const escCsv = (val: unknown) => {
    const s = String(val ?? '');
    return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const header = [
    'Date',
    'Invoice No',
    'Customer',
    'Kind',
    'Status',
    'Sold By',
    'Items Count',
    'Items Summary',
    'Gross',
    'Net of VAT',
    'VAT',
    'Total Sales',
    'Cash',
    'Card',
    'Check',
    'A/R Balance',
  ];
  const lines = [header.join(',')];
  for (const inv of invoices) {
    const itemsSummary = inv.items
      .map((it) => `${it.q != null ? it.q + 'x ' : ''}${it.d}`)
      .join(' | ');
    lines.push(
      [
        inv.date,
        inv.no,
        inv.cust,
        inv.kind,
        inv.status || '',
        inv.by || '',
        inv.items.length,
        itemsSummary,
        inv.gross.toFixed(2),
        inv.net.toFixed(2),
        inv.vat.toFixed(2),
        inv.total.toFixed(2),
        inv.cash.toFixed(2),
        inv.card.toFixed(2),
        inv.check.toFixed(2),
        inv.ar.toFixed(2),
      ]
        .map(escCsv)
        .join(','),
    );
  }
  const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function formatInvoiceSummaryText(inv: Invoice): string {
  const lines: string[] = [];
  lines.push(`Invoice #${inv.no} — ${inv.cust}`);
  lines.push(`Date: ${formatDate(inv.date)}${inv.status ? ` · ${inv.status}` : ''}${inv.by ? ` · Sold by ${inv.by}` : ''}`);
  lines.push('');
  lines.push('Items:');
  for (const it of inv.items) {
    const qty = it.q != null ? `${it.q}x ` : '';
    const disc = it.disc ? ` (${Math.round(it.disc * 100)}% off)` : '';
    lines.push(`- ${qty}${it.d}${disc}: ${formatMoneyExact(it.t)}`);
  }
  lines.push('');
  lines.push(`Total Sales: ${formatMoneyExact(inv.total)}`);
  const payParts: string[] = [];
  if (inv.cash > 0) payParts.push(`Cash ${formatMoneyExact(inv.cash)}`);
  if (inv.card > 0) payParts.push(`Card ${formatMoneyExact(inv.card)}`);
  if (inv.check > 0) payParts.push(`Check ${formatMoneyExact(inv.check)}`);
  if (inv.ar > 0) payParts.push(`A/R Balance ${formatMoneyExact(inv.ar)}`);
  if (payParts.length) {
    lines.push(`Payment: ${payParts.join(' · ')}`);
  }
  return lines.join('\n');
}
