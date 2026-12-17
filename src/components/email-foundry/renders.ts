import { existsSync } from "node:fs";

import type { EmailExample } from "../../content/types";

/**
 * Which standalone renders are actually committed, keyed `exampleId/versionId`.
 *
 * Checked against public/ at build time rather than assumed from the content
 * file: a missing file would otherwise be an iframe pointing at the 404 page.
 */
export const resolveRenders = (examples: EmailExample[]) => {
  const published = (path: string) =>
    existsSync(new URL(`../../../public${path}`, import.meta.url)) ? path : "";

  return new Map(
    examples.flatMap((example) =>
      example.versions.map(
        (version) =>
          [
            `${example.id}/${version.id}`,
            { light: published(version.sources.light), dark: published(version.sources.dark) },
          ] as const,
      ),
    ),
  );
};
