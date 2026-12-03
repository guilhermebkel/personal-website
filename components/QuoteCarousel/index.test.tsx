// @vitest-environment jsdom
import { cleanup, fireEvent, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { QuoteCarousel } from "@components/QuoteCarousel/index.tsx";
import type { Quote } from "@/Protocols/QuoteProtocol.ts";

const QUOTES: Quote[] = [
  { lines: ["The first quote."], highlights: [] },
  { lines: ["The second quote."], highlights: [] },
];

const readCounters = (getAllByRole: (role: "button") => HTMLElement[]) => {
  // Why: the counters are the only buttons of the carousel, so they are read in order (Quote 01, then Quote 02).
  const [first, second] = getAllByRole("button");
  if (first === undefined || second === undefined) {
    throw new Error("the carousel shows two counters");
  }
  return { first, second };
};

describe("QuoteCarousel", () => {
  afterEach(cleanup);

  it("makes the quote of a counter the current one when the counter is pressed", () => {
    const { getAllByRole } = render(<QuoteCarousel quotes={QUOTES} />);
    const { first, second } = readCounters(getAllByRole);

    fireEvent.click(second);

    expect(second.getAttribute("aria-current")).toBe("true");
    expect(first.getAttribute("aria-current")).toBe("false");
  });
});
