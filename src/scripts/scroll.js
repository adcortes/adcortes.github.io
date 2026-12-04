/**
 * Scroll behaviour: the sticky bar's measured height, the back-to-top
 * control's visibility, and the one-time scroll reveal.
 *
 * Injected verbatim by Astro: no imports, exports or transpilation.
 *
 * There is no scroll listener here. One IntersectionObserver reveals content,
 * a second watches the masthead leave the viewport, and a ResizeObserver keeps
 * --header-h true as the text-size control changes the bar's height.
 */
(() => {
  "use strict";

  const root = document.documentElement;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");

  /*
   * The reveal flag is set here, during head parsing, so revealable content is
   * never painted visible and then hidden; a flag set at the end of body
   * flashes instead. Everything that could leave content hidden for good is guarded:
   * the flag is only set when there is an IntersectionObserver to clear it
   * again, the stylesheet's hidden state additionally sits inside
   * prefers-reduced-motion: no-preference, and `fail()` below removes the flag
   * if anything at all throws before the elements are observed.
   */
  const enhanceReveal = "IntersectionObserver" in window && !reduced.matches;
  if (enhanceReveal) root.dataset.reveal = "";

  const fail = () => {
    delete root.dataset.reveal;
  };

  /* Only ever removed. Switching to reduce mid-session must reveal what is
     still hidden; switching away from it must not hide what is already read. */
  reduced.addEventListener("change", (event) => {
    if (event.matches) fail();
  });

  const reveal = () => {
    if (!enhanceReveal) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          entry.target.dataset.revealed = "";
          observer.unobserve(entry.target);
        }
      },
      { rootMargin: "0px 0px -10% 0px", threshold: 0.08 },
    );

    for (const element of document.querySelectorAll(".reveal")) observer.observe(element);
  };

  /*
   * The sticky bar's height, which html's scroll-padding-top and the menu
   * panel's cap both read. foundations.css carries a literal default, so both
   * are right without this and with no scripting at all; this only keeps them
   * right at the other four text-size steps.
   *
   * The open menu panel is inside the bar, so its height is skipped: what the
   * two consumers need is the height of the part that stays on screen.
   */
  const measureHeader = () => {
    const bar = document.querySelector("[data-header-bar]");
    if (!bar || !("ResizeObserver" in window)) return;

    const observer = new ResizeObserver(() => {
      if (root.dataset.menuOpen !== undefined) return;
      root.style.setProperty("--header-h", `${Math.round(bar.getBoundingClientRect().height)}px`);
    });

    observer.observe(bar);
  };

  /*
   * The back-to-top control appears once the masthead has left the viewport.
   * That is the scroll threshold: a position in the document rather than a
   * pixel count, so it holds at every text size and viewport.
   */
  const backToTop = () => {
    const control = document.querySelector("[data-back-to-top]");
    const masthead = document.querySelector("#top");
    if (!control || !masthead || !("IntersectionObserver" in window)) return;

    /* Hiding it removes it from the layout and from the tab order, which would
       drop focus to the document if it were hiding while focused — exactly
       what happens when it is activated with the keyboard. So it stays until
       it is blurred. */
    const hide = () => {
      if (document.activeElement === control) {
        control.addEventListener("blur", hide, { once: true });
        return;
      }
      delete root.dataset.scrolled;
    };

    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) hide();
        else root.dataset.scrolled = "";
      }
    });

    observer.observe(masthead);
    root.dataset.scrollReady = "";
  };

  const start = () => {
    try {
      reveal();
      measureHeader();
      backToTop();
    } catch {
      fail();
    }
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start, { once: true });
  } else {
    start();
  }
})();
