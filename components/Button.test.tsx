// @vitest-environment jsdom
import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { Button } from "@components/Button.tsx";

describe("Button", () => {
  afterEach(cleanup);

  it("is a button of type button when no type is given", () => {
    const { getByRole } = render(<Button>See more</Button>);

    expect(getByRole("button", { name: "See more" }).getAttribute("type")).toBe("button");
  });

  it("keeps the type it is given, such as submit", () => {
    const { getByRole } = render(<Button type="submit">Send</Button>);

    expect(getByRole("button", { name: "Send" }).getAttribute("type")).toBe("submit");
  });

  it("renders the child link with no type attribute when it is asChild", () => {
    const { getByRole } = render(
      <Button asChild>
        <a href="#projects">See projects</a>
      </Button>,
    );

    const link = getByRole("link", { name: "See projects" });
    expect(link.hasAttribute("type")).toBe(false);
  });
});
