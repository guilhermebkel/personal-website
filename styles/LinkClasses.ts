const LINK_BOX_CLASS = [
  // Why: on a phone the box grows 12 px above and below, with a negative margin of the same size, so the target is at least 44 px tall and the text does not move.
  "relative isolate inline-flex items-center gap-1 overflow-hidden text-body text-text no-underline max-md:-my-3 max-md:py-3",
].join(" ");

export const LINK_PLAIN_CLASS = LINK_BOX_CLASS;

export const LINK_CLASS = [
  LINK_BOX_CLASS,
  // Why: the hover band covers the text and the arrow, so the box keeps 8 px after the arrow; a plain link in running text drops it, or the next word sits too far from the arrow.
  "pr-2",
  "before:absolute before:inset-x-0 before:bottom-0 before:-z-10 before:h-3.5 before:origin-left before:scale-x-0",
  "before:bg-purple before:marker-shape before:transition-transform before:duration-300 before:ease-out",
  "md:hover:before:scale-x-100 md:active:before:scale-x-100 aria-[current=page]:before:scale-x-100",
  "focus-visible:-outline-offset-2 focus-visible:before:scale-x-100",
  "aria-disabled:pointer-events-none aria-disabled:text-text-disabled aria-disabled:before:scale-x-0",
].join(" ");
