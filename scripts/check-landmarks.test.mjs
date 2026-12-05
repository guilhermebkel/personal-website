import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { JSDOM } from "jsdom";
import { describe, expect, it } from "vitest";
import {
  checkDocument,
  checkSite,
  findBrokenSectionLabels,
  findFocusOrderProblems,
  findMissingRegions,
} from "./check-landmarks.mjs";

const parseDocument = (html) => new JSDOM(html).window.document;

const SKIP_LINK = '<a href="#main">Skip to content</a>';
const WRITING = "What I've been writing";
const WORDS = "Words I build on";
const TALK = "Let's talk";
const HOME_HTML = `<body>${SKIP_LINK}<main id="main"><section aria-labelledby="writing-title"><h2 id="writing-title">${WRITING}</h2></section><section aria-labelledby="words-title"><h2 id="words-title">${WORDS}</h2></section><section aria-labelledby="talk-title"><h2 id="talk-title">${TALK}</h2></section></main></body>`;

describe("findBrokenSectionLabels()", () => {
  it("passes a labelled section whose heading id exists", () => {
    const problems = findBrokenSectionLabels(
      parseDocument(
        '<main><section id="posts" aria-labelledby="posts-title"><h2 id="posts-title">Posts</h2></section></main>',
      ),
    );

    expect(problems).toStrictEqual([]);
  });

  it("reports a section whose heading id is missing, by its id and the id it names", () => {
    const problems = findBrokenSectionLabels(
      parseDocument(
        '<main><section id="posts" aria-labelledby="posts-title"><h2 id="other-title">Posts</h2></section></main>',
      ),
    );

    expect(problems).toStrictEqual(["posts -> posts-title"]);
  });
});

describe("findFocusOrderProblems()", () => {
  it("passes a page whose first focusable element is the skip link", () => {
    const problems = findFocusOrderProblems(
      parseDocument(`<body>${SKIP_LINK}<button type="button">Menu</button></body>`),
    );

    expect(problems).toStrictEqual([]);
  });

  it("reports a control that comes before the skip link", () => {
    const problems = findFocusOrderProblems(
      parseDocument(`<body><button type="button">Menu</button>${SKIP_LINK}</body>`),
    );

    expect(problems).toStrictEqual(["focus order: the first focusable element is not the skip link"]);
  });

  it("reports a positive tabindex, which moves a control ahead in the order", () => {
    const problems = findFocusOrderProblems(parseDocument(`<body>${SKIP_LINK}<a href="/x" tabindex="2">X</a></body>`));

    expect(problems).toStrictEqual(["focus order: positive tabindex on a"]);
  });

  it("does not report a tabindex of 0 or -1, which keep the natural order", () => {
    const problems = findFocusOrderProblems(parseDocument(`<body>${SKIP_LINK}<div tabindex="-1">Note</div></body>`));

    expect(problems).toStrictEqual([]);
  });
});

describe("findMissingRegions()", () => {
  it("passes when each name is the heading of a labelled section", () => {
    const problems = findMissingRegions(parseDocument(HOME_HTML), [WRITING, TALK]);

    expect(problems).toStrictEqual([]);
  });

  it("reports a name that no labelled section carries", () => {
    const problems = findMissingRegions(parseDocument("<main></main>"), [TALK]);

    expect(problems).toStrictEqual([`region: no section named "${TALK}"`]);
  });
});

describe("checkDocument()", () => {
  it("passes the home page when it has its three named regions", () => {
    expect(checkDocument(HOME_HTML, { isHome: true })).toStrictEqual([]);
  });

  it("does not look for the home regions on another page", () => {
    expect(checkDocument("<body></body>", { isHome: false })).toStrictEqual([
      "focus order: the first focusable element is not the skip link",
    ]);
  });
});

describe("checkSite()", () => {
  it("reads every HTML file under the folder and names the page that breaks", () => {
    const tempRoot = tmpdir();
    const directory = mkdtempSync(join(tempRoot, "check-landmarks-"));
    const blogDirectory = join(directory, "blog");
    const blogPage = join(blogDirectory, "index.html");
    const brokenPage = `<body>${SKIP_LINK}<section id="posts" aria-labelledby="posts-title"><h2 id="other-title">Posts</h2></section></body>`;
    const homePage = join(directory, "index.html");
    const notes = join(directory, "notes.txt");
    mkdirSync(blogDirectory);
    writeFileSync(homePage, HOME_HTML);
    writeFileSync(blogPage, brokenPage);
    writeFileSync(notes, "not HTML");

    const problems = checkSite(directory);

    expect(problems).toStrictEqual([`${blogPage}: section label: posts -> posts-title`]);
  });
});
