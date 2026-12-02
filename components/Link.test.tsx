import { describe, expect, it } from "vitest";
import { Link } from "@components/Link.tsx";

describe("Link", () => {
  it("does not prefetch a link to a page of this site", () => {
    const element = Link({ href: "/blog/", children: "Posts" });

    expect(element).toMatchObject({ props: { prefetch: false } });
  });
});
