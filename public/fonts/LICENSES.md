# Fonts

Three families, all under the SIL Open Font License 1.1. Each family's own
licence text, including its copyright notice, is alongside the binaries:
`OFL-Manrope.txt`, `OFL-Playfair-Display.txt`, `OFL-DM-Mono.txt`. The OFL
permits self-hosting, subsetting and bundling; modified versions must not use
the reserved font names.

| Family | Copyright | Source | Role |
|---|---|---|---|
| Manrope | Copyright 2018 The Manrope Project Authors | <https://github.com/googlefonts/manrope> | Interface and body |
| Playfair Display | Copyright 2017 The Playfair Display Project Authors, with Reserved Font Name "Playfair Display" | <https://github.com/clauseggers/Playfair-Display> | Display and editorial headings |
| DM Mono | Copyright 2020 The DM Mono Project Authors | <https://github.com/googlefonts/dm-mono> | Metadata and details |

## What is here

| File | Family | Axes / weight | Range |
|---|---|---|---|
| `manrope-latin.woff2` | Manrope | variable, `wght` 200–800 | latin |
| `manrope-latin-ext.woff2` | Manrope | variable, `wght` 200–800 | latin-ext |
| `playfair-display-latin.woff2` | Playfair Display | variable, `wght` 400–900, normal | latin |
| `playfair-display-latin-ext.woff2` | Playfair Display | variable, `wght` 400–900, normal | latin-ext |
| `playfair-display-italic-latin.woff2` | Playfair Display | variable, `wght` 400–900, italic | latin |
| `playfair-display-italic-latin-ext.woff2` | Playfair Display | variable, `wght` 400–900, italic | latin-ext |
| `dm-mono-400-latin.woff2` | DM Mono | 400 | latin |
| `dm-mono-400-latin-ext.woff2` | DM Mono | 400 | latin-ext |
| `dm-mono-500-latin.woff2` | DM Mono | 500 | latin |
| `dm-mono-500-latin-ext.woff2` | DM Mono | 500 | latin-ext |

208 KB in total. Manrope and Playfair Display ship as variable fonts, so one
file covers every weight the design uses (Manrope 400/500/600/700, Playfair
400) instead of four. DM Mono has no variable release, hence two static
weights.

## How they were produced

These are Google Fonts' own per-`unicode-range` subsets, fetched directly
rather than re-subset locally — they are already minimal, and re-cutting them
would only risk dropping a glyph. The URLs come from the CSS API, requested
with a browser user agent so it serves WOFF2:

```sh
curl -A "<a browser UA>" \
  "https://fonts.googleapis.com/css2?family=Manrope:wght@200..800\
&family=Playfair+Display:ital,wght@0,400..900;1,400..900\
&family=DM+Mono:wght@400;500&display=swap"
```

Take the `latin` and `latin-ext` `@font-face` blocks and download their `src`
URLs. The other ranges Google offers (cyrillic, greek, vietnamese) are not
used: the copy is English now and Spanish, Catalan and Portuguese later, all
covered by latin plus latin-ext.

## The two `unicode-range` values

Recorded here so `src/styles/fonts.css` never has to guess them. Both are
identical across all three families, and both were **verified against these
exact binaries**: every one of the ten files above was confirmed byte-identical
(SHA-256) to what the request above currently serves, so these are the ranges
that describe the files in this directory — not ranges copied from
documentation.

```
latin
U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304,
U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215,
U+FEFF, U+FFFD

latin-ext
U+0100-02BA, U+02BD-02C5, U+02C7-02CC, U+02CE-02D7, U+02DD-02FF, U+0304,
U+0308, U+0329, U+1D00-1DBF, U+1E00-1E9F, U+1EF2-1EFF, U+2020, U+20A0-20AB,
U+20AD-20C4, U+2113, U+2C60-2C7F, U+A720-A7FF
```

Google revises these occasionally — the `latin-ext` currency block has been
`U+20AD-20C0` in the past and is `U+20AD-20C4` as of this writing. **If a binary
is ever replaced, re-verify both the hashes and the ranges together.** A stale
range does not break rendering; it just fetches a file nobody needed, or drops
one glyph to a fallback, silently. `tests/fonts.spec.ts` asserts that a
Latin Extended codepoint actually pulls the `-latin-ext` file, which is what
catches a wrong range.

To re-cut from source instead, the families are variable TTFs and the tools are
`fonttools`:

```sh
pyftsubset Manrope[wght].ttf --flavor=woff2 --layout-features='*' \
  --unicodes="U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,\
U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,\
U+FEFF,U+FFFD" --output-file=manrope-latin.woff2
```

## Glyph coverage to be aware of

The copy uses `’ – — ·` and the arrows `↑ ↗`. The latin subset covers
U+2000–206F (which holds the quotes and dashes), U+00B7 (middle dot) and
U+2191 (↑), so "Back to top ↑" renders in the real font.

**U+2197 (↗) is not in any of these subsets.** That is deliberate, not an
oversight: the design draws that arrow as an inline SVG icon
(`src/assets/icons/arrow-up-right.svg`), so no font needs the glyph. If a
literal ↗ is ever typed into copy, it will be drawn by a system fallback and
will not match.

## Loading

`font-display: swap`. Preload only the two files used above the fold —
`playfair-display-latin.woff2` and `manrope-latin.woff2` — with
`crossorigin="anonymous"`. The `-latin-ext` files must not be preloaded: the
browser fetches them on demand when `unicode-range` says it needs them, and
preloading them downloads 60 KB nobody asked for.
