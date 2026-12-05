import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { JSDOM } from "jsdom";

const OUT = "out";
const HOME_FILE = "index.html";
const HTML_SUFFIX = ".html";
const SCRIPT_ARG = 1;
const ONE = 1;
const SECTION_SELECTOR = "section[aria-labelledby]";
const LABELLED_BY = "aria-labelledby";
const FOCUSABLE_SELECTOR =
  "a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex='-1'])";
const SKIP_LINK_NAME = "Skip to content";
const SKIP_LINK_HREF = "#main";
const HOME_REGIONS = ["What I've been writing", "Words I build on", "Let's talk"];

export const findBrokenSectionLabels = (document) =>
  // Why: a section that names itself with aria-labelledby is a named region only while the id it points to exists.
  [...document.querySelectorAll(SECTION_SELECTOR)]
    .filter((section) => document.getElementById(section.getAttribute(LABELLED_BY) ?? "") === null)
    .map((section) => `${section.id || "(no id)"} -> ${section.getAttribute(LABELLED_BY)}`);

export const findFocusOrderProblems = (document) => {
  const problems = [];
  // Why: the first Tab of a visitor reaches the skip link, and no positive tabindex moves a control ahead of it in the order.
  const first = document.querySelector(FOCUSABLE_SELECTOR);
  if (first === null || first.textContent.trim() !== SKIP_LINK_NAME || first.getAttribute("href") !== SKIP_LINK_HREF) {
    problems.push("focus order: the first focusable element is not the skip link");
  }
  for (const element of document.querySelectorAll("[tabindex]")) {
    if (Number(element.getAttribute("tabindex")) > 0) {
      problems.push(`focus order: positive tabindex on ${element.tagName.toLowerCase()}`);
    }
  }
  return problems;
};

const readSectionName = (document, section) =>
  document.getElementById(section.getAttribute(LABELLED_BY) ?? "")?.textContent.trim();

export const findMissingRegions = (document, names) => {
  // Why: a region's name is the text of the heading its section names through aria-labelledby, which is what a screen reader announces.
  const sections = [...document.querySelectorAll(SECTION_SELECTOR)];
  const sectionNames = sections.map((section) => readSectionName(document, section));
  return names.filter((name) => !sectionNames.includes(name)).map((name) => `region: no section named "${name}"`);
};

export const checkDocument = (html, { isHome }) => {
  const { document } = new JSDOM(html).window;
  const regionProblems = isHome ? findMissingRegions(document, HOME_REGIONS) : [];
  return [
    ...findBrokenSectionLabels(document).map((label) => `section label: ${label}`),
    ...findFocusOrderProblems(document),
    ...regionProblems,
  ];
};

const listHtml = (directory) =>
  readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) {
      return listHtml(path);
    }
    return entry.name.endsWith(HTML_SUFFIX) ? [path] : [];
  });

export const checkSite = (root = OUT) =>
  listHtml(root).flatMap((file) => {
    const isHome = file === join(root, HOME_FILE);
    const html = readFileSync(file, "utf8");
    return checkDocument(html, { isHome }).map((problem) => `${file}: ${problem}`);
  });

const isMain = () =>
  process.argv[SCRIPT_ARG] !== undefined && import.meta.url === pathToFileURL(process.argv[SCRIPT_ARG]).href;

if (isMain()) {
  const problems = checkSite();
  if (problems.length > 0) {
    process.stdout.write(`${problems.join("\n")}\n`);
    process.exitCode = ONE;
  } else {
    process.stdout.write(
      "check-landmarks: every page has named sections, a skip link first and no positive tabindex.\n",
    );
  }
}
