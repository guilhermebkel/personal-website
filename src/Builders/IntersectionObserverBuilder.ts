import { vi } from "vitest";
import { NeverSeenObserverBuilder } from "@/Builders/NeverSeenObserverBuilder.ts";

export class IntersectionObserverBuilder {
  static stubNeverSeen(): void {
    // Why: jsdom has no IntersectionObserver, and a block that waits to be seen then stays hidden, which is what a test of its parent needs; vi.stubGlobal is undone after each test by unstubGlobals.
    vi.stubGlobal("IntersectionObserver", NeverSeenObserverBuilder);
  }
}
