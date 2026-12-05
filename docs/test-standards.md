# Test standards

Every rule here serves two questions: would this test fail if the code broke, and is it testing the real code?

## Where tests live

- **Next to the code.** `PostService.ts` → `PostService.test.ts`. There is no `test/` folder. End-to-end tests live in `e2e/` and run with Playwright, and import `test` and `expect` from `e2e/fixtures.ts` (lint: `local/e2e-fixture-import`).
- **The outer `describe` names what is tested (lint: `local/describe-target`):** `describe("PostService.listPosts()")`, then contexts inside it worded as situations.
- **Through the highest seam.** Test behavior through services; test a lower module directly only for logic with many cases.
- **Real files, not mocks.** Content tests write files into a temp directory and read them back; nothing mocks `fs`.
- **Every new behavior brings its test.** A new schema, service or content rule gets a test, including the failure case.

## Which level

Many fast unit tests, few end-to-end ones. An e2e test is allowed only if it proves a critical flow (`@critical-flow`) or checks something only a browser gives (`@needs-browser`: layout, contrast, scroll, reduced motion, accessibility with axe). Tag it with the constants in `e2e/tags.ts` (lint: `local/e2e-tag`). Everything else is a unit test; a component's behavior is a jsdom test (below). A bug found at a high level is reproduced in a lower-level test first, then fixed. `pnpm check:pyramid` caps the share of e2e cases (ADR 0011, `scripts/pyramid.json`).

## Component tests (jsdom)

A component test that needs a DOM names it in its first line, `// @vitest-environment jsdom`, and renders with `@testing-library/react` (`afterEach(cleanup)` in the file). The default environment stays `node`; a component that only renders markup keeps `renderToStaticMarkup`. jsdom has no layout: a test that depends on the size of the page reads it from a double (`ProjectCarousel/index.test.tsx` sets the scroll and client widths) and says so in a `Why:` comment. jsdom has no `IntersectionObserver`: use `IntersectionObserverBuilder.stubNeverSeen()` (`src/Builders/`). A test in jsdom cannot judge what a browser draws; that stays in e2e (`@needs-browser`).

## Reliable e2e

- Run browser tests through `pnpm test:e2e` or `pnpm check`, so `scripts/ensure-playwright.mjs` can verify Chromium.
- Wait for the condition, never for time: use `expect` that retries, never `waitForTimeout` (lint: `local/no-fixed-wait`), and never `networkidle` (lint: `local/no-network-idle`).
- No retries: `retries` stays `0` (lint: `local/no-test-retries`). A test that passes on a rerun is flaky; fix the cause.
- No focused or skipped tests and no `force: true` on an action (lint: `local/no-focused-or-skipped-tests`, `local/no-force-option`).
- The network is closed outside loopback. `e2e/fixtures.ts` aborts every request of the browser context to another host, so the site's own third-party loader (`gbkel.js`) is answered with an empty script. A request that the site makes to any other host therefore shows as a failed request, and the console test fails on it. The zone is UTC and the locale `en-US` (`playwright.config.ts`).
- The clock is not frozen: `page.clock` is not used, because the motion specs depend on animations and timers. A spec that needs a fixed time passes it in.
- The e2e server serves `out/`, the static build. Run `pnpm build` first (`pnpm check` does).
- **Map a new spec for `pnpm check:changed`.** `scripts/affected-specs.mjs` maps a path prefix to the specs it can break; an empty list means none, and a path with no entry runs every spec.

## Every page: the browser matrix

`e2e/matrix.spec.ts` visits every route (`/`, `/blog/`, one post, the 404) with reduced motion. At 1440, 768 and 390 px (`e2e/viewports.ts`) the page must not scroll sideways. On a desktop, each route must have no axe violations and no console error or failed request (the 404 document's own status is the one allowed error). The home on a phone has one axe run, because the mobile menu toggle exists only at that width. The skip link moves focus to `main` on the home. A new page joins `ROUTES` in that spec.

What the browser does not need to see is checked on the built HTML instead: exactly one `h1` (`scripts/check-seo.mjs`), every `aria-labelledby` points to an id that exists, the first focusable element is the skip link, no positive `tabindex`, and the home has its three named regions (`scripts/check-landmarks.mjs`, `pnpm check:landmarks`). Their rules are tested in `scripts/check-landmarks.test.mjs` and `scripts/check-seo.test.mjs`. The mobile menu's Escape and Tab are jsdom tests (`components/Navbar/NavbarMenu.test.tsx`); the motion of the parts stays in `e2e/motion.spec.ts`.

## What a test checks

- **Name the break.** Before writing the body, name the change to the code that should make the test fail. If you can't name one, the test checks nothing. A test that fails only when a constant or a message changes is a change detector: test the behavior that depends on it.
- **Expected values come from outside the code.** Write them as literals worked out by hand from the fixture, never computed with the code under test or its constants.
- **Exact assertions (lint).** `toStrictEqual`, not `toEqual`; no `toBeDefined`, `toBeTruthy` or `toBeFalsy`; `toThrow` names the message.
- **No vacuous passes.** An assertion that something never appears passes on empty output too: first assert there was something to check.
- **One behavior per test, named by the behavior,** in the words of `GLOSSARY.md`.
- **No logic in the test body (lint).** No `if` or `try` deciding which assertion runs; cases that differ only in data are rows of `it.each`.

## Real code, doubles only at the edges

- **Run the real thing.** Real services and schemas, real files in a temp directory; do not mock this repository's own modules. If a test needs that, the seam is wrong.
- **Doubles only where the process meets the outside:** the GitHub API (recorded fixtures in the real format), the network and the clock.
- **Time is an input.** Pass timestamps in; tests never depend on the clock.
- **Production code has no test-only methods.**

## Bugs and critical flows

A bug found at a high level (e2e, a preview, a report) is first reproduced in a lower-level test, then fixed; the e2e test is not the regression test. Critical flows so far: the home links to the posts, a post opens from the list, and an unknown path shows the 404.

## Before finishing: the mutation check

Go through the code you changed and imagine the realistic mistakes: a wrong threshold, the wrong branch, a front-matter field that is missing, an empty result, an off-by-one, a date that parses as another type. Some test should fail for each. When none would, add or fix the test before committing.
