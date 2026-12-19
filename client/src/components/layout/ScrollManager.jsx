import { useEffect, useLayoutEffect, useRef } from 'react';
import { Outlet, useLocation, useNavigationType } from 'react-router';
import {
  entryKey,
  loadPositions,
  pageLoadType,
  restoreScroll,
  scrollActionFor,
  storePositions,
} from '../../lib/scroll.js';

/**
 * Root route. The window is the only page scroller and it outlives every route, so this resets
 * it on new navigations and restores it on back and forward. React Router's ScrollRestoration
 * scrolls only once, which falls short on pages that are still loading their data.
 */
export default function ScrollManager() {
  const location = useLocation();
  const navigationType = useNavigationType();
  const positions = useRef(null);
  const current = useRef(null);
  const isRestoring = useRef(false);

  useLayoutEffect(() => {
    positions.current ??= loadPositions();
    const from = current.current;
    const key = entryKey(location);
    // StrictMode runs this twice for the first location; both runs count as the page load.
    const isFirst = !from || from === location;
    const action = isFirst
      ? scrollActionFor(navigationType, null, location, pageLoadType())
      : scrollActionFor(navigationType, from, location);
    current.current = location;

    if (from && from !== location && action !== 'keep') {
      document.querySelector('h1')?.focus({ preventScroll: true });
    }
    if (action === 'keep') {
      positions.current.set(key, window.scrollY);
      return undefined;
    }
    isRestoring.current = true;
    return restoreScroll(action === 'restore' ? (positions.current.get(key) ?? 0) : 0, () => {
      isRestoring.current = false;
    });
  }, [location, navigationType]);

  useEffect(() => {
    window.history.scrollRestoration = 'manual';
    // While restoring, the page may be too short: do not overwrite the position it is aiming for.
    const save = () => {
      if (!isRestoring.current) positions.current.set(entryKey(current.current), window.scrollY);
    };
    const store = () => {
      save();
      storePositions(positions.current);
    };
    window.addEventListener('scroll', save, { passive: true });
    window.addEventListener('pagehide', store);
    return () => {
      window.history.scrollRestoration = 'auto';
      window.removeEventListener('scroll', save);
      window.removeEventListener('pagehide', store);
    };
  }, []);

  return <Outlet />;
}
