import type { ProjectAnnotations, Renderer } from 'storybook/internal/types';
import { withDomTree } from './withDomTree';

const preview: ProjectAnnotations<Renderer> = {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  decorators: [withDomTree as any],
};

export default preview;
