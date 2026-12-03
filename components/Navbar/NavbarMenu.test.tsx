// @vitest-environment jsdom
import { cleanup, fireEvent, render, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { NavbarContext, type NavbarState } from "@components/Navbar/NavbarContext.ts";
import { NAVBAR_MENU_ID, NavbarMenu } from "@components/Navbar/NavbarMenu.tsx";

const OPEN_MENU = "Open the menu";

const buildState = (closeMenu: () => void): NavbarState => ({
  closeMenu,
  pathname: "/",
  isScrolled: false,
  isOpen: true,
  isPost: false,
  toggleMenu: () => undefined,
});

const renderOpenMenu = (closeMenu: () => void) =>
  render(
    <NavbarContext value={buildState(closeMenu)}>
      <button type="button" aria-controls={NAVBAR_MENU_ID}>
        {OPEN_MENU}
      </button>
      <NavbarMenu />
    </NavbarContext>,
  );

describe("NavbarMenu", () => {
  afterEach(cleanup);

  it("closes on Escape and gives the focus back to the toggle that opened it", () => {
    const closeMenu = vi.fn();
    const { getByRole } = renderOpenMenu(closeMenu);
    const toggle = getByRole("button", { name: OPEN_MENU });

    fireEvent.keyDown(document, { key: "Escape" });

    expect(closeMenu).toHaveBeenCalledTimes(1);
    expect(document.activeElement).toBe(toggle);
  });

  it("keeps Tab on the last item inside the menu, on its first item", () => {
    renderOpenMenu(vi.fn());
    // Why: the page holds only the toggle and the open menu, so every link on it is an item of the menu.
    const [first, ...others] = within(document.body).getAllByRole("link");
    const last = others.at(-1);
    last?.focus();

    const isDefaultKept = fireEvent.keyDown(document, { key: "Tab" });

    expect(document.activeElement).toBe(first);
    // Why: fireEvent returns false when the handler called preventDefault, which stops the browser from moving the focus out of the menu.
    expect(isDefaultKept).toBe(false);
  });
});
