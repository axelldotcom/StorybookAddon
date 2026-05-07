import React from 'react';
import { useAddonState, useChannel } from 'storybook/manager-api';
import { ADDON_ID, EVENTS } from '../constants';
import type { TreeNode } from '../withDomTree';
import { ElementTree } from './ElementTree';
import { ClassEditor } from './ClassEditor';

export const Panel = () => {
  const [tree, setTree] = useAddonState<TreeNode | null>(`${ADDON_ID}/tree`, null);
  const [selectedId, setSelectedId] = useAddonState<string | null>(`${ADDON_ID}/selectedId`, null);
  const [selectedTag, setSelectedTag] = useAddonState<string>(`${ADDON_ID}/selectedTag`, '');
  const [originalClasses, setOriginalClasses] = useAddonState<string>(`${ADDON_ID}/original`, '');
  const [editedClasses, setEditedClasses] = useAddonState<string>(`${ADDON_ID}/edited`, '');

  const emit = useChannel({
    [EVENTS.DOM_TREE]: ({ tree: newTree }: { tree: TreeNode }) => {
      setTree(newTree);
      setSelectedId(null);
      setSelectedTag('');
      setOriginalClasses('');
      setEditedClasses('');
      emit(EVENTS.CLEAR_OVERRIDES);
    },
  });

  const selectNode = (node: TreeNode) => {
    setSelectedId(node.id);
    setSelectedTag(node.tag);
    setOriginalClasses(node.classes);
    setEditedClasses(node.classes);
  };

  const handleClassChange = (newClasses: string) => {
    setEditedClasses(newClasses);
    if (!selectedId) return;
    emit(EVENTS.UPDATE_CLASSES, {
      id: selectedId,
      classes: newClasses.trim().split(/\s+/).filter(Boolean),
    });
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
      <div style={{ flex: 1, padding: 16, overflowY: 'auto' }}>
        {selectedId ? (
          <>
            <strong style={{ fontFamily: 'monospace', fontSize: 13 }}>{`<${selectedTag}>`}</strong>
            <div style={{ marginTop: 12 }}>
              <div style={{ fontSize: 11, color: '#666', marginBottom: 4 }}>Classes</div>
              <ClassEditor classes={editedClasses} onChange={handleClassChange} />
            </div>
          </>
        ) : (
          <div style={{ color: '#666', fontSize: 12 }}>Select an element from the tree</div>
        )}
      </div>
    </div>
  );
};
