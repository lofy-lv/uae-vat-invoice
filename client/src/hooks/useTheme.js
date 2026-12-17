import { useSyncExternalStore } from 'react';

// Also read by public/theme.js, which runs before React.
const STORAGE_KEY = 'vat-invoice-theme';
const listeners = new Set();

const subscribe = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

// The class on <html> is the single source of truth, so every toggle and the toaster agree.
const getTheme = () => (document.documentElement.classList.contains('dark') ? 'dark' : 'light');

function toggleTheme() {
  const next = getTheme() === 'dark' ? 'light' : 'dark';
  document.documentElement.classList.toggle('dark', next === 'dark');
  try {
    localStorage.setItem(STORAGE_KEY, next);
  } catch {
    // Storage can be blocked; the choice then lasts until the page reloads.
  }
  listeners.forEach((listener) => listener());
}

export function useTheme() {
  return { theme: useSyncExternalStore(subscribe, getTheme), toggleTheme };
}
