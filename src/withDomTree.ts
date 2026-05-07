import { addons } from 'storybook/preview-api';
import { STORY_RENDERED } from 'storybook/core-events';
import { EVENTS } from './constants';

export interface TreeNode {
  id: string;
  tag: string;
  classes: string;
  children: TreeNode[];
}

function walkTree(node: Element): TreeNode {
  const id = Math.random().toString(36).slice(2, 9);
  node.setAttribute('data-tw-inspector-id', id);
  const children = Array.from(node.children)
    .filter(el => !['SCRIPT', 'STYLE', 'SVG'].includes(el.tagName))
    .map(walkTree);
  return {
    id,
    tag: node.tagName.toLowerCase(),
    classes: node.classList.value,
    children,
  };
}

export const withDomTree = (StoryFn: () => unknown, context: { id: string }) => {
  const channel = addons.getChannel();

  channel.on(STORY_RENDERED, () => {
    const root = document.getElementById('storybook-root');
    if (!root) return;
    const tree = walkTree(root);
    channel.emit(EVENTS.DOM_TREE, { tree, storyId: context.id });
  });

  return StoryFn();
};
