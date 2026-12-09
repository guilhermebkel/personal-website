// @vitest-environment jsdom
import { cleanup, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import HomePage from "@app/page.tsx";
import { IntersectionObserverBuilder } from "@/Builders/IntersectionObserverBuilder.ts";

const SEE_ALL_POSTS = "See all posts";
// Why: the test renders the Link without the app's config (trailingSlash in next.config.ts), so the href comes without its slash.
const BLOG_HREF = "/blog";
const DESKTOP_ONLY_CLASS = "max-md:hidden";
const PHONE_ONLY_CLASS = "md:hidden";
const DESKTOP_AND_PHONE_LINKS = 2;
const POST_CARDS_ON_HOME = 4;

const findPostsSection = (container: HTMLElement): HTMLElement => {
  const section = container.querySelector<HTMLElement>("section#posts");
  if (section === null) {
    throw new Error("The home has no posts section.");
  }
  return section;
};

const findLinksNamed = (section: HTMLElement, name: string) =>
  Array.from(section.querySelectorAll<HTMLAnchorElement>("a")).filter((link) => link.textContent.includes(name));

describe("HomePage", () => {
  beforeEach(() => {
    IntersectionObserverBuilder.stubNeverSeen();
  });
  afterEach(cleanup);

  it("shows See all posts in the posts header for desktop and under the list for a phone", async () => {
    const { container } = render(await HomePage());

    const links = findLinksNamed(findPostsSection(container), SEE_ALL_POSTS);
    const desktopLink = links.find((link) => link.classList.contains(DESKTOP_ONLY_CLASS));
    const phoneLink = links.find((link) => link.classList.contains(PHONE_ONLY_CLASS));

    expect(links).toHaveLength(DESKTOP_AND_PHONE_LINKS);
    expect(desktopLink?.getAttribute("href")).toBe(BLOG_HREF);
    expect(phoneLink?.getAttribute("href")).toBe(BLOG_HREF);
  });

  it("places the phone link after the last post of the posts section", async () => {
    const { container } = render(await HomePage());
    const section = findPostsSection(container);
    const postLinks = Array.from(section.querySelectorAll<HTMLAnchorElement>("a")).filter((link) =>
      (link.getAttribute("href") ?? "").startsWith("/blog/"),
    );
    const phoneLink = findLinksNamed(section, SEE_ALL_POSTS).find((link) => link.classList.contains(PHONE_ONLY_CLASS));

    expect(postLinks).toHaveLength(POST_CARDS_ON_HOME);
    expect(phoneLink).toBeDefined();
    expect(
      (postLinks.at(-1)?.compareDocumentPosition(phoneLink ?? section) ?? 0) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
  });
});
