import { addons } from 'storybook/preview-api';
import { STORY_RENDERED } from 'storybook/internal/core-events';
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

const classRegistry = new Map<string, string>();

let observerInitialized = false;

function initObserver() {
  if (observerInitialized) return;
  observerInitialized = true;

  const observer = new MutationObserver(() => {
    classRegistry.forEach((classes, id) => {
      const el = document.querySelector(`[data-tw-inspector-id="${id}"]`);
      if (el && el.className !== classes) {
        el.className = classes;
      }
    });
  });

  const root = document.getElementById('storybook-root');
  if (root) {
    observer.observe(root, { childList: true, subtree: true, attributes: true });
  }
}

export const withDomTree = (StoryFn: () => unknown, context: { id: string }) => {
  const channel = addons.getChannel();

  initObserver();

  channel.on(EVENTS.UPDATE_CLASSES, ({ id, classes }: { id: string; classes: string[] }) => {
    const joined = classes.join(' ');
    classRegistry.set(id, joined);
    const el = document.querySelector(`[data-tw-inspector-id="${id}"]`);
    if (el) el.className = joined;
  });

  channel.on(EVENTS.CLEAR_OVERRIDES, () => {
    classRegistry.clear();
  });

  channel.on(STORY_RENDERED, () => {
    const root = document.getElementById('storybook-root');
    if (!root) return;
    const tree = walkTree(root);
    channel.emit(EVENTS.DOM_TREE, { tree, storyId: context.id });
  });

  return StoryFn();
};
