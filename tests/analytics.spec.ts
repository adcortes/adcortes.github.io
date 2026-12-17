import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { expect, test } from "@playwright/test";

import { analytics, published } from "../src/content/site";

/*
 * The Cloudflare Web Analytics beacon: the only third-party request the site
 * makes, and the only script the CSP admits by origin rather than by hash.
 *
 * These tests do their own build. BaseLayout renders the beacon only when
 * GITHUB_ACTIONS is set, so the suite's shared dist/ deliberately has none —
 * otherwise every page load in this suite would report a page view against the
 * live account. That gate is itself the first thing checked below.
 *
 * What the rest guards is the interaction between the tag and the policy. The
 * beacon has no inline content, so nothing about it is hashed: it is admitted
 * solely because static.cloudflareinsights.com is in script-src, and because
 * the policy is already parsed by the time the tag is reached. Move the tag
 * into the head and it would sit above Astro's CSP meta, where it would load
 * for the opposite reason — no policy yet — and the protection would be gone
 * with nothing failing to say so.
 */

const BEACON = "https://static.cloudflareinsights.com/beacon.min.js";
const PAGES = [
  "index.html",
  "accessibility/index.html",
  "privacy/index.html",
  "email-foundry/index.html",
  "404.html",
];

/*
 * The reason the rest of this suite can run offline and leaves the live
 * account alone. A regression here would be invisible: the site would keep
 * working and the test run would quietly start reporting itself as traffic.
 */
for (const route of ["/", "/accessibility", "/privacy", "/email-foundry", "/404"]) {
  test(`no beacon in a local build · ${route}`, async ({ request }) => {
    const html = await (await request.get(route)).text();

    /* The beacon's SCRIPT, not the host: both CSP directives name
       cloudflareinsights.com on every page whether the beacon ships or not. */
    expect(
      [...html.matchAll(/<script[^>]*cloudflareinsights[^>]*>/g)],
      "a local build must not report page views: the gate is GITHUB_ACTIONS",
    ).toEqual([]);
    expect(html).not.toContain(BEACON);
  });
}

test("the token is the dashboard's, and publication gates it", () => {
  expect(published, "the beacon renders only for a published build").toBe(true);
  expect(analytics.beaconToken, "the dashboard token, 32 hex characters").toMatch(/^[0-9a-f]{32}$/);
});

/*
 * The deploying build, which is the only one that carries the beacon.
 *
 * Serial, so this file holds one worker and runs one build: Astro's .astro/
 * cache is shared whatever --outDir says, and two concurrent builds leave
 * each other's intermediate chunks missing.
 */
test.describe("the deploying build", () => {
  test.describe.configure({ mode: "serial" });

  let deployed: Map<string, string>;
  let outDir: string;

  test.beforeAll(async () => {
    test.setTimeout(180_000);

    outDir = mkdtempSync(join(tmpdir(), "adc-analytics-"));
    execFileSync("pnpm", ["exec", "astro", "build", "--outDir", outDir], {
      cwd: process.cwd(),
      env: { ...process.env, GITHUB_ACTIONS: "true" },
      stdio: "pipe",
    });

    deployed = new Map(PAGES.map((page) => [page, readFileSync(join(outDir, page), "utf8")]));
  });

  test.afterAll(() => {
    if (outDir) rmSync(outDir, { recursive: true, force: true });
  });

  for (const page of PAGES) {
    test(`the beacon is present exactly once · ${page}`, () => {
      const html = deployed.get(page)!;

      const tags = [...html.matchAll(/<script[^>]*cloudflareinsights[^>]*>/g)];
      expect(tags, "one beacon per page: two would double every page view").toHaveLength(1);

      const tag = tags[0]![0];
      expect(tag).toContain(`src="${BEACON}"`);
      expect(tag, "the token travels in data-cf-beacon as JSON").toContain(analytics.beaconToken);

      /* Cloudflare's snippet carries no `defer` because `type="module"` is
         deferred by definition. The attribute is what keeps a slow beacon from
         blocking the parser, so it is asserted rather than assumed. */
      expect(tag).toContain('type="module"');
    });

    test(`the beacon is admitted by origin, after the policy · ${page}`, () => {
      const html = deployed.get(page)!;

      const meta = /<meta http-equiv="content-security-policy" content="([^"]*)"/i.exec(html);
      expect(meta, "no generated policy in the page").not.toBeNull();

      const beaconAt = html.indexOf("cloudflareinsights.com/beacon");
      expect(
        beaconAt,
        "the beacon must be parsed after the policy, or it is unpoliced rather than permitted",
      ).toBeGreaterThan(meta!.index);
      expect(beaconAt, "it belongs in the body, below Astro's head block").toBeGreaterThan(
        html.indexOf("<body"),
      );

      const directives = meta![1]!.split(";").map((directive) => directive.trim());
      const scriptSrc = directives.find((directive) => directive.startsWith("script-src"))!;
      const connectSrc = directives.find((directive) => directive.startsWith("connect-src"))!;

      expect(scriptSrc).toContain("https://static.cloudflareinsights.com");
      expect(connectSrc, "the beacon reports here; without it the page view is lost").toContain(
        "https://cloudflareinsights.com",
      );

      /* The site's own scripts keep their hashes: `resources` replaces Astro's
         default sources for the directive, so losing 'self' would block every
         one of them and nothing else here would notice. Nine because Vite
         inlines the email showcase's module, and the hash set is the build's
         rather than the page's — so every page carries it. */
      expect(scriptSrc).toContain("'self'");
      expect(
        [...scriptSrc.matchAll(/'sha256-/g)],
        "the injected head scripts' digests must survive the added origin",
      ).toHaveLength(9);
      expect(meta![1]!).not.toContain("unsafe-inline");
    });
  }
});
