import type { APIRoute } from "astro";

/*
 * Generated rather than a file in public/, so the domain stays in one place.
 *
 * Nothing is disallowed, deliberately: indexability is decided per page by
 * `published`, and a crawler has to be allowed to fetch a page to read it.
 */
export const GET: APIRoute = ({ site }) => {
  const body = [
    "User-agent: *",
    "Allow: /",
    "",
    `Sitemap: ${new URL("sitemap-index.xml", site).href}`,
    "",
  ].join("\n");

  return new Response(body, { headers: { "content-type": "text/plain; charset=utf-8" } });
};
