import React, { useState } from 'react';
import { useAddonState, useChannel, useParameter, useStorybookState, useArgs } from 'storybook/manager-api';
import { ADDON_ID, EVENTS } from '../constants';
import type { TreeNode } from '../withDomTree';
import { ElementTree } from './ElementTree';
import { ClassEditor } from './ClassEditor';
import { buildCopyContext } from '../buildCopyContext';

export const Panel = () => {
  const [tree, setTree] = useAddonState<TreeNode | null>(`${ADDON_ID}/tree`, null);
  const [selectedId, setSelectedId] = useAddonState<string | null>(`${ADDON_ID}/selectedId`, null);
  const [selectedTag, setSelectedTag] = useAddonState<string>(`${ADDON_ID}/selectedTag`, '');
  const [originalClasses, setOriginalClasses] = useAddonState<string>(`${ADDON_ID}/original`, '');
  const [editedClasses, setEditedClasses] = useAddonState<string>(`${ADDON_ID}/edited`, '');
  const [copied, setCopied] = useState(false);

  const { storyId } = useStorybookState();
  const fileName = useParameter<string>('fileName', '');
  const [args] = useArgs();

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

  const handleCopy = () => {
    const text = buildCopyContext({
      storyId,
      fileName,
      selectedTag,
      originalClasses,
      editedClasses,
      args: args as Record<string, unknown>,
    });
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleReset = () => {
    setEditedClasses(originalClasses);
    emit(EVENTS.CLEAR_OVERRIDES);
  };

  if (!tree) {
    return (
      <div style={{ padding: 16, color: '#666', fontFamily: 'sans-serif' }}>
        No story loaded yet. Navigate to a story.
      </div>
    );
  }

  const buttonStyle: React.CSSProperties = {
    padding: '4px 12px',
    borderRadius: 4,
    border: '1px solid #ddd',
    cursor: 'pointer',
    fontSize: 12,
    fontFamily: 'sans-serif',
  };

  return (
    <div style={{ display: 'flex', height: '100%', overflow: 'hidden' }}>
      <div style={{ flex: 1, overflowY: 'auto', borderRight: '1px solid #eee' }}>
        <ElementTree nodes={[tree]} selectedId={selectedId} onSelect={selectNode} />
      </div>
      <div style={{ flex: 1, padding: 16, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 12 }}>
        {selectedId ? (
          <>
            <strong style={{ fontFamily: 'monospace', fontSize: 13 }}>{`<${selectedTag}>`}</strong>

            <div>
              <div style={{ fontSize: 11, color: '#666', marginBottom: 4 }}>Classes</div>
              <ClassEditor classes={editedClasses} onChange={handleClassChange} />
            </div>

            <div style={{ display: 'flex', gap: 8 }}>
              <button
                onClick={handleCopy}
                style={{ ...buttonStyle, backgroundColor: copied ? '#d4edda' : '#e8f4fd', borderColor: '#1EA7FD' }}
              >
                {copied ? '✓ Copied!' : 'Copy context'}
              </button>
              <button
                onClick={handleReset}
                style={{ ...buttonStyle, backgroundColor: '#fff' }}
              >
                Reset
              </button>
            </div>

            {originalClasses !== editedClasses && (
              <div style={{ fontSize: 11, color: '#666', backgroundColor: '#f9f9f9', padding: 8, borderRadius: 4, fontFamily: 'monospace', whiteSpace: 'pre' }}>
                {buildCopyContext({ storyId, fileName, selectedTag, originalClasses, editedClasses, args: args as Record<string, unknown> })}
              </div>
            )}
          </>
        ) : (
          <div style={{ color: '#666', fontSize: 12 }}>Select an element from the tree</div>
        )}
      </div>
    </div>
  );
};
