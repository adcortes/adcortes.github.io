/**
 * Restores appearance preferences before the first content paint.
 * Injected verbatim by Astro: no imports, exports or transpilation.
 */
(() => {
  "use strict";

  const root = document.documentElement;

  /* Reading `window.localStorage` itself throws where site data is blocked,
     not only `getItem`. */
  const stored = (key) => {
    try {
      return window.localStorage.getItem(key);
    } catch {
      return null;
    }
  };

  const choose = (key, allowed, fallback) => {
    const value = stored(key);
    return allowed.includes(value) ? value : fallback;
  };

  root.dataset.palette = choose("adc:palette", ["earth", "warm"], "earth");
  root.dataset.mode = choose("adc:mode", ["light", "dark"], "light");

  /* Through the CSSOM: in a `style` attribute the CSP would drop it. */
  root.style.setProperty("--ts", choose("adc:ts", ["0.875", "1", "1.125", "1.25", "1.375"], "1"));
})();
