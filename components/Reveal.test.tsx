// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { cleanup, render } from "@testing-library/react";
import { compile } from "tailwindcss";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { Reveal } from "@components/Reveal.tsx";
import { IntersectionObserverBuilder } from "@/Builders/IntersectionObserverBuilder.ts";

const ROOT = process.cwd();
const APP_STYLESHEET = resolve(ROOT, "app/globals.css");
const SCOPED_NAME_PARTS = 2;
const CLASS_PATTERN = /\.((?:\\.|[\w-])+)/gu;
const ATTRIBUTE_PATTERN = /\[([\w-]+)="([^"]*)"\]/gu;
const ESCAPE_PATTERN = /\\(.)/gu;
const RISE_DECLARATION = "animation: var(--animate-rise)";
const DURATION_DECLARATION = "animation-duration:";

type Rule = { selector: string; body: string };
type ExportEntry = string | { style?: string; default?: string; import?: string };
type SubpathToExportEntry = Record<string, ExportEntry>;
type PackageManifest = { exports?: SubpathToExportEntry; style?: string; main?: string };

const readManifest = (packageDir: string): PackageManifest => {
  const text = readFileSync(join(packageDir, "package.json"), "utf8");
  return JSON.parse(text) as PackageManifest;
};

const resolveStylesheet = (id: string, base: string): string => {
  // Why: the stylesheet is compiled with the real Tailwind compiler, so the test reads the rules the browser gets; the imports of the app's stylesheet are resolved as its packages publish them.
  if (id.startsWith(".")) {
    return resolve(base, id);
  }
  const parts = id.split("/");
  const packageName = id.startsWith("@") ? parts.slice(0, SCOPED_NAME_PARTS).join("/") : (parts[0] ?? id);
  const subpath = `.${id.slice(packageName.length)}`;
  const packageDir = join(ROOT, "node_modules", packageName);
  const manifest = readManifest(packageDir);
  const entry = manifest.exports?.[subpath];
  const target = typeof entry === "string" ? entry : (entry?.style ?? entry?.default ?? entry?.import);
  if (target !== undefined) {
    return join(packageDir, target);
  }
  return join(packageDir, subpath);
};

const buildRules = async (classNames: string[]): Promise<Rule[]> => {
  const compiler = await compile(readFileSync(APP_STYLESHEET, "utf8"), {
    base: dirname(APP_STYLESHEET),
    loadStylesheet: async (id, base) => {
      const path = resolveStylesheet(id, base);
      return Promise.resolve({ path, base: dirname(path), content: readFileSync(path, "utf8") });
    },
  });
  const css = compiler.build(classNames);
  // Why: every "}" ends the innermost block, so the text before the last "{" of a chunk is that block's selector, as globals-css-check reads it; a rule inside @media is read the same way.
  return css.split("}").flatMap((chunk) => {
    const open = chunk.lastIndexOf("{");
    if (open === -1) {
      return [];
    }
    const before = chunk.slice(0, open);
    return [{ selector: before.slice(before.lastIndexOf("{") + 1).trim(), body: chunk.slice(open + 1).trim() }];
  });
};

const isApplied = (element: HTMLElement, selector: string): boolean => {
  // Why: the rules that apply to an element are the ones whose selector it matches, as the browser decides it. The selectors are compounds of classes and attribute selectors, the only kinds Tailwind writes for these utilities; any other selector is not counted as applying.
  const rest = selector.replace(CLASS_PATTERN, "").replace(ATTRIBUTE_PATTERN, "").trim();
  if (rest !== "") {
    return false;
  }
  const classes = [...selector.matchAll(CLASS_PATTERN)].map((match) => (match[1] ?? "").replace(ESCAPE_PATTERN, "$1"));
  const attributes = [...selector.matchAll(ATTRIBUTE_PATTERN)].map((match) => ({
    name: match[1] ?? "",
    value: match[2] ?? "",
  }));
  return (
    classes.every((className) => element.classList.contains(className)) &&
    attributes.every(({ name, value }) => element.getAttribute(name) === value)
  );
};

const countSpecificity = (selector: string): number => {
  // Why: CSS specificity of a selector made of classes and attribute selectors: each class and each attribute counts once; an escaped character is part of a class name, so it is removed first.
  const unescaped = selector.replace(/\\./gu, "");
  return (unescaped.match(/[.[]/gu) ?? []).length;
};

const readEntrance = async (element: HTMLElement) => {
  const rules = await buildRules(element.className.split(" "));
  const appliedRules = rules.filter((rule) => isApplied(element, rule.selector));
  return {
    riseRules: appliedRules.filter((rule) => rule.body.includes(RISE_DECLARATION)),
    durationRules: appliedRules.filter((rule) => rule.body.includes(DURATION_DECLARATION)),
  };
};

describe("Reveal", () => {
  beforeEach(() => {
    IntersectionObserverBuilder.stubNeverSeen();
  });
  afterEach(cleanup);

  it("runs a quick block's entrance at the hover duration, with more specificity than the rise", async () => {
    const { getByRole } = render(
      <ul>
        <Reveal as="li" isQuick isImmediate>
          Quick item
        </Reveal>
      </ul>,
    );

    const { riseRules, durationRules } = await readEntrance(getByRole("listitem"));
    const [durationRule] = durationRules;
    const [riseRule] = riseRules;

    expect(riseRules).toHaveLength(1);
    expect(durationRules).toHaveLength(1);
    expect(durationRule?.body).toBe("animation-duration: var(--duration-hover);");
    // Why: the rise is a shorthand, so it sets the duration too; the hover duration only holds if its rule is more specific.
    expect(countSpecificity(durationRule?.selector ?? "")).toBeGreaterThan(countSpecificity(riseRule?.selector ?? ""));
  });

  it("keeps the page's rise duration for a block that is not quick", async () => {
    const { getByRole } = render(
      <ul>
        <Reveal as="li" isImmediate>
          Item
        </Reveal>
      </ul>,
    );

    const { riseRules, durationRules } = await readEntrance(getByRole("listitem"));

    expect(riseRules).toHaveLength(1);
    expect(durationRules).toHaveLength(0);
  });
});
