import type { Page } from "@playwright/test";

/*
 * WCAG contrast, measured against the pixels the browser actually paints.
 *
 * TWO PROBLEMS THIS SOLVES, both learned the hard way.
 *
 * 1. The palette is declared with custom properties and color-mix(), and
 *    reading a custom property with getComputedStyle returns the unresolved
 *    expression. So each token is assigned to a probe element's `color` and
 *    read back, at which point the engine has resolved the mix, the cascade
 *    and the theme.
 *
 * 2. A colour produced by `color-mix(in oklab, ...)` computes to an
 *    `oklab(...)` string, not `rgb(...)` — correctly, since the computed value
 *    keeps its colour space. Parsing that as RGB silently yields garbage.
 *    Rather than reimplementing OKLab-to-sRGB and hoping it matches the
 *    engine, the resolved colour is painted onto a 1x1 canvas and the pixel is
 *    read back. That is sRGB by definition, needs no parsing, and is the same
 *    conversion the screen gets.
 *
 * Driven by tests/contrast.spec.ts against the real token pairs.
 *
 * `decorative` is not a WCAG requirement: it marks the two pairs the handoff
 * records with no target (the wordmark full stop and the tag borders), which
 * are measured and reported but never floored.
 */

export type Requirement = "text" | "large-text" | "non-text" | "decorative";
export type Rgba = readonly [r: number, g: number, b: number, a: number];

export const FLOOR: Record<Requirement, number> = {
  text: 4.5,
  "large-text": 3,
  "non-text": 3,
  decorative: 0,
};

/**
 * Resolves CSS colour expressions to sRGB pixels, in page context.
 *
 * `within` is a selector for the element the probe is appended to, so tokens
 * can be read inside a section surface that re-maps them. Omitted, the probe
 * sits on `body` and reads what the root element defines.
 */
export async function resolveTokens(
  page: Page,
  tokens: string[],
  within?: string,
): Promise<Record<string, Rgba>> {
  return page.evaluate(({ names, scope }) => {
    const host = scope ? document.querySelector(scope) : document.body;
    if (!host) throw new Error(`resolveTokens: no element matches ${scope}`);

    const probe = document.createElement("span");
    probe.style.display = "none";
    host.appendChild(probe);

    const canvas = document.createElement("canvas");
    canvas.width = 1;
    canvas.height = 1;
    const context = canvas.getContext("2d", { willReadFrequently: true })!;

    const out: Record<string, [number, number, number, number]> = {};

    for (const name of names) {
      probe.style.color = "";
      probe.style.color = `var(${name})`;
      const resolved = getComputedStyle(probe).color;

      context.clearRect(0, 0, 1, 1);
      /* An unparseable fillStyle is ignored silently, so it is set to a known
         sentinel first — if the real value fails, the sentinel shows up as an
         obviously wrong magenta rather than as a plausible colour. */
      context.fillStyle = "#ff00ff";
      context.fillStyle = resolved;
      context.fillRect(0, 0, 1, 1);

      const [r, g, b, a] = context.getImageData(0, 0, 1, 1).data;
      out[name] = [r!, g!, b!, a! / 255];
    }

    probe.remove();
    return out;
  }, { names: tokens, scope: within });
}

/** Flattens a possibly-translucent foreground over an opaque background. */
function flatten(fg: Rgba, bg: Rgba): [number, number, number] {
  const alpha = fg[3];
  return [
    fg[0] * alpha + bg[0] * (1 - alpha),
    fg[1] * alpha + bg[1] * (1 - alpha),
    fg[2] * alpha + bg[2] * (1 - alpha),
  ];
}

function luminance([r, g, b]: readonly [number, number, number]): number {
  const lin = (channel: number) => {
    const value = channel / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

export function ratio(fg: Rgba, bg: Rgba): number {
  const front = luminance(flatten(fg, bg));
  const back = luminance([bg[0], bg[1], bg[2]]);
  const [hi, lo] = front > back ? [front, back] : [back, front];
  return (hi + 0.05) / (lo + 0.05);
}

/* Chromium reports computed colours as `rgb(r, g, b)`; `format` writes the
   modern space-separated form. Both specs compare the two, so they meet here. */
export const normalise = (colour: string): string =>
  colour.replace(/^rgba?\(([^)]+)\)$/, (_, channels: string) => {
    const [r, g, b, a = 1] = channels.split(/[,\s/]+/).filter(Boolean).map(Number) as number[];
    return a === 1 ? `rgb(${r} ${g} ${b})` : `rgba(${r} ${g} ${b} / ${a.toFixed(2)})`;
  });

export const format = (colour: Rgba): string =>
  colour[3] === 1
    ? `rgb(${colour[0]} ${colour[1]} ${colour[2]})`
    : `rgba(${colour[0]} ${colour[1]} ${colour[2]} / ${colour[3].toFixed(2)})`;
