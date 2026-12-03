# Harness standards

The harness is `AGENTS.md`, the standards docs, lint rules, check scripts, `package.json` commands and the pull request template. It was copied from `tocomevidencia` and cut to what a static site needs (ADR 0002).

**A tool before a sentence (review).** A new pattern is enforced by a type, a lint rule or a script first; it becomes a line of text only when no tool can express it.

- **Placement order (review).** Take the first that can express the rule: a type or compiler option; a lint rule; a script or test that `pnpm check` runs; a template or checklist; a line in `AGENTS.md` or a standards doc marked **(review)**; an ADR when it is a decision with a cost.
- **Cheapest adequate fix (review).** Delete or tighten before adding. Rarely needed detail stays out of `AGENTS.md`.
- **Conflict is a finding (review).** Two rules for the same thing are fixed by keeping the one where the work is done; a piece that works only because another says something specific is coupling, and also a finding.

## Classes and where the fix goes

Each finding is exactly one class; the class picks the fix.

| Class               | When                                                                                                                                                                         | Fix                                                                                            |
| ------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| Rule ignored        | The harness already says it and the agent still does the opposite                                                                                                            | A check; never more text                                                                       |
| Partial or outdated | The rule exists but is incomplete, ambiguous or false today                                                                                                                  | Fix the line where it lives                                                                    |
| Missing             | Nothing covers it                                                                                                                                                            | Add it in the piece that does the work, not in `AGENTS.md`, unless it applies to every session |
| Structure change    | A request repeats (a skill), a fixed sequence is rediscovered (a script), a piece is never used (remove it), a large always-loaded piece is needed only sometimes (split it) | Change the structure, not a longer rule                                                        |
| Out of scope        | The cause is outside the harness                                                                                                                                             | A recommendation only                                                                          |

- **A lint rule has its test.** A local rule in `scripts/eslint-local-rules.mjs` comes with a failing example in `scripts/eslint-local-rules.test.mjs`.
- **Ported (lint).** Every local rule of `tocomevidencia` that applies to a static site, as in its source, plus `layer-imports` (which the source does not have): `comment-marker`, `comment-placement`, `map-name`, `verb-function-name`, `arrow-function`, `known-keys`, `no-bare-string-field`, `schema-file`, `protocol-types-only`, `interface-for-contracts`, `no-inferred-type`, `error-location`, `literal-dispatch`, `class-matches-file`, `file-suffix`, `describe-target`, `one-component-per-file`, `tokens-only`, `no-inline-svg`, `e2e-tag`, `no-fixed-wait`, `no-test-retries`, and `layer-imports` (a file imports only from its own layer or a lower one; `components/`, `hooks/` and `styles/` import only `src/Utils` and `src/Protocols`). Each rule has its cases in `scripts/eslint-local-rules.test.mjs`. Per-folder overrides mirror the source's `.oxlintrc.json`.
- **Not ported, by design.** The Tool rules (`tool-name`, `tool-port`, `tool-builder-only`, `no-message-content-in-logs`): this site has no tools. The docs catalog: this site has no `docs-to/` folder.
- **Component render (`pnpm visual:component`).** Ported with Vitest browser mode and the Playwright provider, the same tool as `tocomevidencia`, because the components are React and need a real browser for their hover, focus and computed styles; the throwaway render files live in `test-results/visual-renders/` and are never committed.

## Built output checks

Each runs on `out/` after `pnpm build`, in CI's build job (`lint:html`, `check:links`, `check:budgets`) or the `perf` job (`perf`), and all of them run in `pnpm check`.

- **HTML: `pnpm lint:html`** runs html-validate with `.htmlvalidate.mjs` (`html-validate:recommended`). Each rule that is off or allowed says why in that file. The allowed inline properties are `animation-delay` (the entrance delay of each block) and `transform` (the progress bars); every other inline style fails.
- **Links: `pnpm check:links`** follows every `href` and `src` of `out/`. A query string is dropped, a fragment must name an id on its page, and an external address is listed but not fetched.
- **Landmarks: `pnpm check:landmarks`** reads every HTML file of `out/` (`scripts/check-landmarks.mjs`, with jsdom): each `aria-labelledby` points to an id that exists, the first focusable element is the skip link, no positive `tabindex`, and the home has its three named regions.
- **Scripts: `pnpm check:budgets`** sums the gzipped JavaScript `/` loads from `out/index.html` against `SCRIPT_BUDGET_BYTES` (210 KB, see the decision below). It also requires every `@font-face` to load woff2 first and to be a unicode-range subset.
- **Performance: `pnpm perf`** serves `out/` and runs Lighthouse (mobile and desktop) on `/`, `/blog/` and one post. Each profile runs three times and the check reads the median of each number (`RUNS_PER_PROFILE`); the `static.guilherr.me` loader is blocked during the runs, as on the other sites. Budgets: performance ≥ 0.9, accessibility = 1, best practices ≥ 0.95, SEO ≥ 0.95; on the phone profile, LCP ≤ 2000 ms, CLS ≤ 0.02, TBT ≤ 300 ms.

## Test pyramid

- **Count: `pnpm check:pyramid`** (`scripts/check-pyramid.mjs`, in `pnpm check` and in the CI `unit` job). It counts the executed cases of `vitest run` (JSON report) and of `playwright test --list` (JSON report; no server starts), and computes the e2e share (e2e cases over all cases). `scripts/pyramid.json` holds `goalE2eShare` (0.05) and `maxE2eShare`. The check fails above `maxE2eShare` and prints a notice above the goal.
- **The limit only goes down.** `maxE2eShare` is raised only by a pull request that changes this line and says why, and the value is the share rounded up at its third decimal.
- **New lint rules for tests:** `local/no-network-idle`, `local/no-focused-or-skipped-tests`, `local/no-force-option`, `local/no-nondeterminism-in-tests`, `local/no-empty-catch-in-tests` (all the test files and e2e helpers) and `local/e2e-fixture-import` (the e2e specs). Each has its failing cases in `scripts/eslint-local-rules.test.mjs`. The Vitest rules of `.oxlintrc.json` also cover the component tests.

**Changing a budget.** A budget is raised only in a pull request that adds an ADR line here saying why and what the new value is; a check is never passed by an ignore or a larger limit.

**Decisions.**

- **2026-11-24: script budget 150 KB → 210 KB gzip.** The home page loads 195 KiB (199,918 bytes) of JavaScript: Next's runtime, React, and the page's own chunks. The owner chose to raise the budget rather than cut the JavaScript in this wave. The new limit leaves about 7% of room; reducing the JavaScript is the open follow-up, and the budget comes back down when it is done.
- **2026-11-24: TBT budget 150 ms → 200 ms (phone profile).** The owner chose to raise it. Measured on this machine over several runs of `pnpm perf`, the home and the blog read between 47 and 194 ms, so 150 failed about one run in three on noise alone. The other timing budgets (LCP 2000 ms, CLS 0.02) and the score budgets are unchanged.
- **2026-12-03: e2e share limit 0.053, goal 0.05 (`scripts/pyramid.json`).** The migration of the browser checks that a unit or a jsdom test can make left 37 e2e cases out of 700 executed cases (5.29%). The limit is that share rounded up at its third decimal; the goal is kept, and the notice stays until the share is under it. ADR 0011 has the reasons.
- **2026-11-24: TBT budget 200 ms → 300 ms and performance score budget 0.95 → 0.9.** The owner chose to raise both, and to check the median of three runs per profile instead of one run, the way the `ultimate-nostalgia-online` repository does. One run on the CI runner spikes too often for a 200 ms and 0.95 floor to be a fair gate. The loader of the owner's tag manager is blocked during the runs, so its third-party script does not count against the page.
