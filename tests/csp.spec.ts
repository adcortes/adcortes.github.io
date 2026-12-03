import { createHash } from "node:crypto";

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

declare global {
  interface Window {
    __cspViolations?: string[];
  }
}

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
    expect(policy).not.toContain("unsafe-eval");
    expect(policy).toMatch(/script-src[^;]*'self'/);
  });

  /* Presence only: Astro also hashes its five client directives, and how many
     it emits for its own reasons is not this test's business. */
  test(`the policy precedes and covers the appearance script · ${route}`, async ({ request }) => {
    const html = await (await request.get(route)).text();

    const meta = /<meta http-equiv="content-security-policy" content="([^"]*)"/i.exec(html);
    const script = /<script([^>]*)>([\s\S]*?adc:palette[\s\S]*?)<\/script>/.exec(html);
    expect(meta, "no generated policy in the page").not.toBeNull();
    expect(script, "no appearance script in the page").not.toBeNull();

    expect(meta!.index, "the policy must be parsed before the script it covers").toBeLessThan(
      script!.index,
    );
    expect(script!.index, "both belong in the head").toBeLessThan(html.indexOf("</head>"));

    const digest = createHash("sha256").update(script![2]!).digest("base64");
    const scriptSrc = meta![1]!.split(";").find((directive) => directive.includes("script-src"));

    expect(
      scriptSrc,
      "the emitted script's digest is missing from script-src, so the browser will block it " +
        "and the page will silently fall back to Earth Light",
    ).toContain(`'sha256-${digest}'`);
  });

  test(`no policy violation on load · ${route}`, async ({ page, context }) => {
    await context.addInitScript(() => {
      window.__cspViolations = [];
      document.addEventListener("securitypolicyviolation", (event) => {
        window.__cspViolations?.push(`${event.violatedDirective} blocked ${event.blockedURI}`);
      });
    });

    await page.goto(route);
    await page.evaluate(() => document.fonts.ready);

    const violations = await page.evaluate(() => window.__cspViolations ?? []);
    expect(violations, violations.join(" | ")).toEqual([]);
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
