import type { ReactElement } from "react";
import { describe, expect, it } from "vitest";
import { Link } from "@components/Link.tsx";

const getClasses = (element: ReactElement<{ className?: string }>): string[] =>
  (element.props.className ?? "").split(" ");

describe("Link", () => {
  it("does not prefetch a link to a page of this site", () => {
    const element = Link({ href: "/blog/", children: "Posts" });

    expect(element).toMatchObject({ props: { prefetch: false } });
  });

  it("drops the right padding of a plain link in running text, keeping its other classes", () => {
    const element = Link({ href: "https://example.com/", children: "Source", plain: true });

    expect(getClasses(element)).toContain("gap-1");
    expect(getClasses(element)).not.toContain("pr-2");
  });

  it("keeps the right padding of a link that is not plain, which holds its hover band", () => {
    const element = Link({ href: "https://example.com/", children: "Source" });

    expect(getClasses(element)).toContain("gap-1");
    expect(getClasses(element)).toContain("pr-2");
  });
});
