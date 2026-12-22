import type { Preview } from '@storybook/react';

/*
 * No stylesheet import here on purpose.
 *
 * The Material Design 3 skin is a consumer of the library, not part of it, and
 * each story file imports `./material/index.css` itself. Importing it from this
 * file instead would hide the one line a reader has to copy inside Storybook's
 * own config, where nobody reading a story can see it.
 */
const preview: Preview = {
  parameters: {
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
