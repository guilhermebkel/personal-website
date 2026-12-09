import { type MouseEvent, useCallback } from "react";

const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

export const useScrollToTop = () => {
  // Why: the handler is shared by the footer link and the navbar logo, so it keeps one identity across renders.
  return useCallback((event: MouseEvent<HTMLElement>) => {
    event.preventDefault();
    // Why: a link to #main leaves the hash in the address, so the next click on the same link does not jump again; the hash is cleared here.
    window.history.replaceState(null, "", window.location.pathname + window.location.search);
    const behavior = window.matchMedia(REDUCED_MOTION_QUERY).matches ? "auto" : "smooth";
    // Why: the top of the page, not the top of the main column: the navbar and the heading are above the column.
    window.scrollTo({ top: 0, behavior });
  }, []);
};
