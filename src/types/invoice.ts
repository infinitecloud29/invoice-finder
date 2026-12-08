export type RawInvoiceRow = [
  date: string,
  invoiceNo: number,
  customer: string | null,
  qty: number | null,
  item: string | null,
  unitPrice: number | null,
  totalAmt: number | null,
  disc: number | null,
  totalSales: number | null,
  netSales: number | null,
  vat: number | null,
  cash: number | null,
  card: number | null,
  check: number | null,
  ar: number | null,
  status: string | null,
  soldBy: string | null,
];

export interface InvoiceLineItem {
  q: number | null;
  d: string;
  p: number | null;
  g: number;
  disc: number | null;
  t: number;
}

export type InvoiceKind = 'sale' | 'cancel' | 'return';
export type InvoiceStatus = '' | 'Served' | 'Order';

export interface Invoice {
  key: string;
  no: number;
  date: string;
  y: number;
  m: number;
  cust: string;
  kind: InvoiceKind;
  items: InvoiceLineItem[];
  gross: number;
  total: number;
  net: number;
  vat: number;
  cash: number;
  card: number;
  check: number;
  ar: number;
  paid: number;
  status: InvoiceStatus;
  by: string;
  hCust: string;
  hItem: string;
  hNo: string;
  hBy: string;
  hits: number[];
}

export type SearchScope = 'all' | 'customer' | 'item' | 'invoice';
export type PaymentFilter = '' | 'cash' | 'card' | 'check' | 'ar' | 'none';
export type StatusFilter = '' | 'Served' | 'Order';
export type SortOption = 'new' | 'old' | 'high' | 'low' | 'ar';
export type ViewMode = 'cards' | 'table';
export type WorkspaceTab = 'invoices' | 'ar' | 'customers' | 'items';

export interface FilterState {
  q: string;
  scope: SearchScope;
  year: string;
  month: string;
  pay: PaymentFilter;
  status: StatusFilter;
  seller: string;
  sort: SortOption;
  view: ViewMode;
  page: number;
  size: number;
}

export interface PersistedStore {
  datasets: Record<string, RawInvoiceRow[]>;
  hideSample: boolean;
}

export interface CustomerSummary {
  name: string;
  key: string;
  invoiceCount: number;
  totalSpent: number;
  paidAmount: number;
  arBalance: number;
  lastDate: string;
  lastInvoiceNo: number;
  orderCount: number;
}

export interface ItemSummary {
  name: string;
  key: string;
  unitsSold: number;
  invoiceCount: number;
  buyerCount: number;
  totalRevenue: number;
  avgUnitPrice: number | null;
  lastDate: string;
}
