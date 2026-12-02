import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { describe, it, expect } from "vitest";
import lintStagedConfig, {
  buildE2eTestCommand,
  buildFormatCommand,
  buildLintCommand,
  buildRelatedTestsCommand,
  buildStaticExportCommand,
  buildTypecheckCommand,
} from "./lint-staged.config.mjs";

const CWD = process.cwd();
const UTIL = `${CWD}/src/Utils/TimeUtil.ts`;
const UTIL_TEST = `${CWD}/src/Utils/TimeUtil.test.ts`;
const BLOG_PAGE = `${CWD}/app/blog/page.tsx`;

describe("lint-staged config", () => {
  it("runs the static build and then the e2e run, as separate steps after the format step", () => {
    expect(lintStagedConfig["**/*"]).toStrictEqual([buildFormatCommand, buildStaticExportCommand, buildE2eTestCommand]);
  });

  it("formats the staged files with Prettier, skipping the types it does not parse", () => {
    expect(buildFormatCommand([UTIL, UTIL_TEST])).toBe(`prettier --write --ignore-unknown "${UTIL}" "${UTIL_TEST}"`);
  });

  it("fails a file whose class list is out of order and names it", () => {
    // Why: Prettier 3 skips anything in .gitignore, so the fixture sits in a folder that is not ignored, and it lives under the project so the Tailwind stylesheet resolves.
    const fixtureDir = mkdtempSync(join(CWD, "format-fixtures-"));
    try {
      const fixture = join(fixtureDir, "UnsortedClasses.tsx");
      writeFileSync(fixture, `export const Box = () => <div className="p-4 flex" />;\n`);
      const result = spawnSync("pnpm", ["exec", "prettier", "--check", fixture], { encoding: "utf8" });
      expect(result.status).not.toBe(0);
      expect(`${result.stdout}${result.stderr}`).toContain("UnsortedClasses.tsx");
    } finally {
      rmSync(fixtureDir, { recursive: true, force: true });
    }
  });

  it("lints the changed files without --fix", () => {
    expect(buildLintCommand([UTIL, UTIL_TEST])).toBe(`node scripts/lint.mjs --max-warnings=0 "${UTIL}" "${UTIL_TEST}"`);
  });

  it("runs the tests that import the changed files", () => {
    expect(buildRelatedTestsCommand([UTIL])).toBe(`vitest related --run --passWithNoTests "${UTIL}"`);
  });

  it("typechecks the project with no file arguments", () => {
    expect(buildTypecheckCommand()).toBe("tsc --noEmit");
  });

  it("builds and runs the blog specs for a blog page", () => {
    expect(buildStaticExportCommand([BLOG_PAGE])).toBe("pnpm build");
    expect(buildE2eTestCommand([BLOG_PAGE])).toBe("pnpm test:e2e -- e2e/blog.spec.ts e2e/matrix.spec.ts");
  });

  it("neither builds nor starts a browser for a Util and its test", () => {
    expect(buildStaticExportCommand([UTIL, UTIL_TEST])).toStrictEqual([]);
    expect(buildE2eTestCommand([UTIL, UTIL_TEST])).toStrictEqual([]);
  });
});
