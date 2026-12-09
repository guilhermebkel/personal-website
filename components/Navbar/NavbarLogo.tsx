"use client";

import NextLink from "next/link";
import type { MouseEvent } from "react";
import { LogoIcon } from "@components/Icons/LogoIcon.tsx";
import { useNavbarState } from "@components/Navbar/NavbarContext.ts";
import { useScrollToTop } from "@hooks/useScrollToTop.ts";

const LOGO_LABEL = "Guilherme Mota, home";
const HOME_PATH = "/";

export const NavbarLogo = () => {
  const { pathname } = useNavbarState();
  const scrollToTop = useScrollToTop();
  const handleClick = (event: MouseEvent<HTMLAnchorElement>) => {
    // Why: on the home the logo would otherwise do nothing, so it scrolls to the top; on any other page the link goes home as usual.
    if (pathname === HOME_PATH) {
      scrollToTop(event);
    }
  };
  return (
    <NextLink
      href="/"
      aria-label={LOGO_LABEL}
      onClick={handleClick}
      className="-m-2.5 inline-block p-2.5 text-text group-data-[open=true]:text-text-inverted hover:animate-shake"
    >
      <LogoIcon className="h-10 w-auto" />
    </NextLink>
  );
};
