import type { Preview } from '@storybook/react';

// The Material Design 3 layer the stories are dressed in. It is a consumer of
// the library, not part of it: tokens, `.md-*` classes, a system font stack.
import '../src/stories/material/index.css';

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
