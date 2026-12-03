import { describe, expect, it } from "vitest";
import { PostOrderUtil } from "@/Utils/PostOrderUtil.ts";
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

describe("PostOrderUtil.sortPosts()", () => {
  it("puts the newest post first for the recent order", () => {
    const slugs = PostOrderUtil.sortPosts(POSTS, "recent").map((post) => post.slug);

    expect(slugs).toStrictEqual(["b", "a", "c"]);
  });

  it("puts the oldest post first for the oldest order", () => {
    const slugs = PostOrderUtil.sortPosts(POSTS, "oldest").map((post) => post.slug);

    expect(slugs).toStrictEqual(["c", "a", "b"]);
  });

  it("leaves the list it was given in its own order", () => {
    PostOrderUtil.sortPosts(POSTS, "oldest");

    expect(POSTS.map((post) => post.slug)).toStrictEqual(["a", "b", "c"]);
  });
});
