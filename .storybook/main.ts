import type { StorybookConfig } from '@storybook/react-vite';

const config: StorybookConfig = {
  // Two patterns, not one. Storybook 8 removed `*.stories.mdx`, so a prose-only
  // docs page is a standalone `.mdx` with its own `<Meta title="..." />` and the
  // `*.stories.*` pattern never matches it.
  stories: ['../src/**/*.stories.@(js|jsx|mjs|ts|tsx)', '../src/**/*.mdx'],

  addons: ['@storybook/addon-docs', '@chromatic-com/storybook'],

  framework: {
    name: '@storybook/react-vite',
    options: {},
  },

  docs: {},

  typescript: {
    reactDocgen: 'react-docgen-typescript',
  },
};
export default config;
