const STORAGE_KEY = 'vat-invoice-scroll';
const USER_INPUT = ['wheel', 'touchstart', 'pointerdown', 'keydown'];

/**
 * Positions belong to a history entry, not to a path, so a fresh visit never picks up an older
 * one. The path is included because the first entry of every page load has the key "default".
 */
export const entryKey = (location) => `${location.key}:${location.pathname}`;

/** How the browser loaded this document: "navigate", "reload" or "back_forward". */
export function pageLoadType() {
  try {
    return performance.getEntriesByType('navigation')[0]?.type ?? 'navigate';
  } catch {
    return 'navigate';
  }
}

/**
 * What to do with the scroll position when the router moves `from` one location `to` another.
 * `loadType` only matters for the first location of a page load (`from` is null).
 */
export function scrollActionFor(navigationType, from, to, loadType = 'navigate') {
  // Every page load's first entry has the key "default", so a typed URL or a bookmark would
  // otherwise pick up the position saved by an older visit to the same path.
  if (!from && loadType === 'navigate') return 'top';
  if (navigationType === 'POP') return 'restore';
  // Filters, search and paging replace the query string of the page they are on.
  if (navigationType === 'REPLACE' && from?.pathname === to.pathname) return 'keep';
  return 'top';
}

export function loadPositions() {
  try {
    return new Map(JSON.parse(sessionStorage.getItem(STORAGE_KEY)) ?? []);
  } catch {
    return new Map();
  }
}

export function storePositions(positions) {
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify([...positions]));
  } catch {
    // Storage can be blocked; positions then last until the page reloads.
  }
}

/**
 * Scrolls to `top`. A page whose data is still loading can be too short for that, so it tries
 * again whenever the page grows, until it gets there or the user takes over.
 * Returns a function that stops trying; `onSettled` runs when it ends for any other reason.
 */
export function restoreScroll(top, onSettled) {
  const reached = () => {
    window.scrollTo({ top, behavior: 'instant' });
    return Math.abs(window.scrollY - top) <= 1;
  };
  if (reached()) {
    onSettled();
    return () => {};
  }

  const stop = () => {
    observer.disconnect();
    USER_INPUT.forEach((type) => window.removeEventListener(type, settle));
  };
  const settle = () => {
    stop();
    onSettled();
  };
  const observer = new ResizeObserver(() => {
    if (reached()) settle();
  });
  observer.observe(document.body);
  USER_INPUT.forEach((type) => window.addEventListener(type, settle, { passive: true }));
  return stop;
}
