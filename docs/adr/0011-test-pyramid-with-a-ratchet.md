# The test pyramid is measured, and the e2e share can only go down

The e2e suite drove every route through real third-party scripts, so a test could fail for reasons outside the site, and nothing stopped a new browser test from being added for a check a unit test could make. The target is 80% unit, 15% integration and 5% e2e, with an e2e that cannot be flaky.

## Decision

- `pnpm check:pyramid` (`scripts/check-pyramid.mjs`) counts the executed cases of Vitest and of `playwright test --list`, and fails when the e2e share is above `maxE2eShare` in `scripts/pyramid.json`. It prints a notice while the share is above `goalE2eShare` (0.05). The repo has no integration tier: every Vitest case is counted as unit.
- `maxE2eShare` is the share after the migration, rounded up at its third decimal. It is a ratchet: a later change may only lower it.
- The browser runs with no network outside loopback: `e2e/fixtures.ts` aborts every other request of the context, and answers the owner's tag manager loader with an empty script. Every spec imports `test` and `expect` from that fixture (lint: `local/e2e-fixture-import`). Playwright uses UTC and `en-US`.
- Unit tests run with `TZ=UTC` and a `fetch` that rejects any address outside loopback (`vitest.setup.mjs`). The default environment stays `node`; a component test that needs a DOM names jsdom in its file (`// @vitest-environment jsdom`) and uses `@testing-library/react`.
- Rules that cannot fail are lint rules (`scripts/eslint-local-rules.mjs`): no `networkidle`, no `.only`, `.skip`, `.fixme`, no `force: true` on a Playwright action, no clock or random number in a test without a `Why:` comment, no empty `catch` in a test.
- The rules of the built HTML (one `h1`, named sections, a skip link first, no positive `tabindex`) run on `out/` in `pnpm check:landmarks` and `pnpm check:seo`, not in a browser.

## Cost

- The e2e share after the migration is above the goal, so the notice stays until fewer browser checks remain. The limit (0.053 when this ADR was written) is the price of the browser checks that are left: axe, console, sideways scroll, motion, layout and the three `@critical-flow` tests.
- `pnpm check` and CI run Vitest twice (`pnpm test` and `pnpm check:pyramid`), about one minute more.
- Three devDependencies are added for the component tests: `jsdom`, `@testing-library/react` and `@testing-library/dom`. Their reason is in the pull request that adds them (`docs/code-standards.md`, "Dependencies").
- Not adopted: a frozen clock (`page.clock`). The specs depend on animations and timers, and the change could not be verified against them.
