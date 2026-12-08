import React from 'react';
import { Moon, Sun } from 'lucide-react';

interface SignInScreenProps {
  onSignIn: () => void;
  onContinueLocal: () => void;
  isSigningIn: boolean;
  errorMessage: string | null;
  darkMode: boolean;
  onToggleDark: () => void;
}

export const SignInScreen: React.FC<SignInScreenProps> = ({
  onSignIn,
  onContinueLocal,
  isSigningIn,
  errorMessage,
  darkMode,
  onToggleDark,
}) => {
  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center bg-[#f6f7f9] px-4 py-12 text-slate-900 dark:bg-[#0b111b] dark:text-slate-100">
      <button
        type="button"
        onClick={onToggleDark}
        aria-label={darkMode ? 'Switch to light theme' : 'Switch to dark theme'}
        className="absolute right-5 top-5 inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 transition-colors hover:border-slate-400 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-slate-600"
      >
        {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
      </button>

      <div className="w-full max-w-[420px] rounded-2xl border border-slate-200 bg-white p-7 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-3">
          <div
            aria-hidden="true"
            className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#162d4c] text-white dark:bg-blue-500 dark:text-slate-950"
          >
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h4" />
              <path d="M14 2l6 6v3" />
              <path d="M14 2v6h6" />
              <path d="M8 12h4M8 16h2" />
              <circle cx="16.5" cy="16.5" r="3.5" />
              <path d="m21 21-2-2" />
            </svg>
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
              Invoice Finder
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Customers, items, and A/R ledger workspace
            </p>
          </div>
        </div>

        <p className="mt-5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
          Sign in with Google to access your private workspace and keep your imported Excel and CSV invoice files synced across devices.
        </p>

        {errorMessage && (
          <div
            role="alert"
            className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-800 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300"
          >
            {errorMessage}
          </div>
        )}

        <div className="mt-6 space-y-3">
          <button
            type="button"
            onClick={onSignIn}
            disabled={isSigningIn}
            className="flex h-11 w-full items-center justify-center gap-2.5 rounded-xl bg-[#162d4c] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#1e3a61] disabled:opacity-60 dark:bg-blue-500 dark:text-slate-950 dark:hover:bg-blue-400"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="currentColor"
                d="M21.35 11.1h-9.17v2.73h6.51c-.33 3.81-3.5 5.44-6.5 5.44C8.36 19.27 5 16.25 5 12c0-4.1 3.2-7.27 7.2-7.27c3.09 0 4.9 1.97 4.9 1.97L19 4.72S16.56 2 12.1 2C6.42 2 2.03 6.8 2.03 12c0 5.05 4.13 10 10.22 10c5.35 0 9.25-3.67 9.25-9.09c0-1.15-.15-1.81-.15-1.81Z"
              />
            </svg>
            <span>{isSigningIn ? 'Signing in…' : 'Sign in with Google'}</span>
          </button>

          <button
            type="button"
            onClick={onContinueLocal}
            disabled={isSigningIn}
            className="flex h-10 w-full items-center justify-center rounded-xl border border-slate-200 bg-white px-4 text-xs font-semibold text-slate-700 transition-colors hover:border-slate-400 hover:text-slate-900 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-slate-600 dark:hover:text-slate-100"
          >
            Continue without signing in (local only)
          </button>
        </div>
      </div>
    </div>
  );
};
