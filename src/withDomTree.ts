import { addons } from 'storybook/preview-api';
import { STORY_RENDERED } from 'storybook/internal/core-events';
import { EVENTS } from './constants';

export interface TreeNode {
  id: string;
  tag: string;
  classes: string;
  children: TreeNode[];
}

function walkTree(node: Element, path = '0'): TreeNode {
  node.setAttribute('data-tw-inspector-id', path);
  const children = Array.from(node.children)
    .filter(el => !['SCRIPT', 'STYLE', 'SVG'].includes(el.tagName))
    .map((child, i) => walkTree(child, `${path}-${i}`));
  return {
    id: path,
    tag: node.tagName.toLowerCase(),
    classes: node.classList.value,
    children,
  };
}

const classRegistry = new Map<string, string>();
let currentStoryId = '';
let listenersRegistered = false;

function registerListeners(channel: ReturnType<typeof addons.getChannel>) {
  if (listenersRegistered) return;
  listenersRegistered = true;

  const observer = new MutationObserver(() => {
    classRegistry.forEach((classes, id) => {
      const el = document.querySelector(`[data-tw-inspector-id="${id}"]`);
      if (el && el.className !== classes) {
        el.className = classes;
      }
    });
  });

  channel.on(STORY_RENDERED, () => {
    const root = document.getElementById('storybook-root');
    if (!root) return;
    const tree = walkTree(root);
    classRegistry.forEach((classes, id) => {
      const el = document.querySelector(`[data-tw-inspector-id="${id}"]`);
      if (el) el.className = classes;
    });
    channel.emit(EVENTS.DOM_TREE, { tree, storyId: currentStoryId });

    if (!observer['_connected']) {
      observer.observe(root, { childList: true, subtree: true });
      (observer as unknown as Record<string, boolean>)['_connected'] = true;
    }
  });

  channel.on(EVENTS.UPDATE_CLASSES, ({ id, classes }: { id: string; classes: string[] }) => {
    const joined = classes.join(' ');
    classRegistry.set(id, joined);
    const el = document.querySelector(`[data-tw-inspector-id="${id}"]`);
    if (el) el.className = joined;
  });

  channel.on(EVENTS.CLEAR_OVERRIDES, () => {
    classRegistry.clear();
  });
}

export const withDomTree = (StoryFn: () => unknown, context: { id: string }) => {
  const channel = addons.getChannel();
  currentStoryId = context.id;
  registerListeners(channel);
  return StoryFn();
};
