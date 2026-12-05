import AxeBuilder from "@axe-core/playwright";
import { NEEDS_BROWSER } from "./tags.ts";
import { expect, test } from "./fixtures.ts";
import { screenNameToViewport } from "./viewports.ts";

// Why: every route a visitor can reach, including the 404 that renders for a missing path.
const ROUTES = ["/", "/blog/", "/blog/how-to-install-rancher-inside-aws-eks/", "/nothing-here/"];
const HOME = "/";
const NOT_FOUND = 404;
const CONSOLE_ERROR = "error";
const DESKTOP = "desktop";
const PHONE = "mobile";

// Why: the rules of the built HTML (one h1, section labels, the focus order) are checked on out/ by scripts/check-landmarks.mjs and scripts/check-seo.mjs; the browser keeps what only a rendered page shows.
for (const [viewportName, viewport] of Object.entries(screenNameToViewport)) {
  test.describe(`every route at ${viewportName} (${viewport.width}px), reduced motion`, () => {
    test.use({ viewport, reducedMotion: "reduce" });

    for (const route of ROUTES) {
      test.describe(route, () => {
        test("never scrolls sideways", { tag: NEEDS_BROWSER }, async ({ page }) => {
          await page.goto(route);

          const overflowPx = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);

          expect(overflowPx).toBeLessThanOrEqual(0);
        });
      });
    }
  });
}

test.describe("every route on a desktop, reduced motion", () => {
  test.use({ viewport: screenNameToViewport[DESKTOP], reducedMotion: "reduce" });

  for (const route of ROUTES) {
    test.describe(route, () => {
      test("has no accessibility violations", { tag: NEEDS_BROWSER }, async ({ page }) => {
        await page.goto(route);

        const results = await new AxeBuilder({ page }).analyze();

        expect(results.violations).toStrictEqual([]);
      });

      test("logs no console error and no failed request", { tag: NEEDS_BROWSER }, async ({ page }) => {
        const consoleErrors: { text: string; url: string }[] = [];
        const problems: string[] = [];
        page.on("console", (message) => {
          if (message.type() !== CONSOLE_ERROR) {
            return;
          }
          consoleErrors.push({ text: message.text(), url: message.location().url });
        });
        page.on("requestfailed", (request) => {
          problems.push(`request: ${request.url()}`);
        });
        const response = await page.goto(route);
        await expect(page.locator("main")).toBeVisible();
        // Why: a missing route is served as a 404 document, and the browser logs that status once for the document itself; any other error still counts.
        const ownDocumentStatus = response?.status() === NOT_FOUND ? response.url() : undefined;
        for (const error of consoleErrors) {
          if (error.url !== ownDocumentStatus) {
            problems.push(`console: ${error.text}`);
          }
        }

        expect(problems).toStrictEqual([]);
      });
    });
  }
});

test.describe("the home on a phone, reduced motion", () => {
  // Why: the mobile menu toggle exists only below the medium breakpoint, so the desktop run never sees it; this is the one axe run at a phone width.
  test.use({ viewport: screenNameToViewport[PHONE], reducedMotion: "reduce" });

  test("has no accessibility violations", { tag: NEEDS_BROWSER }, async ({ page }) => {
    await page.goto(HOME);

    const results = await new AxeBuilder({ page }).analyze();

    expect(results.violations).toStrictEqual([]);
  });
});

test.describe("the skip link on the home", () => {
  test.use({ viewport: screenNameToViewport[DESKTOP] });

  test(
    "the first Tab shows the skip link, and Enter moves the focus to main",
    { tag: NEEDS_BROWSER },
    async ({ page }) => {
      await page.goto(HOME);

      await page.keyboard.press("Tab");
      const skipLink = page.getByRole("link", { name: "Skip to content" });
      await expect(skipLink).toBeFocused();
      await expect(skipLink).toBeVisible();
      await page.keyboard.press("Enter");

      await expect(page.getByRole("main")).toBeFocused();
    },
  );
});
