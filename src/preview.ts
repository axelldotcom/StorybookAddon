import type { ProjectAnnotations, Renderer } from 'storybook/internal/types';
import { withDomTree } from './withDomTree.js';
import type { TailwindTheme } from './types.js';
import { PARAM_KEY } from './constants.js';

// Resolved by Vite at bundle time via the viteFinal virtual module plugin
// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-ignore — virtual module not visible to tsc
import theme from 'virtual:tailwind-inspector-theme';

const preview: ProjectAnnotations<Renderer> = {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  decorators: [withDomTree as any],
  parameters: {
    [PARAM_KEY]: theme as TailwindTheme | null,
  },
};

export default preview;
