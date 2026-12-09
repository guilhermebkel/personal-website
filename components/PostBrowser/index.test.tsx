// @vitest-environment jsdom
import { cleanup, fireEvent, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { PostBrowser } from "@components/PostBrowser/index.tsx";
import { IntersectionObserverBuilder } from "@/Builders/IntersectionObserverBuilder.ts";
import type { Post } from "@/Protocols/PostProtocol.ts";

const buildPost = (slug: string, date: string): Post => ({
  slug,
  date,
  title: `Post ${slug}`,
  summary: "A summary.",
  tags: [],
  readingMinutes: 1,
  body: "",
});

const POSTS = [buildPost("a", "2026-11-01"), buildPost("b", "2026-11-18"), buildPost("c", "2026-10-05")];
const PRESSED = "aria-pressed";
const NEWEST_FIRST = ["/blog/b", "/blog/a", "/blog/c"];
const OLDEST_FIRST = ["/blog/c", "/blog/a", "/blog/b"];
// Why: seven posts, so the stagger would wrap back to no delay after six; the test proves the list has no delay past that point too.
const SEVEN_POSTS = [
  buildPost("a", "2026-11-01"),
  buildPost("b", "2026-11-02"),
  buildPost("c", "2026-11-03"),
  buildPost("d", "2026-11-04"),
  buildPost("e", "2026-11-05"),
  buildPost("f", "2026-11-06"),
  buildPost("g", "2026-11-07"),
];

const readPostLinks = (getAllByRole: (role: "link") => HTMLElement[]) =>
  // Why: the test renders the Link without the app's config (trailingSlash: true in next.config.ts), so the href comes without its slash.
  getAllByRole("link").map((link) => link.getAttribute("href"));

const QUICK_NO_DELAY = { quick: "true", delay: "0ms" };
const SEVEN_QUICK_NO_DELAY = [
  QUICK_NO_DELAY,
  QUICK_NO_DELAY,
  QUICK_NO_DELAY,
  QUICK_NO_DELAY,
  QUICK_NO_DELAY,
  QUICK_NO_DELAY,
  QUICK_NO_DELAY,
];

const readEntrances = (items: HTMLLIElement[]) =>
  items.map((item) => ({ quick: item.dataset.quick, delay: item.style.animationDelay }));

const readPostItems = (getAllByRole: (role: "link") => HTMLElement[]) =>
  getAllByRole("link")
    .map((link) => link.closest("li"))
    .filter((item): item is HTMLLIElement => item !== null);

describe("PostBrowser", () => {
  beforeEach(() => {
    IntersectionObserverBuilder.stubNeverSeen();
  });
  afterEach(cleanup);

  it("lists the newest post first when the order is the recent one", () => {
    const { getAllByRole } = render(<PostBrowser posts={POSTS} />);

    expect(readPostLinks(getAllByRole)).toStrictEqual(NEWEST_FIRST);
  });

  it("lists the oldest post first once the order select is changed to oldest", () => {
    const { getAllByRole, getByRole } = render(<PostBrowser posts={POSTS} />);
    const order = getByRole("combobox") as HTMLSelectElement;

    fireEvent.change(order, { target: { value: "oldest" } });

    expect(order.value).toBe("oldest");
    expect(readPostLinks(getAllByRole)).toStrictEqual(OLDEST_FIRST);
  });

  it("shows the posts as a grid first, and as a list when the list button is pressed", () => {
    const { getByRole } = render(<PostBrowser posts={POSTS} />);
    const grid = getByRole("button", { name: "Show as a grid" });
    const list = getByRole("button", { name: "Show as a list" });
    expect(grid.getAttribute(PRESSED)).toBe("true");

    fireEvent.click(list);

    expect(list.getAttribute(PRESSED)).toBe("true");
    expect(grid.getAttribute(PRESSED)).toBe("false");
  });

  it("enters every post of the grid quickly and with no stagger delay, past the sixth post", () => {
    const { getAllByRole, getByRole } = render(<PostBrowser posts={SEVEN_POSTS} />);

    fireEvent.click(getByRole("button", { name: "See more" }));

    const items = readPostItems(getAllByRole);

    expect(readEntrances(items)).toStrictEqual(SEVEN_QUICK_NO_DELAY);
  });

  it("enters every post of the list quickly and with no stagger delay, past the sixth post", () => {
    const { getAllByRole, getByRole } = render(<PostBrowser posts={SEVEN_POSTS} />);

    fireEvent.click(getByRole("button", { name: "Show as a list" }));
    fireEvent.click(getByRole("button", { name: "See more" }));

    const items = readPostItems(getAllByRole);

    expect(readEntrances(items)).toStrictEqual(SEVEN_QUICK_NO_DELAY);
  });
});
