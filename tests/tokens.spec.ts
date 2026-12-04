import { readFile } from "node:fs/promises";
import { resolve } from "node:path";

import { expect, test } from "@playwright/test";

/*
 * The development specimen covers the whole token layer.
 *
 * The specimen cannot be visited from the production build — it is dev-only by
 * design, and tests/build.spec.ts asserts that — so this reads the three source
 * files as text instead of rendering anything.
 *
 * It exists because the specimen's lists are hand-maintained copies of the
 * stylesheets, and they silently fell behind: three semantic roles and five
 * primitives were added to the stylesheets and never to the page that reviews
 * them. A token nobody can see is a token nobody checks, in the one place whose
 * entire purpose is checking them.
 *
 * Each list is asserted in both directions. A missing entry means a token goes
 * unreviewed; a stale entry means a swatch labelled with a name the stylesheets
 * no longer define, which draws as `transparent` and reads as a rendering bug.
 */

const read = (path: string) => readFile(resolve(process.cwd(), path), "utf8");

/* Capture group 1 of every match. Typed as possibly absent under strict mode,
   and genuinely absent for a pattern that matched without it. */
const captures = (text: string, pattern: RegExp): string[] =>
  [...text.matchAll(pattern)].flatMap((match) => (match[1] === undefined ? [] : [match[1]]));

/* Role names come from one palette x mode block. The file defines the same
   forty names four times, and its swatch names — which are deliberately not
   roles — sit outside every combination block. */
function rolesOf(css: string): string[] {
  const block = css.match(/\[data-palette="earth"\]\[data-mode="light"\]\s*\{([\s\S]*?)\n\}/)?.[1];
  expect(block, "the earth/light combination block was not found in semantic.css").toBeTruthy();
  return captures(block ?? "", /^\s*--([a-z0-9-]+):/gm);
}

const primitivesOf = (css: string) =>
  captures(css, /^\s*--((?:earth|warm)-[a-z]+(?:-\d+)?):/gm);

/* What the page lists, and what it can actually paint. The two are separate
   arrays in the source: a name in the first with no rule in the second draws an
   empty swatch, which is the failure this file is here to catch. */
function specimenLists(source: string, arrayName: string, attribute: string) {
  const start = source.indexOf(`const ${arrayName} = [`);
  expect(start, `${arrayName} was not found in the specimen`).toBeGreaterThan(-1);
  const declared = source.slice(start, source.indexOf("] as const;", start));

  /* Only the `tokens:` arrays. Both lists also carry a `label:` or `family:`
     string per group, which is a heading rather than a token name. */
  return {
    listed: captures(declared, /tokens:\s*\[([^\]]*)\]/g).flatMap((group) =>
      captures(group, /"([a-z0-9-]+)"/g),
    ),
    painted: captures(source, new RegExp(`\\[data-${attribute}="([a-z0-9-]+)"\\]`, "g")),
  };
}

const sorted = (values: readonly string[]) => [...new Set(values)].sort();

test("the specimen reviews every semantic role", async () => {
  const roles = rolesOf(await read("src/styles/semantic.css"));
  const { listed, painted } = specimenLists(
    await read("src/dev/specimen.astro"),
    "colourGroups",
    "token",
  );

  expect(roles.length, "semantic.css should define forty roles per combination").toBe(40);

  expect(
    sorted(listed),
    "the specimen's colourGroups and semantic.css disagree — a role added to the stylesheet must be added to the page that reviews it",
  ).toEqual(sorted(roles));

  expect(
    sorted(painted),
    "every listed role needs its own background rule, or its swatch draws transparent",
  ).toEqual(sorted(roles));
});

test("the specimen reviews every colour primitive", async () => {
  const primitives = primitivesOf(await read("src/styles/primitives.css"));
  const { listed, painted } = specimenLists(
    await read("src/dev/specimen.astro"),
    "primitiveFamilies",
    "prim",
  );

  /* 72 numbered ramp steps plus --earth-white and --warm-white. */
  expect(primitives.length, "primitives.css should define 74 colours").toBe(74);

  expect(
    sorted(listed),
    "the specimen's primitiveFamilies and primitives.css disagree. This is the only page allowed to show a primitive, so one missing here is never seen at all",
  ).toEqual(sorted(primitives));

  expect(
    sorted(painted),
    "every listed primitive needs its own background rule, or its step draws transparent",
  ).toEqual(sorted(primitives));
});

test("each primitive family reads as a lightness ladder", async () => {
  const { listed } = specimenLists(
    await read("src/dev/specimen.astro"),
    "primitiveFamilies",
    "prim",
  );

  /* The names carry CIE L*, which is the whole point of showing them as rows:
     a value inserted in the wrong place makes the ladder lie about the ramp. */
  const ladders = new Map<string, number[]>();
  for (const name of listed) {
    const step = /^((?:earth|warm)-[a-z]+)-(\d+)$/.exec(name);
    const family = step?.[1];
    const lightness = step?.[2];
    if (family === undefined || lightness === undefined) continue;
    ladders.set(family, [...(ladders.get(family) ?? []), Number(lightness)]);
  }

  for (const [family, steps] of ladders) {
    expect(steps, `${family} is not listed in ascending lightness`).toEqual(
      [...steps].sort((a, b) => a - b),
    );
  }
});
