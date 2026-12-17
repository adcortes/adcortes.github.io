# Icons

Sixteen inline SVGs, all rendered through `src/components/Icon.astro`, which
sets `aria-hidden="true" focusable="false"` on every one of them. They are
inlined rather than linked so they inherit `currentColor` and recolour with the
palette.

## Drawn for this site

`arrow-left`, `arrow-up`, `arrow-up-right`, `check`, `close`, `desktop`,
`download`, `email`, `menu`, `mobile`, `palette`, `text-larger`,
`text-smaller`, `theme`.

Original work, no third-party rights, same licence as the rest of this
repository.

## Third-party brand marks

Two icons are company brand marks. **A trademark is not licensed by the licence
that covers the file it is drawn in**, so both entries below have two parts: the
terms the artwork arrived under, and the trademark that survives them.

### `github.svg`

Taken from [primer/octicons](https://github.com/primer/octicons)
(`mark-github-24`), GitHub's own icon library, which is published under the
**MIT License** — so the artwork itself is freely reusable with attribution.
The GitHub logo remains a trademark of GitHub, Inc. regardless of that licence.

### `linkedin.svg`

The LinkedIn "in" bug, redrawn single-colour on the same 24x24 grid. A
trademark of LinkedIn Corporation. No permissive licence applies to this
artwork; it is used under LinkedIn's brand guidelines for linking to a profile.

### How both are used, and why that is permitted

Each holder's brand guidelines allow the mark to be used, without a separate
agreement, to link to one's own profile on that service. That is the only use
here. The constraints that permission carries, and which this usage meets:

- Neither mark is altered in shape or proportion. Only `fill` resolves to
  `currentColor`, a single-colour reproduction both guidelines allow.
- Neither appears in this site's logo, wordmark or favicon, or in any position
  implying endorsement, affiliation or partnership.
- Each is paired with a visually hidden label ("GitHub", "LinkedIn") that is
  the link's accessible name, so the service is named rather than implied.

If either mark is ever used for anything beyond linking to an owned profile,
re-check the current brand guidelines first — these permissions are narrow and
the holders revise them.
