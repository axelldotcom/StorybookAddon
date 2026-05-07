import React from 'react';
import { useChannel } from 'storybook/manager-api';
import { EVENTS } from '../constants';
import { TreeNode } from '../withDomTree';

export const Panel = () => {
  useChannel({
    [EVENTS.DOM_TREE]: (data: { tree: TreeNode; storyId: string }) => {
      console.log('[TW Inspector] DOM tree received:', data);
    },
  });
  return <div style={{ padding: 16 }}>Tailwind Inspector — Phase 2 debug</div>;
};
