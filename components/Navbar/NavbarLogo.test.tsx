// @vitest-environment jsdom
import { cleanup, fireEvent, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NavbarContext, type NavbarState } from "@components/Navbar/NavbarContext.ts";
import { NavbarLogo } from "@components/Navbar/NavbarLogo.tsx";

const LOGO = "Guilherme Mota, home";

const buildState = (pathname: string): NavbarState => ({
  pathname,
  isScrolled: false,
  isOpen: false,
  isPost: false,
  closeMenu: () => undefined,
  toggleMenu: () => undefined,
});

const renderLogo = (pathname: string) =>
  render(
    <NavbarContext value={buildState(pathname)}>
      <NavbarLogo />
    </NavbarContext>,
  );

describe("NavbarLogo", () => {
  beforeEach(() => {
    // Why: jsdom has no layout and does not scroll; the stub records the calls the logo's handler makes.
    vi.spyOn(window, "scrollTo").mockImplementation(() => undefined);
    vi.stubGlobal("matchMedia", () => ({ matches: false }));
  });
  afterEach(() => {
    vi.restoreAllMocks();
    cleanup();
  });

  it("scrolls the home page to the top when the logo is clicked on the home", () => {
    const { getByRole } = renderLogo("/");

    const isDefaultKept = fireEvent.click(getByRole("link", { name: LOGO }));

    expect(isDefaultKept).toBe(false);
    expect(vi.mocked(window.scrollTo).mock.calls).toStrictEqual([[{ top: 0, behavior: "smooth" }]]);
  });

  it("scrolls the home page to the top without animation for a reader who prefers reduced motion", () => {
    vi.stubGlobal("matchMedia", (query: string) => ({ matches: query === "(prefers-reduced-motion: reduce)" }));
    const { getByRole } = renderLogo("/");

    fireEvent.click(getByRole("link", { name: LOGO }));

    expect(vi.mocked(window.scrollTo).mock.calls).toStrictEqual([[{ top: 0, behavior: "auto" }]]);
  });

  it("leaves the click to the link on another page, with no scroll of its own", () => {
    const { getByRole } = renderLogo("/blog/");

    const isDefaultKept = fireEvent.click(getByRole("link", { name: LOGO }));

    expect(isDefaultKept).toBe(true);
    expect(vi.mocked(window.scrollTo).mock.calls).toStrictEqual([]);
  });
});
