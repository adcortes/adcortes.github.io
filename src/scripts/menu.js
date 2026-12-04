/*
 * Collapses the primary navigation behind the menu button below 1024px.
 * Injected verbatim by astro.config.mjs.
 *
 * The stylesheet collapses the navigation only under [data-menu-ready], which
 * is set at the end of this block — after the listeners that open it again are
 * attached. Anything that goes wrong before then leaves the navigation inline,
 * which is the layout the design specifies when there is no scripting at all.
 *
 * Listeners are delegated to `document` because this runs before the header is
 * parsed, and so that there is no later initialization step to fail.
 */
(() => {
  "use strict";

  const root = document.documentElement;
  const toggle = () => document.querySelector("[data-menu-toggle]");

  const setOpen = (open) => {
    const button = toggle();
    if (!button) return;

    button.setAttribute("aria-expanded", open ? "true" : "false");
    button.setAttribute("aria-label", open ? button.dataset.labelClose : button.dataset.labelOpen);

    if (open) root.dataset.menuOpen = "";
    else delete root.dataset.menuOpen;
  };

  document.addEventListener("click", (event) => {
    if (!(event.target instanceof Element)) return;

    const button = event.target.closest("[data-menu-toggle]");
    if (button) {
      setOpen(button.getAttribute("aria-expanded") !== "true");
    } else if (event.target.closest("#primary-nav a")) {
      setOpen(false);
    }
  });

  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape" || root.dataset.menuOpen === undefined) return;
    /* One Escape dismisses one thing. The palette popover closes itself, so
       the menu stays open behind it. */
    if (document.querySelector("[popover]:popover-open")) return;
    setOpen(false);
    toggle()?.focus();
  });

  /* The inline navigation returns at 1024px, so the panel state is reset with
     it rather than left open behind a button that is no longer shown. */
  window.matchMedia("(min-width: 1024px)").addEventListener("change", (event) => {
    if (event.matches) setOpen(false);
  });

  root.dataset.menuReady = "";
})();
