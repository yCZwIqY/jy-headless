/*
 * The lead paragraph of a component's autodocs page: a few sentences of prose,
 * then the exact text of the stylesheets whose classes that page's JSX writes.
 *
 * Every caller reads its CSS with Vite's `?raw`, so the block on the page is
 * the file that is actually applied to the stories above it. Hand-copying the
 * rules into a string literal would be wrong the first time anyone edited the
 * stylesheet, and from then on the docs would lie.
 *
 * `@storybook/addon-docs` renders `parameters.docs.description.component` as
 * markdown, which is why a fenced block is all this has to produce.
 */

/** One stylesheet: its path under `src/stories`, and its text. */
export type SkinCss = [path: string, source: string];

export const skinDocs = (lead: string, files: SkinCss[]): string =>
  [
    lead.trim(),
    ...files.map(
      ([path, source]) => `#### \`src/stories/${path}\`\n\n\`\`\`css\n${source.trim()}\n\`\`\``,
    ),
  ].join('\n\n');
