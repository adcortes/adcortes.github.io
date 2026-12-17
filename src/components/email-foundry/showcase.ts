/*
 * The rail's radios and the phone's selects are two views of one state, so
 * crossing the breakpoint cannot reveal a different selection. A switch
 * rewrites attributes and the frame's source and moves neither focus nor the
 * page.
 *
 * Astro bundles this as a module, which the policy admits under 'self'. It
 * must never become an `is:inline` script.
 */

type Mode = "light" | "dark";

const isMode = (value: string): value is Mode => value === "light" || value === "dark";

const start = (root: HTMLElement) => {
  const stage = root.querySelector<HTMLElement>("[data-ef-stage]");
  const view = root.querySelector<HTMLElement>("[data-ef-view]");
  if (!stage || !view) return;

  const sources = new Map<string, Record<Mode, string>>();
  const names = new Map<string, string>();
  const versionsOf = new Map<string, string[]>();

  for (const row of root.querySelectorAll<HTMLElement>("[data-ef-renders] li")) {
    const { example = "", version = "", name = "", light = "", dark = "" } = row.dataset;
    if (!example || !version) continue;
    sources.set(`${example}/${version}`, { light, dark });
    names.set(`${example}/${version}`, name);
    versionsOf.set(example, [...(versionsOf.get(example) ?? []), version]);
  }

  const exampleRadios = [...root.querySelectorAll<HTMLInputElement>("[data-ef-example]")];
  const exampleSelect = root.querySelector<HTMLSelectElement>("[data-ef-example-select]");
  const versionRadios = [...root.querySelectorAll<HTMLInputElement>("[data-ef-version]")];
  const versionSelects = [...root.querySelectorAll<HTMLSelectElement>("[data-ef-version-select]")];
  const widthRadios = [...root.querySelectorAll<HTMLInputElement>("[data-ef-width]")];
  const modeRadios = [...root.querySelectorAll<HTMLInputElement>("[data-ef-mode]")];
  const status = root.querySelector<HTMLElement>("[data-ef-status]");

  const first = exampleRadios.find((radio) => radio.checked)?.value ?? [...versionsOf.keys()][0];
  if (!first) return;

  let example: string = first;

  /* Each example keeps the version last chosen in it, so returning to one does
     not reset the comparison. */
  const chosen = new Map<string, string>();
  let version = versionsOf.get(example)![0]!;
  let mode: Mode = isMode(root.dataset.efDefaultMode ?? "") ? (root.dataset.efDefaultMode as Mode) : "light";

  const frame = view.querySelector<HTMLIFrameElement>("[data-ef-frame]");
  const unavailable = view.querySelector<HTMLElement>("[data-ef-unavailable]");
  const titleTemplate = frame?.title.replace(names.get(`${example}/${version}`) ?? "", "{version}") ?? "";

  /*
   * Measured on the email's own body, not on its documentElement: that is
   * floored at the frame's height, so a narrower width could grow the preview
   * but never shrink it again.
   */
  const sizeFrame = () => {
    const body = frame?.contentDocument?.body;
    if (!frame || !body || body.scrollHeight <= 0) return;
    /* Through the CSSOM: a style ATTRIBUTE would be dropped by the policy. */
    frame.style.height = `${body.scrollHeight}px`;
    view.style.minHeight = "";
  };

  /* The email is responsive, so its height follows the frame's width. The
     observer is re-attached per document, because each load replaces it. */
  const watchFrame = () => {
    const body = frame?.contentDocument?.body;
    if (!body) return;
    if ("ResizeObserver" in window) new ResizeObserver(sizeFrame).observe(body);
    sizeFrame();
  };

  const toggle = (nodes: Iterable<HTMLElement>, attribute: string) => {
    for (const node of nodes) node.hidden = node.dataset[attribute] !== example;
  };

  const apply = () => {
    stage.dataset.efWidth = widthRadios.find((radio) => radio.checked)?.value ?? "desktop";
    stage.dataset.emailMode = mode;

    toggle(root.querySelectorAll<HTMLElement>("[data-ef-about]"), "efAbout");
    toggle(root.querySelectorAll<HTMLElement>("[data-ef-version-group]"), "efVersionGroup");
    toggle(root.querySelectorAll<HTMLElement>("[data-ef-version-picker]"), "efVersionPicker");

    const key = `${example}/${version}`;
    const name = names.get(key) ?? "";

    for (const radio of exampleRadios) radio.checked = radio.value === example;
    if (exampleSelect) exampleSelect.value = example;
    for (const radio of versionRadios) {
      if (radio.dataset.efFor === example) radio.checked = radio.value === version;
    }
    for (const select of versionSelects) {
      if (select.dataset.efFor === example) select.value = version;
    }
    for (const radio of modeRadios) radio.checked = radio.value === mode;

    /* Derived here rather than trusted from the markup, so a combination with
       no committed file is cleared whichever way it was reached. */
    const source = sources.get(key)?.[mode] ?? "";
    if (unavailable) unavailable.hidden = Boolean(source);

    if (!frame) return;
    frame.hidden = !source;

    if (!source) {
      frame.removeAttribute("src");
      frame.style.height = "";
      view.style.minHeight = "";
      return;
    }

    frame.title = titleTemplate.replace("{version}", name);
    if (frame.getAttribute("src") !== source) {
      /* Held until the new document reports its own, so nothing below the
         preview jumps. */
      view.style.minHeight = `${view.getBoundingClientRect().height}px`;
      frame.setAttribute("src", source);
    }
  };

  root.addEventListener("change", (event) => {
    const target = event.target;
    if (!(target instanceof HTMLInputElement) && !(target instanceof HTMLSelectElement)) return;
    const { efExample, efExampleSelect, efVersion, efVersionSelect, efMode, efWidth } = target.dataset;

    if (efExample !== undefined || efExampleSelect !== undefined) {
      chosen.set(example, version);
      example = target.value;
      version = chosen.get(example) ?? versionsOf.get(example)![0]!;
      apply();
      announce();
      return;
    }

    if (efVersion !== undefined || efVersionSelect !== undefined) version = target.value;
    else if (efMode !== undefined && isMode(target.value)) mode = target.value;
    else if (efWidth === undefined) return;

    apply();
  });

  /* The only announcement: switching example also changes the version, which
     no native control reports. */
  const announce = () => {
    if (!status) return;
    const exampleName = exampleSelect?.selectedOptions[0]?.textContent?.trim() ?? "";
    status.textContent = (status.dataset.efTemplate ?? "")
      .replace("{example}", exampleName)
      .replace("{version}", names.get(`${example}/${version}`) ?? "");
  };

  if (frame) {
    frame.addEventListener("load", watchFrame);
    watchFrame();
  }

  apply();
  root.dataset.efReady = "";
};

const root = document.querySelector<HTMLElement>("[data-ef]");
if (root) start(root);
