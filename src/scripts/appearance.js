/**
 * Appearance: restores the stored preferences before the first content paint,
 * then drives the controls that change them.
 *
 * Injected verbatim by Astro: no imports, exports or transpilation.
 *
 * ONE FILE, resolving handoff-status D14. The storage keys, the three
 * allowlists and the text-size steps are the contract between restoring a
 * preference and setting one; a second file would be a second copy of all
 * four, kept in step by a test rather than by being the same text.
 *
 * Restoring still never writes (D12): the only calls to `store` are inside the
 * listeners below, so nothing is persisted until a visitor chooses it.
 *
 * No label is written here. The two parameterised names travel from
 * src/content/ as `data-label-template` attributes, the same way menu.js
 * receives its two button labels.
 */
(() => {
  "use strict";

  const root = document.documentElement;

  const KEYS = { palette: "adc:palette", mode: "adc:mode", ts: "adc:ts" };
  const PALETTES = ["earth", "warm"];
  const MODES = ["light", "dark"];
  /* Exact strings, never parsed: "1.0" and " 1.125 " are not stored values. */
  const STEPS = ["0.875", "1", "1.125", "1.25", "1.375"];
  const DEFAULT_STEP = 1;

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

  const choose = (key, allowed, fallback) => {
    const value = stored(key);
    return allowed.includes(value) ? value : fallback;
  };

  /* ---- Restore · runs during head parsing, before first paint ---------- */

  let step = STEPS.indexOf(choose(KEYS.ts, STEPS, STEPS[DEFAULT_STEP]));

  root.dataset.palette = choose(KEYS.palette, PALETTES, PALETTES[0]);
  root.dataset.mode = choose(KEYS.mode, MODES, MODES[0]);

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
      option.checked = option.value === current;
      if (option.checked) name = option.dataset.paletteName || "";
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

    const sizer = event.target.closest("[data-ts]");
    if (!sizer) return;

    const action = sizer.dataset.ts;
    if (action === "decrease") step = Math.max(0, step - 1);
    else if (action === "increase") step = Math.min(STEPS.length - 1, step + 1);
    else step = DEFAULT_STEP;

    applyTextSize();
    store(KEYS.ts, STEPS[step]);
    reflectTextSize(true);

    /* A− at 88% and A+ at 138% have just become disabled, and a disabled
       button cannot hold focus — without this, a keyboard visitor who reaches
       the end of the scale is dropped back to the top of the document. The
       middle segment is never disabled. */
    if (sizer.disabled) one('[data-ts="reset"]')?.focus();
  });

  document.addEventListener("change", (event) => {
    if (!(event.target instanceof Element)) return;

    const option = event.target.closest("[data-palette-option]");
    if (!option || !PALETTES.includes(option.value)) return;

    root.dataset.palette = option.value;
    store(KEYS.palette, option.value);
    reflectPalette();
  });

  /* ---- The palette popover -------------------------------------------- */

  /*
   * Opening, closing, Escape, light-dismiss and returning focus to the button
   * are the native popover's job, and `popovertarget` keeps the button's
   * aria-expanded in step. Two behaviours handoff §4.6 asks for are not
   * native, and are the only reason there is any script here:
   */

  /* The selected option takes focus when the popover opens. `toggle` does not
     bubble, so it is caught in the capture phase. */
  document.addEventListener(
    "toggle",
    (event) => {
      if (!(event.target instanceof Element)) return;
      if (!event.target.matches("[data-palette-popover]") || event.newState !== "open") return;
      event.target.querySelector("[data-palette-option]:checked")?.focus();
    },
    true,
  );

  /* It is non-modal, so tabbing out of it closes it. Focus has already moved
     by then and the popover no longer holds it, so hiding does not pull focus
     back to the button. A null relatedTarget means focus left the document
     entirely — the popover is left alone, as the design's prototype has it. */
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
   * rather than inert (handoff §2.1). Same mechanism as menu.js (D16).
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
