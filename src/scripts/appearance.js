/**
 * Appearance: restores the stored preferences before the first content paint,
 * then drives the controls that change them.
 *
 * Injected verbatim by Astro: no imports, exports or transpilation.
 *
 * ONE FILE. The storage keys and the three
 * allowlists are the contract between restoring a preference and setting one;
 * a second file would be a second copy of all four, kept in step by a test
 * rather than by being the same text.
 *
 * NO DEFAULT IS WRITTEN HERE. The lists below say which values are *allowed*,
 * never which one is chosen: the chosen ones are configured in
 * src/content/site.ts and arrive as attributes on `<html>`, already parsed by
 * the time this runs. Ordering in these arrays carries no meaning.
 *
 * Restoring never writes: the only calls to `store` are inside the listeners
 * below, so nothing is persisted until a visitor chooses it.
 *
 * No label is written here. The two parameterised names travel from
 * src/content/ as `data-label-template` attributes, the same way menu.js
 * receives its two button labels.
 */
(() => {
  "use strict";

  const root = document.documentElement;

  const KEYS = { palette: "adc:palette", mode: "adc:mode", ts: "adc:ts" };

  /* Allowlists, in no significant order. Exact strings, never parsed: "1.0"
     and " 1.125 " are not stored values. */
  const PALETTES = ["earth", "warm"];
  const MODES = ["light", "dark"];
  const STEPS = ["0.875", "1", "1.125", "1.25", "1.375"];

  /* Reading `window.localStorage` itself throws where site data is blocked,
     not only `getItem`. */
  const stored = (key) => {
    try {
      return window.localStorage.getItem(key);
    } catch {
      return null;
    }
  };

  const store = (key, value) => {
    try {
      window.localStorage.setItem(key, value);
    } catch {
      /* A preference is a convenience; losing it must not break the control. */
    }
  };

  /* What the visitor chose, else what the document was configured with. Both
     are validated, so a value this build cannot render never reaches the page
     — from storage a visitor edited, or from a typo in site.ts. */
  const choose = (key, allowed, configured) => {
    const value = stored(key);
    if (allowed.includes(value)) return value;
    return allowed.includes(configured) ? configured : null;
  };

  /* ---- Restore · runs during head parsing, before first paint ---------- */

  const palette = choose(KEYS.palette, PALETTES, root.dataset.palette);
  const mode = choose(KEYS.mode, MODES, root.dataset.mode);

  /* A null means site.ts configured something this build has no tokens for.
     The attribute is then left exactly as rendered, so the misconfiguration
     shows rather than being quietly papered over. */
  if (palette) root.dataset.palette = palette;
  if (mode) root.dataset.mode = mode;

  /*
   * Where the page starts, and where A↺ returns to. The stored step wins for
   * this visit; the configured one is the page's own.
   *
   * The `indexOf("1")` is the same misconfiguration case as above and the only
   * step this file names: not a default but the unscaled value, which is what
   * foundations.css renders anyway and what the control has to be able to
   * count from. tests/appearance.spec.ts keeps the configured size inside
   * STEPS, so it stays unreachable.
   */
  const configured = STEPS.indexOf(root.dataset.tsDefault);
  const defaultStep = configured < 0 ? STEPS.indexOf("1") : configured;
  const restored = STEPS.indexOf(stored(KEYS.ts));

  let step = restored < 0 ? defaultStep : restored;

  /* Through the CSSOM: in a `style` attribute the CSP would drop it. */
  const applyTextSize = () => root.style.setProperty("--ts", STEPS[step]);
  applyTextSize();

  /* ---- Controls -------------------------------------------------------- */

  const all = (selector) => document.querySelectorAll(selector);
  const one = (selector) => document.querySelector(selector);

  const percent = (value) => `${Math.round(parseFloat(value) * 100)}%`;
  const fill = (element, value) => (element.dataset.labelTemplate || "").replace("{value}", value);

  const reflectMode = () => {
    one("[data-mode-toggle]")?.setAttribute(
      "aria-pressed",
      root.dataset.mode === "dark" ? "true" : "false",
    );
  };

  const reflectPalette = () => {
    const current = root.dataset.palette;
    let name = "";

    for (const option of all("[data-palette-option]")) {
      const selected = option.value === current;
      option.setAttribute("aria-pressed", selected ? "true" : "false");
      if (selected) name = option.dataset.paletteName || "";
    }

    const toggle = one("[data-palette-toggle]");
    if (toggle && name) toggle.setAttribute("aria-label", fill(toggle, name));
  };

  const reflectTextSize = (announce) => {
    const value = percent(STEPS[step]);

    for (const label of all("[data-ts-value]")) label.textContent = value;
    for (const button of all('[data-ts="decrease"]')) button.disabled = step === 0;
    for (const button of all('[data-ts="increase"]')) button.disabled = step === STEPS.length - 1;
    for (const button of all('[data-ts="reset"]')) {
      button.setAttribute("aria-label", fill(button, value));
    }

    const status = one("[data-ts-status]");
    if (announce && status) status.textContent = fill(status, value);
  };

  /*
   * Delegated to `document`, as in menu.js: this runs before the header is
   * parsed, so there is no element to bind to yet and no later initialization
   * step that can fail.
   */
  document.addEventListener("click", (event) => {
    if (!(event.target instanceof Element)) return;

    const mode = event.target.closest("[data-mode-toggle]");
    if (mode) {
      const next = root.dataset.mode === "dark" ? "light" : "dark";
      root.dataset.mode = next;
      store(KEYS.mode, next);
      reflectMode();
      return;
    }

    const option = event.target.closest("[data-palette-option]");
    if (option) {
      if (!PALETTES.includes(option.value)) return;
      root.dataset.palette = option.value;
      store(KEYS.palette, option.value);
      reflectPalette();

      /* Choosing is the end of the task, so the popover closes behind it. */
      option.closest("[data-palette-popover]")?.hidePopover();
      one("[data-palette-toggle]")?.focus();
      return;
    }

    const sizer = event.target.closest("[data-ts]");
    if (!sizer) return;

    const action = sizer.dataset.ts;
    if (action === "decrease") step = Math.max(0, step - 1);
    else if (action === "increase") step = Math.min(STEPS.length - 1, step + 1);
    else step = defaultStep;

    applyTextSize();
    store(KEYS.ts, STEPS[step]);
    reflectTextSize(true);

    /* A− at 88% and A+ at 138% have just become disabled, and a disabled
       button cannot hold focus — without this, a keyboard visitor who reaches
       the end of the scale is dropped back to the top of the document. The
       middle segment is never disabled. */
    if (sizer.disabled) one('[data-ts="reset"]')?.focus();
  });

  /* ---- The palette popover -------------------------------------------- */

  /*
   * Opening, closing, Escape, light-dismiss and returning focus to the button
   * are the native popover's job. Two behaviours are not native, and with the
   * selection above are the only reason there is any script here:
   */

  /*
   * `popovertarget` gives the invoker an implicit expanded state but no
   * attribute, so aria-expanded is written here alongside the aria-controls it
   * is paired with. `toggle` does not bubble: hence the capture phase.
   *
   * Nothing takes focus when the popover opens — the options follow the toggle
   * in source order and are simply the next tab stops.
   */
  document.addEventListener(
    "toggle",
    (event) => {
      if (!(event.target instanceof Element)) return;
      if (!event.target.matches("[data-palette-popover]")) return;
      one("[data-palette-toggle]")?.setAttribute(
        "aria-expanded",
        event.newState === "open" ? "true" : "false",
      );
    },
    true,
  );

  /* It is non-modal, so tabbing out of it closes it. Focus has already moved
     by then and the popover no longer holds it, so hiding does not pull focus
     back to the button. A null relatedTarget means focus left the document
     entirely — the popover is then left alone. */
  document.addEventListener("focusout", (event) => {
    const popover = one("[data-palette-popover]:popover-open");
    if (!popover || !(event.relatedTarget instanceof Node)) return;

    const cluster = popover.closest("[data-floating]");
    if (cluster?.contains(event.relatedTarget)) return;

    popover.hidePopover();
  });

  /* ---- Readiness ------------------------------------------------------- */

  /*
   * The stylesheet shows the controls only under [data-appearance-ready],
   * which is set after their state has been reflected onto them — so nothing
   * is ever shown mid-initialization, and without scripting they are absent
   * rather than inert. Same mechanism as menu.js.
   */
  const ready = () => {
    reflectMode();
    reflectPalette();
    reflectTextSize(false);
    root.dataset.appearanceReady = "";
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", ready, { once: true });
  } else {
    ready();
  }
})();
