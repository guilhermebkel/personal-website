// @vitest-environment jsdom
import { cleanup, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ProjectCarousel } from "@components/ProjectCarousel/index.tsx";
import type { CarouselProject } from "@components/ProjectCarousel/ProjectCarouselContext.ts";
import { IntersectionObserverBuilder } from "@/Builders/IntersectionObserverBuilder.ts";

// Why: jsdom does not lay out a page, so the carousel reads these two sizes: a track of 1200 px with 400 px on screen overflows.
const TRACK_WIDTH_PX = 1200;
const VIEWPORT_WIDTH_PX = 400;

const PROJECTS: CarouselProject[] = [
  { name: "First", description: "The first project.", url: "https://example.com/first", kind: "library" },
  { name: "Second", description: "The second project.", url: "https://example.com/second", kind: "game" },
];

describe("ProjectCarousel", () => {
  beforeEach(() => {
    IntersectionObserverBuilder.stubNeverSeen();
    vi.spyOn(Element.prototype, "scrollWidth", "get").mockReturnValue(TRACK_WIDTH_PX);
    vi.spyOn(Element.prototype, "clientWidth", "get").mockReturnValue(VIEWPORT_WIDTH_PX);
  });
  afterEach(() => {
    vi.restoreAllMocks();
    cleanup();
  });

  it("disables the previous arrow and enables the next one at the start of an overflowing list", () => {
    const { getByRole } = render(<ProjectCarousel projects={PROJECTS} />);

    expect(getByRole("button", { name: "Previous projects" }).hasAttribute("disabled")).toBe(true);
    expect(getByRole("button", { name: "Next projects" }).hasAttribute("disabled")).toBe(false);
  });

  it("enters every project quickly and with no stagger delay", () => {
    const { container } = render(<ProjectCarousel projects={PROJECTS} />);
    const items = Array.from(container.querySelectorAll("li"));

    expect(items).toHaveLength(PROJECTS.length);
    expect(items.map((item) => item.dataset.quick)).toStrictEqual(["true", "true"]);
    expect(items.map((item) => item.style.animationDelay)).toStrictEqual(["0ms", "0ms"]);
  });
});
