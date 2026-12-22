import type { Preview } from '@storybook/react';

/*
 * No stylesheet import here on purpose. Each story file imports
 * `./material/index.css` itself, so the skin is a dependency of the files that
 * use it rather than a global side effect of Storybook's config.
 */
const preview: Preview = {
  parameters: {
    options: {
      // Introduction first, then everything under Components in the order
      // storySort already produced. An entry missing from this list sorts after
      // the listed ones, so adding a component needs no edit here.
      storySort: {
        order: ['Introduction', 'Components'],
      },
    },
    controls: {
      matchers: {
        color: /(background|color)$/i,
        date: /Date$/i,
      },
    },
  },
  tags: ['autodocs'],
};

export default preview;
