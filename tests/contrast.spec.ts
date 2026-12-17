import { expect, test } from "@playwright/test";

import { FLOOR, format, ratio, resolveTokens, type Requirement, type Rgba } from "./support/contrast";

/*
 * Colour contrast, measured in a browser against the real production build.
 *
 * Thirty-four text and non-text pairs across all four palette x mode
 * combinations: 136 ratios, measured from the pixels the engine actually
 * resolves, each asserted two ways:
 *
 *   1. it meets its WCAG floor — 4.5 for text, 3 for non-text indicators, and
 *      nothing for the two pairs recorded as decorative;
 *   2. it is within ±0.1 of the value this file documents.
 *
 * The second assertion is the one that earns its keep. The first proves the
 * result passes AA; only the second proves the implementation is the intended
 * palette rather than some other one that also happens to pass. If a value ever
 * drifts, the fix is to report it — not to adjust a colour, and not to widen
 * the tolerance, until the test goes quiet.
 *
 * The two floors are WCAG requirements. The documented ratios are what this
 * palette measures today; they are a drift detector, not a requirement.
 *
 * NO SPECIMEN IS INVOLVED. This runs against `/` from the same static build the
 * rest of the suite serves. All four combinations ship in every build, so the
 * test only has to switch the two root attributes to reach them — and writing a
 * DOM attribute is unaffected by the Content Security Policy, which polices
 * parsed markup and inline styles, not the DOM.
 */

type Pair = {
  label: string;
  fg: string;
  bg: string;
  requirement: Requirement;
  /** Measured ratios, in COMBINATIONS order. */
  documented: readonly [number, number, number, number];
};

const COMBINATIONS = [
  { palette: "earth", mode: "light", label: "Earth light" },
  { palette: "earth", mode: "dark", label: "Earth dark" },
  { palette: "warm", mode: "light", label: "Warm light" },
  { palette: "warm", mode: "dark", label: "Warm dark" },
] as const;

/* Every text and non-text pair the design puts on screen. */
const PAIRS: readonly Pair[] = [
  { label: "Body text on page", fg: "--text", bg: "--page", requirement: "text", documented: [12.26, 15.29, 11.03, 15.06] },
  { label: "Secondary text on page", fg: "--text-muted", bg: "--page", requirement: "text", documented: [6.14, 7.95, 5.78, 8.18] },
  { label: "Accent text on page", fg: "--accent", bg: "--page", requirement: "text", documented: [6.15, 10.3, 5.08, 9.45] },
  { label: "Secondary text on stack tag", fg: "--text-muted", bg: "--chip", requirement: "text", documented: [5.44, 7.03, 5.15, 6.84] },
  { label: "Button label on button", fg: "--button-text", bg: "--button-bg", requirement: "text", documented: [12.26, 10.3, 11.03, 8.61] },
  { label: "Profile text", fg: "--profile-text", bg: "--profile-bg", requirement: "text", documented: [10.24, 12.26, 9.3, 12.6] },
  { label: "Profile body", fg: "--profile-text-muted", bg: "--profile-bg", requirement: "text", documented: [6.9, 7.54, 6.44, 7.69] },
  { label: "Profile accent", fg: "--profile-accent", bg: "--profile-bg", requirement: "text", documented: [6.9, 8.26, 5.84, 7.9] },
  { label: "Profile card text", fg: "--profile-text", bg: "--profile-card", requirement: "text", documented: [8.49, 10.24, 8.08, 11.03] },
  { label: "Profile card label", fg: "--profile-text-muted", bg: "--profile-card", requirement: "text", documented: [5.72, 6.3, 5.59, 6.74] },
  { label: "Experience text", fg: "--text", bg: "--experience-bg", requirement: "text", documented: [10.23, 13.81, 8.63, 13.47] },
  { label: "Experience secondary", fg: "--experience-text-muted", bg: "--experience-bg", requirement: "text", documented: [6.29, 8.18, 6.32, 8.23] },
  { label: "Role card secondary", fg: "--experience-text-muted", bg: "--experience-card", requirement: "text", documented: [7.54, 6.97, 8.08, 6.74] },
  { label: "Role card dates (accent)", fg: "--accent", bg: "--experience-card", requirement: "text", documented: [6.15, 7.93, 5.08, 6.92] },
  { label: "Earlier Work secondary", fg: "--text-muted", bg: "--earlier-surface", requirement: "text", documented: [5.51, 7.18, 5.15, 7.32] },
  { label: "Contact text", fg: "--contact-text", bg: "--contact-bg", requirement: "text", documented: [7.52, 6.08, 5.78, 8.37] },
  { label: "Contact secondary", fg: "--contact-text-muted", bg: "--contact-bg", requirement: "text", documented: [6.48, 5.08, 4.9, 6.42] },
  { label: "Contact accent (hover/focus)", fg: "--contact-accent", bg: "--contact-bg", requirement: "text", documented: [7.52, 5.09, 4.85, 5.84] },
  { label: "Footer text", fg: "--footer-text", bg: "--footer-bg", requirement: "text", documented: [7.88, 16.74, 12.6, 16.5] },
  { label: "Footer secondary", fg: "--footer-text-muted", bg: "--footer-bg", requirement: "text", documented: [5.61, 7.86, 7.69, 7.13] },
  /* The appearance controls. Their resting surface is --page, which the first
     two rows already measure; --hover is the fill a control takes under the
     pointer, and the text on it has to hold up there too. The disabled state
     of the text-size pill is not measured: WCAG 1.4.3 exempts inactive
     components, and it is drawn by compositing --text at 40% rather than by
     any token pair. */
  { label: "Control label on hover fill", fg: "--text", bg: "--hover", requirement: "text", documented: [10.85, 13.52, 9.84, 12.6] },
  { label: "Control secondary on hover fill", fg: "--text-muted", bg: "--hover", requirement: "text", documented: [5.44, 7.03, 5.15, 6.84] },
  { label: "Palette option on its selected fill", fg: "--text", bg: "--chip", requirement: "text", documented: [10.85, 13.52, 9.84, 12.6] },
  { label: "Focus ring vs page", fg: "--accent", bg: "--page", requirement: "non-text", documented: [6.15, 10.3, 5.08, 9.45] },
  { label: "Bullet mark vs page", fg: "--accent-mark", bg: "--page", requirement: "non-text", documented: [3.57, 10.3, 3.46, 8.61] },
  /* The illustrations' own labels — BCN / AMS, the fare, the times. The
     artwork always draws on paper, so the ratio does not change with the
     mode. The accent fills and
     hairlines inside an illustration are not measured: they are decorative
     graphics carrying nothing the text does not say. */
  { label: "Artwork label on ticket", fg: "--art-ink", bg: "--art-ticket", requirement: "text", documented: [12.93, 12.93, 11.72, 11.72] },
  { label: "Artwork label on paper", fg: "--art-ink", bg: "--art-paper", requirement: "text", documented: [13.52, 13.52, 12.25, 12.25] },
  { label: "Artwork label on soft fill", fg: "--art-ink", bg: "--art-soft", requirement: "text", documented: [11.66, 11.66, 11.03, 11.03] },
  /* The email preview follows its own colour mode, not the palette, so each
     row documents one ratio four times. Nothing else reaches these. */
  { label: "Preview text on email paper · light", fg: "--email-ink-light", bg: "--email-paper-light", requirement: "text", documented: [8.24, 8.24, 8.24, 8.24] },
  { label: "Preview text on email paper · dark", fg: "--email-ink-dark", bg: "--email-paper-dark", requirement: "text", documented: [7.97, 7.97, 7.97, 7.97] },
  { label: "Preview text on stage · light", fg: "--email-ink-light", bg: "--email-stage-light", requirement: "text", documented: [6.95, 6.95, 6.95, 6.95] },
  { label: "Preview text on stage · dark", fg: "--email-ink-dark", bg: "--email-stage-dark", requirement: "text", documented: [7.48, 7.48, 7.48, 7.48] },
  /* Decorative: the word reads without its full stop, and the tag borders
     carry no information. Measured and reported, never floored. */
  { label: "Wordmark dot vs page", fg: "--wordmark-dot", bg: "--page", requirement: "decorative", documented: [1.99, 10.3, 2.13, 8.61] },
  { label: "Tag border vs page", fg: "--border", bg: "--page", requirement: "decorative", documented: [1.27, 1.36, 1.28, 1.37] },
];

/*
 * Section surfaces, and what each re-maps. The generic name a component reads
 * must resolve, inside the surface, to the surface token the contrast table
 * measured. Experience deliberately does not re-map --text, and the footer has
 * no hairline token of its own, so --border becomes its muted text colour.
 */
const SURFACES = [
  {
    id: "profile",
    remaps: [
      ["--text", "--profile-text"],
      ["--text-muted", "--profile-text-muted"],
      ["--accent", "--profile-accent"],
      ["--accent-mark", "--profile-accent"],
      ["--border", "--profile-border"],
      ["--card", "--profile-card"],
    ],
  },
  {
    id: "experience",
    remaps: [
      ["--text-muted", "--experience-text-muted"],
      ["--border", "--experience-border"],
      ["--card", "--experience-card"],
    ],
  },
  {
    id: "contact",
    remaps: [
      ["--text", "--contact-text"],
      ["--text-muted", "--contact-text-muted"],
      ["--accent", "--contact-accent"],
      ["--accent-mark", "--contact-accent"],
      ["--border", "--contact-border"],
    ],
  },
  {
    id: "footer",
    remaps: [
      ["--text", "--footer-text"],
      ["--text-muted", "--footer-text-muted"],
      ["--border", "--footer-text-muted"],
      ["--accent", "--footer-text"],
    ],
  },
] as const;

const TOLERANCE = 0.1;

async function selectCombination(
  page: import("@playwright/test").Page,
  palette: string,
  mode: string,
): Promise<void> {
  await page.evaluate(
    ({ palette: p, mode: m }) => {
      document.documentElement.dataset.palette = p;
      document.documentElement.dataset.mode = m;
    },
    { palette, mode },
  );
}

for (const [index, combination] of COMBINATIONS.entries()) {
  test(`contrast · ${combination.label}`, async ({ page }) => {
    await page.goto("/");
    await selectCombination(page, combination.palette, combination.mode);

    const names = [...new Set(PAIRS.flatMap((pair) => [pair.fg, pair.bg]))];
    const resolved = await resolveTokens(page, names);

    /* Every pair is measured before anything is asserted, so one failure
       reports the whole picture rather than stopping at the first row. */
    const rows = PAIRS.map((pair) => {
      const fg = resolved[pair.fg]!;
      const bg = resolved[pair.bg]!;
      return {
        ...pair,
        expected: pair.documented[index]!,
        measured: ratio(fg, bg),
        colours: `${format(fg)} on ${format(bg)}`,
      };
    });

    const belowFloor = rows.filter((row) => row.measured < FLOOR[row.requirement]);
    expect(
      belowFloor.map((row) => `${row.label}: ${row.measured.toFixed(2)} < ${FLOOR[row.requirement]} (${row.colours})`),
      `${combination.label} — pairs below their WCAG floor`,
    ).toEqual([]);

    const drifted = rows.filter((row) => Math.abs(row.measured - row.expected) > TOLERANCE);
    expect(
      drifted.map((row) => `${row.label}: measured ${row.measured.toFixed(2)}, baseline says ${row.expected} (${row.colours})`),
      `${combination.label} — measured ratios disagree with the documented baseline by more than ±${TOLERANCE}. ` +
        `Report the discrepancy; do not adjust a colour to satisfy this test`,
    ).toEqual([]);
  });

  test(`surface re-maps · ${combination.label}`, async ({ page }) => {
    await page.goto("/");
    await selectCombination(page, combination.palette, combination.mode);

    for (const surface of SURFACES) {
      await page.evaluate((id) => {
        document.querySelector("#surface-probe")?.remove();
        const host = document.createElement("div");
        host.id = "surface-probe";
        host.dataset.surface = id;
        document.body.appendChild(host);
      }, surface.id);

      const generic = surface.remaps.map(([name]) => name);
      const expected = surface.remaps.map(([, name]) => name);

      const inside = await resolveTokens(page, generic, "#surface-probe");
      const atRoot = await resolveTokens(page, expected);

      const wrong = surface.remaps
        .map(([genericName, surfaceName]) => ({
          genericName,
          surfaceName,
          got: format(inside[genericName]!),
          want: format(atRoot[surfaceName]!),
        }))
        .filter((entry) => entry.got !== entry.want);

      expect(
        wrong.map((entry) => `${entry.genericName} inside [data-surface="${surface.id}"] is ${entry.got}, expected ${entry.surfaceName} = ${entry.want}`),
        `${combination.label} — [data-surface="${surface.id}"] re-map`,
      ).toEqual([]);
    }
  });
}

/*
 * The filled button, in every state it has.
 *
 * The table above measures the resting token pair only, and a hover regression
 * hid behind that: `a:hover` outranks `.btn`, so the label took the page accent
 * on the fill. So this measures the element the browser draws rather than the
 * tokens it was built from.
 *
 * `brightness()` is applied here because a filter is a paint-time effect no
 * computed style reports. Per Filter Effects it is a per-channel multiply in
 * sRGB; sampling a screenshot instead would need a PNG decoder.
 */

const BUTTON_STATES = ["rest", "hover", "focus-visible", "active"] as const;

const brighten = (colour: Rgba, amount: number): Rgba => [
  Math.min(255, Math.round(colour[0] * amount)),
  Math.min(255, Math.round(colour[1] * amount)),
  Math.min(255, Math.round(colour[2] * amount)),
  colour[3],
];

const parse = (colour: string): Rgba => {
  const [r, g, b, a = 1] = colour.match(/[\d.]+/g)!.map(Number) as number[];
  return [r!, g!, b!, a];
};

for (const combination of COMBINATIONS) {
  test(`button states · ${combination.label}`, async ({ page }) => {
    /* The 404 puts the button on the page surface with nothing around it. */
    await page.goto("/404");
    await selectCombination(page, combination.palette, combination.mode);

    const button = page.locator("main a.btn");
    const tokens = await resolveTokens(page, ["--button-text", "--button-bg", "--accent", "--page"]);

    const read = async () =>
      button.evaluate((element) => {
        const style = getComputedStyle(element);
        return { color: style.color, background: style.backgroundColor, filter: style.filter };
      });

    const failures: string[] = [];

    for (const state of BUTTON_STATES) {
      if (state === "hover") await button.hover();
      if (state === "focus-visible") {
        await page.mouse.move(0, 0);
        await button.focus();
      }
      if (state === "active") {
        await button.hover();
        await page.mouse.down();
      }

      const drawn = await read();
      /* `none` for every state but hover, where it is brightness(1.12). */
      const amount = Number(/[\d.]+/.exec(drawn.filter)?.[0] ?? 1);
      const fg = brighten(parse(drawn.color), amount);
      const bg = brighten(parse(drawn.background), amount);
      const measured = ratio(fg, bg);

      if (measured < FLOOR.text) {
        failures.push(
          `${state}: label ${measured.toFixed(2)} < ${FLOOR.text} (${format(fg)} on ${format(bg)})`,
        );
      }

      /* The fill is what identifies the control against the page it sits on. */
      const vsPage = ratio(bg, tokens["--page"]!);
      if (vsPage < FLOOR["non-text"]) {
        failures.push(`${state}: fill vs page ${vsPage.toFixed(2)} < ${FLOOR["non-text"]}`);
      }

      /* Released away from the link: a mouseup over it would complete the
         click and navigate to the home page mid-test. */
      if (state === "active") {
        await page.mouse.move(0, 0);
        await page.mouse.up();
      }
    }

    expect(failures, `${combination.label} — filled button`).toEqual([]);

    /* Separate from the ratio: any passing colour would satisfy that, only
       this says the button kept its own. */
    const expected = format(tokens["--button-text"]!);
    const seen: Record<string, string> = {};

    await page.mouse.move(0, 0);
    seen.rest = format(parse((await read()).color));
    await button.hover();
    seen.hover = format(parse((await read()).color));
    await page.mouse.move(0, 0);
    await button.focus();
    seen["focus-visible"] = format(parse((await read()).color));

    expect(seen, `${combination.label} — the label must stay --button-text`).toEqual({
      rest: expected,
      hover: expected,
      "focus-visible": expected,
    });

    /* Drawn at a 3px offset, so it is measured against the page, not the fill. */
    const outline = await button.evaluate((element) => {
      const style = getComputedStyle(element);
      return { colour: style.outlineColor, width: style.outlineWidth, offset: style.outlineOffset };
    });

    expect(outline.width).toBe("2px");
    expect(outline.offset).toBe("3px");
    expect(
      ratio(parse(outline.colour), tokens["--page"]!),
      `${combination.label} — focus ring against the page it is drawn on`,
    ).toBeGreaterThanOrEqual(FLOOR["non-text"]);
  });
}
