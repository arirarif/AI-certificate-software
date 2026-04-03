import { useEffect, useRef } from "react";

/**
 * Re-runs the given callback whenever the page is restored from the browser's
 * back-forward cache (bfcache). This fixes the "Loading..." stuck state that
 * occurs when pressing the back/forward button after the browser freezes an
 * in-flight fetch along with the component state.
 *
 * @param callback - The function to call on bfcache restore (e.g. your fetch fn)
 */
export function useRefreshOnPageShow(callback: () => void) {
  // Keep a stable ref so we always call the latest version of the callback
  // without needing to re-register the event listener on every render.
  const cbRef = useRef(callback);
  useEffect(() => {
    cbRef.current = callback;
  });

  useEffect(() => {
    const handler = (e: PageTransitionEvent) => {
      if (e.persisted) cbRef.current();
    };
    window.addEventListener("pageshow", handler);
    return () => window.removeEventListener("pageshow", handler);
  }, []); // register once, cbRef handles staleness
}
