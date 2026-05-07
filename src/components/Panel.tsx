import React from 'react';
import { useAddonState, useChannel } from 'storybook/manager-api';
import { ADDON_ID, EVENTS } from '../constants';
import { TreeNode } from '../withDomTree';
import { ElementTree } from './ElementTree';

export const Panel = () => {
  const [tree, setTree] = useAddonState<TreeNode | null>(`${ADDON_ID}/tree`, null);
  const [selectedId, setSelectedId] = useAddonState<string | null>(`${ADDON_ID}/selectedId`, null);
  const [selectedTag, setSelectedTag] = useAddonState<string>(`${ADDON_ID}/selectedTag`, '');
  const [originalClasses, setOriginalClasses] = useAddonState<string>(`${ADDON_ID}/original`, '');
  const [editedClasses, setEditedClasses] = useAddonState<string>(`${ADDON_ID}/edited`, '');

  useChannel({
    [EVENTS.DOM_TREE]: ({ tree: newTree }: { tree: TreeNode }) => {
      setTree(newTree);
      setSelectedId(null);
      setSelectedTag('');
      setOriginalClasses('');
      setEditedClasses('');
    },
  });

  const selectNode = (node: TreeNode) => {
    setSelectedId(node.id);
    setSelectedTag(node.tag);
    setOriginalClasses(node.classes);
    setEditedClasses(node.classes);
    console.log('[TW Inspector] Selected:', node.id, node.tag);
  };

  if (!tree) {
    return (
      <div style={{ padding: 16, color: '#666', fontFamily: 'sans-serif' }}>
        No story loaded yet.
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', height: '100%', overflow: 'hidden' }}>
      <div style={{ flex: 1, overflowY: 'auto', borderRight: '1px solid #eee' }}>
        <ElementTree nodes={[tree]} selectedId={selectedId} onSelect={selectNode} />
      </div>
      <div style={{ flex: 1, padding: 16 }}>
        {selectedId ? (
          <div>
            <strong style={{ fontFamily: 'monospace', fontSize: 13 }}>{`<${selectedTag}>`}</strong>
            <p style={{ fontSize: 11, color: '#888', marginTop: 8 }}>ID: {selectedId}</p>
            <p style={{ fontSize: 12, color: '#333', marginTop: 4 }}>
              Classes: {editedClasses || '(none)'}
            </p>
          </div>
        ) : (
          <div style={{ color: '#666', fontSize: 12 }}>Select an element from the tree</div>
        )}
      </div>
    </div>
  );
};
