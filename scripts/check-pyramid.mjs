import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const LIMITS_FILE = "scripts/pyramid.json";
const SCRIPT_ARG = 1;
const ONE = 1;
const DECIMALS_SCALE = 1000;
const PERCENT_SCALE = 100;
const PERCENT_DECIMALS = 2;

export const countVitestCases = (report) => {
  // Why: the share is counted in executed cases, not in files: a file of many cases weighs what its cases weigh.
  return report.numTotalTests;
};

const countSuite = (suite) => {
  const ownTests = (suite.specs ?? []).reduce((total, spec) => total + spec.tests.length, 0);
  return (suite.suites ?? []).reduce((total, child) => total + countSuite(child), ownTests);
};

export const countPlaywrightCases = (report) => report.suites.reduce((total, suite) => total + countSuite(suite), 0);

export const roundUpShare = (e2eCases, totalCases) => {
  // Why: the limit is the share rounded up at its third decimal, so the run it was measured on passes; the limit only goes down after that.
  return Math.ceil((e2eCases * DECIMALS_SCALE) / totalCases) / DECIMALS_SCALE;
};

const formatPercent = (share) => `${(share * PERCENT_SCALE).toFixed(PERCENT_DECIMALS)}%`;

export const checkPyramid = ({ unitCases, e2eCases, goalE2eShare, maxE2eShare }) => {
  const totalCases = unitCases + e2eCases;
  const share = e2eCases / totalCases;
  const summary = `${e2eCases} e2e of ${totalCases} cases (${formatPercent(share)}); goal ${formatPercent(goalE2eShare)}, limit ${formatPercent(maxE2eShare)}.`;
  const problems = share > maxE2eShare ? [`e2e share is above the limit in ${LIMITS_FILE}: ${summary}`] : [];
  const notices =
    share > goalE2eShare
      ? [`e2e share is above the goal: move cases to a unit test where no browser is needed. ${summary}`]
      : [];
  return { summary, problems, notices };
};

export const readLimits = (text) => {
  const limits = JSON.parse(text);
  if (typeof limits.goalE2eShare !== "number" || typeof limits.maxE2eShare !== "number") {
    throw new Error(`${LIMITS_FILE} must hold goalE2eShare and maxE2eShare as numbers.`);
  }
  return limits;
};

const runVitestReport = () => {
  const tempRoot = tmpdir();
  const directory = mkdtempSync(join(tempRoot, "check-pyramid-"));
  const outputFile = join(directory, "vitest.json");
  const outputArg = `--outputFile=${outputFile}`;
  spawnSync("pnpm", ["exec", "vitest", "run", "--reporter=json", outputArg], { stdio: "ignore" });
  return JSON.parse(readFileSync(outputFile, "utf8"));
};

const runPlaywrightList = () => {
  const result = spawnSync("pnpm", ["exec", "playwright", "test", "--list", "--reporter=json"], {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "inherit"],
  });
  return JSON.parse(result.stdout);
};

const isMain = () =>
  process.argv[SCRIPT_ARG] !== undefined && import.meta.url === pathToFileURL(process.argv[SCRIPT_ARG]).href;

if (isMain()) {
  const limits = readLimits(readFileSync(LIMITS_FILE, "utf8"));
  const unitCases = countVitestCases(runVitestReport());
  const e2eCases = countPlaywrightCases(runPlaywrightList());
  const { summary, problems, notices } = checkPyramid({
    unitCases,
    e2eCases,
    goalE2eShare: limits.goalE2eShare,
    maxE2eShare: limits.maxE2eShare,
  });
  process.stdout.write(`check-pyramid: ${summary}\n`);
  for (const notice of notices) {
    process.stdout.write(`notice: ${notice}\n`);
  }
  if (problems.length > 0) {
    process.stdout.write(`${problems.join("\n")}\n`);
    process.exitCode = ONE;
  }
}
