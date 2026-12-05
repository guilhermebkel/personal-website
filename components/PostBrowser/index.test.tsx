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

const readPostLinks = (getAllByRole: (role: "link") => HTMLElement[]) =>
  // Why: the test renders the Link without the app's config (trailingSlash: true in next.config.ts), so the href comes without its slash.
  getAllByRole("link").map((link) => link.getAttribute("href"));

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
});
