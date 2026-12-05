import { describe, expect, it } from "vitest";
import { countPlaywrightCases, countVitestCases, checkPyramid, readLimits, roundUpShare } from "./check-pyramid.mjs";

const GOAL = 0.05;
const LIMIT = 0.056;

describe("countPlaywrightCases()", () => {
  it("counts the tests of every suite, nested suites included, once per project", () => {
    const report = {
      suites: [
        {
          specs: [{ tests: [{}, {}] }],
          suites: [{ specs: [{ tests: [{}] }], suites: [{ specs: [{ tests: [{}, {}] }] }] }],
        },
      ],
    };

    expect(countPlaywrightCases(report)).toBe(5);
  });
});

describe("countVitestCases()", () => {
  it("reads the number of tests of the Vitest JSON report", () => {
    expect(countVitestCases({ numTotalTests: 587 })).toBe(587);
  });
});

describe("roundUpShare()", () => {
  it("rounds the share up at its third decimal", () => {
    expect(roundUpShare(37, 663)).toBe(0.056);
  });

  it("keeps a share that is exact at three decimals", () => {
    expect(roundUpShare(50, 1000)).toBe(0.05);
  });
});

describe("checkPyramid()", () => {
  it("passes with no notice when the e2e share is at the goal", () => {
    const result = checkPyramid({ unitCases: 950, e2eCases: 50, goalE2eShare: GOAL, maxE2eShare: LIMIT });

    expect(result.problems).toStrictEqual([]);
    expect(result.notices).toStrictEqual([]);
  });

  it("prints a notice, not a failure, while the e2e share is above the goal but within the limit", () => {
    const result = checkPyramid({ unitCases: 640, e2eCases: 37, goalE2eShare: GOAL, maxE2eShare: LIMIT });

    expect(result.problems).toStrictEqual([]);
    expect(result.notices).toStrictEqual([
      "e2e share is above the goal: move cases to a unit test where no browser is needed. 37 e2e of 677 cases (5.47%); goal 5.00%, limit 5.60%.",
    ]);
  });

  it("fails when the e2e share is above the limit", () => {
    const result = checkPyramid({ unitCases: 600, e2eCases: 40, goalE2eShare: GOAL, maxE2eShare: LIMIT });

    expect(result.problems).toStrictEqual([
      "e2e share is above the limit in scripts/pyramid.json: 40 e2e of 640 cases (6.25%); goal 5.00%, limit 5.60%.",
    ]);
  });
});

describe("readLimits()", () => {
  it("reads the goal and the limit of the checked-in file", () => {
    expect(readLimits('{ "goalE2eShare": 0.05, "maxE2eShare": 0.056 }')).toStrictEqual({
      goalE2eShare: 0.05,
      maxE2eShare: 0.056,
    });
  });

  it("refuses a file without a numeric limit", () => {
    expect(() => readLimits('{ "goalE2eShare": 0.05 }')).toThrow(
      "scripts/pyramid.json must hold goalE2eShare and maxE2eShare as numbers.",
    );
  });
});
