import { expect, test } from "@playwright/test";

/*
 * The Content Security Policy, and the one trap it sets.
 *
 * Astro generates `style-src 'self' 'sha256-...'` with no 'unsafe-inline'.
 * That blocks inline STYLE ATTRIBUTES as well as <style> blocks — so a
 * `style={...}` written in a component is dropped before it reaches the page,
 * with no error in the build and no error in the console that anyone reads.
 *
 * It cost two rounds of "why is this drawing flat" to find, because the
 * markup, the build and `astro check` are all perfectly happy. Nothing here is
 * theoretical: two artwork components were silently broken by it, and the
 * design prototype's palette swatches carry ten such attributes.
 *
 * Anything that must vary per element travels as a data attribute or a class
 * and is resolved in a stylesheet. Setting a custom property through the CSSOM
 * (`element.style.setProperty`) is unaffected — only parsed markup is.
 */

const ROUTES = ["/"];

for (const route of ROUTES) {
  test(`no inline style attributes · ${route}`, async ({ request }) => {
    const html = await (await request.get(route)).text();

    const inline = [...html.matchAll(/\sstyle="[^"]*"/g)].map((match) => match[0].trim());
    expect(
      inline,
      "inline style attributes are silently dropped by the CSP — " +
        "move these into a stylesheet, keyed by a class or data attribute",
    ).toEqual([]);
  });

  test(`policy is present and has no unsafe-inline · ${route}`, async ({ page }) => {
    await page.goto(route);

    const policy = await page.evaluate(
      () =>
        document
          .querySelector('meta[http-equiv="content-security-policy" i]')
          ?.getAttribute("content") ?? "",
    );

    expect(policy).toContain("style-src");
    expect(policy).toContain("script-src");
    expect(policy).not.toContain("unsafe-inline");
    /* Same-origin scripts are what 'self' is here for: the appearance script
       that restores palette and mode before first paint cannot be inlined,
       because Astro does not hash `is:inline` blocks. */
    expect(policy).toMatch(/script-src[^;]*'self'/);
  });

  test(`no console errors · ${route}`, async ({ page }) => {
    const errors: string[] = [];
    page.on("console", (message) => {
      if (message.type() === "error") errors.push(message.text());
    });
    page.on("pageerror", (error) => errors.push(error.message));

    await page.goto(route);
    await page.evaluate(() => document.fonts.ready);

    expect(errors, errors.join(" | ")).toEqual([]);
  });
}
