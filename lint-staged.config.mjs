import { relative } from "node:path";
import { findAffectedSpecs, listAllSpecs } from "./scripts/affected-specs.mjs";

const SOURCE_FILES = "**/*.{ts,tsx,mjs}";
const TYPESCRIPT_FILES = "**/*.{ts,tsx}";
const ANY_FILE = "**/*";

const quotePaths = (files) => {
  // Why: lint-staged passes absolute paths and runs a string command without a shell, so each path is quoted by hand.
  return files.map((file) => JSON.stringify(file)).join(" ");
};

const getRelativePath = (cwd, files) => {
  return files.map((file) => relative(cwd, file));
};

export const buildLintCommand = (files) => {
  // Why: Oxlint and ESLint both run through scripts/lint.mjs; no `--fix`, so the working tree stays as it was.
  return `node scripts/lint.mjs --max-warnings=0 ${quotePaths(files)}`;
};

export const buildRelatedTestsCommand = (files) => {
  // Why: a change nothing imports (a script, a config) has no related test, and that is not a failure.
  return `vitest related --run --passWithNoTests ${quotePaths(files)}`;
};

export const buildFormatCommand = (files) => {
  // Why: `--ignore-unknown` skips the staged files Prettier has no parser for (images, fonts), so they never fail the commit.
  return `prettier --write --ignore-unknown ${quotePaths(files)}`;
};

export const buildTypecheckCommand = () => {
  // Why: `tsc` given file names ignores tsconfig.json, so the typecheck gets none and checks the whole project (incremental).
  return "tsc --noEmit";
};

export const buildQualityCommand = () => {
  // Why: knip, jscpd and dpdm read the whole project, never a file list.
  return "pnpm quality";
};

const findE2eSpecFiles = (files, cwd) => {
  const specs = findAffectedSpecs(getRelativePath(cwd, files), listAllSpecs(cwd));
  return specs.map((spec) => `e2e/${spec}.spec.ts`);
};

export const buildStaticExportCommand = (files, cwd = process.cwd()) => {
  // Why: only the e2e run reads `out/`, so the static export runs only when a spec is affected.
  return findE2eSpecFiles(files, cwd).length === 0 ? [] : "pnpm build";
};

export const buildE2eTestCommand = (files, cwd = process.cwd()) => {
  const specFiles = findE2eSpecFiles(files, cwd);
  if (specFiles.length === 0) {
    return [];
  }
  // Why: Playwright starts a server on a fixed port, so every changed file goes into one process, and the server serves the build in `out/`.
  return `pnpm test:e2e -- ${specFiles.join(" ")}`;
};

export default {
  [SOURCE_FILES]: [buildLintCommand, buildRelatedTestsCommand, buildQualityCommand],
  [TYPESCRIPT_FILES]: buildTypecheckCommand,
  // Why: lint-staged runs an array returned by a function as parallel inner tasks, so the build and the e2e run are separate steps of this sequential list.
  [ANY_FILE]: [buildFormatCommand, buildStaticExportCommand, buildE2eTestCommand],
};
