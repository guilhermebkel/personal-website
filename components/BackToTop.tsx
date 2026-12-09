"use client";

import { Icon } from "@components/Icon.tsx";
import { useScrollToTop } from "@hooks/useScrollToTop.ts";

export const BackToTop = () => {
  const handleClick = useScrollToTop();
  return (
    <a
      href="#main"
      onClick={handleClick}
      className="inline-flex items-center gap-2 text-small text-text-soft no-underline hover:text-text max-md:-my-3 max-md:py-3"
    >
      Back to top
      <Icon name="up" />
    </a>
  );
};
