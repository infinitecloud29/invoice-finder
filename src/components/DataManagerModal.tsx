import React, { useEffect, useRef, useState } from 'react';
import { FileSpreadsheet, RotateCcw, Trash2, Upload, X } from 'lucide-react';
import { SAMPLE_NAME, SAMPLE_ROWS } from '../data/sampleRows';
import type { RawInvoiceRow } from '../types/invoice';
import { formatDate, formatNumber } from '../utils/invoiceEngine';

interface DataManagerModalProps {
  isOpen: boolean;
  isSignedIn?: boolean;
  datasets: Record<string, RawInvoiceRow[]>;
  hideSample: boolean;
  onClose: () => void;
  onImportFiles: (files: FileList) => Promise<void>;
  onRemoveDataset: (name: string) => void;
  onRestoreSample: () => void;
  onClearImported: () => void;
}

export const DataManagerModal: React.FC<DataManagerModalProps> = ({
  isOpen,
  isSignedIn = false,
  datasets,
  hideSample,
  onClose,
  onImportFiles,
  onRemoveDataset,
  onRestoreSample,
  onClearImported,
}) => {
  const [isDragging, setIsDragging] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isOpen) {
      setConfirmClear(false);
      return;
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const files: Array<{
    name: string;
    rows: number;
    dateSpan: string;
    isSample?: boolean;
  }> = [];

  const getSpan = (rows: RawInvoiceRow[]) => {
    if (!rows.length) return '';
    let min = rows[0][0];
    let max = rows[0][0];
    for (const r of rows) {
      if (r[0] < min) min = r[0];
      if (r[0] > max) max = r[0];
    }
    return min === max ? formatDate(min) : `${formatDate(min)} – ${formatDate(max)}`;
  };

  if (!hideSample) {
    files.push({
      name: SAMPLE_NAME,
      rows: SAMPLE_ROWS.length,
      dateSpan: getSpan(SAMPLE_ROWS),
      isSample: true,
    });
  }
  for (const [name, rows] of Object.entries(datasets)) {
    files.push({
      name,
      rows: rows.length,
      dateSpan: getSpan(rows),
    });
  }

  const handleFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setIsImporting(true);
    try {
      await onImportFiles(fileList);
    } finally {
      setIsImporting(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const importedCount = Object.keys(datasets).length;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="data-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex max-h-[88vh] w-full max-w-[580px] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white text-slate-900 shadow-2xl dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 px-5 py-4 dark:border-slate-800">
          <div>
            <h2 id="data-modal-title" className="font-display text-lg font-bold">
              Data Manager
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              {isSignedIn
                ? 'Spreadsheets are synced securely to your signed-in account.'
                : 'Spreadsheets are saved locally in your browser. Sign in to sync across devices.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close data manager"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-600 transition-colors hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-5 overflow-y-auto px-5 py-5">
          {/* Dropzone */}
          <label
            onDragEnter={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={(e) => {
              e.preventDefault();
              setIsDragging(false);
            }}
            onDrop={(e) => {
              e.preventDefault();
              setIsDragging(false);
              void handleFiles(e.dataTransfer.files);
            }}
            className={`flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-5 py-7 text-center transition-colors ${
              isDragging
                ? 'border-[#162d4c] bg-blue-50/70 dark:border-blue-400 dark:bg-blue-950/30'
                : 'border-slate-300 bg-slate-50/70 hover:border-slate-400 dark:border-slate-700 dark:bg-slate-900/60 dark:hover:border-slate-600'
            }`}
          >
            <Upload
              className="mb-2 h-7 w-7 text-slate-500 dark:text-slate-400"
              aria-hidden="true"
            />
            <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              {isImporting
                ? 'Reading spreadsheet…'
                : 'Drop Excel or CSV files here, or click to browse'}
            </div>
            <p className="mt-1 max-w-md text-xs text-slate-500 dark:text-slate-400">
              Supports .xlsx, .xls, and .csv. Automatically reads the “Table4” sheet if present, or the first worksheet.
            </p>
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept=".xlsx,.xls,.csv"
              onChange={(e) => void handleFiles(e.target.files)}
              className="sr-only"
            />
          </label>

          {/* Loaded Files */}
          <div>
            <div className="mb-2 flex items-center justify-between gap-2">
              <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                Loaded datasets ({files.length})
              </h3>
              <div className="flex items-center gap-2">
                {hideSample && (
                  <button
                    type="button"
                    onClick={onRestoreSample}
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#162d4c] hover:underline dark:text-blue-400"
                  >
                    <RotateCcw className="h-3 w-3" aria-hidden="true" />
                    Restore sample
                  </button>
                )}
                {importedCount > 0 && !confirmClear && (
                  <button
                    type="button"
                    onClick={() => setConfirmClear(true)}
                    className="text-xs font-medium text-red-700 hover:underline dark:text-red-400"
                  >
                    Clear imported
                  </button>
                )}
                {confirmClear && (
                  <span className="inline-flex items-center gap-2 text-xs">
                    <button
                      type="button"
                      onClick={() => {
                        onClearImported();
                        setConfirmClear(false);
                      }}
                      className="font-semibold text-red-700 hover:underline dark:text-red-400"
                    >
                      Confirm clear all
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmClear(false)}
                      className="text-slate-500 hover:underline dark:text-slate-400"
                    >
                      Cancel
                    </button>
                  </span>
                )}
              </div>
            </div>

            {files.length > 0 ? (
              <div className="divide-y divide-slate-200 rounded-xl border border-slate-200 dark:divide-slate-800 dark:border-slate-800">
                {files.map((f) => (
                  <div
                    key={f.name}
                    className="flex items-center justify-between gap-3 px-4 py-3"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <FileSpreadsheet
                        className="h-4 w-4 shrink-0 text-slate-400"
                        aria-hidden="true"
                      />
                      <div className="min-w-0">
                        <div className="truncate text-sm font-medium text-slate-900 dark:text-slate-100">
                          {f.name}
                        </div>
                        <div className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
                          {formatNumber(f.rows)} rows
                          {f.dateSpan && ` · ${f.dateSpan}`}
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onRemoveDataset(f.name)}
                      aria-label={`Remove ${f.name}`}
                      className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-200 px-2.5 text-xs font-medium text-red-700 transition-colors hover:border-red-300 hover:bg-red-50 dark:border-slate-800 dark:text-red-400 dark:hover:border-red-900 dark:hover:bg-red-950/30"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Remove</span>
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <div className="rounded-xl border border-slate-200 px-4 py-6 text-center text-sm text-slate-500 dark:border-slate-800 dark:text-slate-400">
                No datasets loaded. Drop an Excel file above or restore the sample dataset.
              </div>
            )}

            <p className="mt-2.5 text-xs text-slate-500 dark:text-slate-400">
              Importing a newer file containing the same invoice numbers automatically updates those invoices without creating duplicates.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
