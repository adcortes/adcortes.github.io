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
 * Unused until the palette exists: the spec that drives it is written with the
 * design implementation, against the real token pairs. Kept here because this
 * is the part that was expensive to get right, and it is palette-agnostic.
 */

export type Requirement = "text" | "large-text" | "non-text";
export type Rgba = readonly [r: number, g: number, b: number, a: number];

export const FLOOR: Record<Requirement, number> = {
  text: 4.5,
  "large-text": 3,
  "non-text": 3,
};

/** Resolves CSS colour expressions to sRGB pixels, in page context. */
export async function resolveTokens(
  page: Page,
  tokens: string[],
): Promise<Record<string, Rgba>> {
  return page.evaluate((names) => {
    const probe = document.createElement("span");
    probe.style.display = "none";
    document.body.appendChild(probe);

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
  }, tokens);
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

export const format = (colour: Rgba): string =>
  colour[3] === 1
    ? `rgb(${colour[0]} ${colour[1]} ${colour[2]})`
    : `rgba(${colour[0]} ${colour[1]} ${colour[2]} / ${colour[3].toFixed(2)})`;
