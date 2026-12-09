// @vitest-environment jsdom
import { cleanup, fireEvent, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { BackToTop } from "@components/BackToTop.tsx";

const BACK_TO_TOP = "Back to top";
const PAGE_WITH_HASH = "/?q=1#main";

const stubReducedMotion = (prefersReducedMotion: boolean) => {
  // Why: jsdom has no media queries; the stub answers the one query the handler asks, and no other.
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: prefersReducedMotion && query === "(prefers-reduced-motion: reduce)",
  }));
};

describe("BackToTop", () => {
  beforeEach(() => {
    // Why: jsdom has no layout and does not scroll; the stub records the calls the handler makes.
    vi.spyOn(window, "scrollTo").mockImplementation(() => undefined);
    stubReducedMotion(false);
    window.history.replaceState(null, "", PAGE_WITH_HASH);
  });
  afterEach(() => {
    vi.restoreAllMocks();
    cleanup();
  });

  it("is a link to the top of the page with its label", () => {
    const { getByRole } = render(<BackToTop />);

    expect(getByRole("link", { name: BACK_TO_TOP }).getAttribute("href")).toBe("#main");
  });

  it("prevents the link from jumping to its hash", () => {
    const { getByRole } = render(<BackToTop />);

    const isDefaultKept = fireEvent.click(getByRole("link", { name: BACK_TO_TOP }));

    expect(isDefaultKept).toBe(false);
  });

  it("scrolls to the top of the page smoothly", () => {
    const { getByRole } = render(<BackToTop />);

    fireEvent.click(getByRole("link", { name: BACK_TO_TOP }));

    expect(vi.mocked(window.scrollTo).mock.calls).toStrictEqual([[{ top: 0, behavior: "smooth" }]]);
  });

  it("scrolls to the top without animation for a reader who prefers reduced motion", () => {
    stubReducedMotion(true);
    const { getByRole } = render(<BackToTop />);

    fireEvent.click(getByRole("link", { name: BACK_TO_TOP }));

    expect(vi.mocked(window.scrollTo).mock.calls).toStrictEqual([[{ top: 0, behavior: "auto" }]]);
  });

  it("clears the hash and keeps the path and the search", () => {
    const { getByRole } = render(<BackToTop />);
    expect(window.location.hash).toBe("#main");

    fireEvent.click(getByRole("link", { name: BACK_TO_TOP }));

    expect(window.location.hash).toBe("");
    expect(window.location.search).toBe("?q=1");
  });
});
