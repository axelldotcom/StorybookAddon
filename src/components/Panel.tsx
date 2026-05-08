import React, { useState } from 'react';
import { useAddonState, useChannel, useParameter, useStorybookState, useArgs } from 'storybook/manager-api';
import { ADDON_ID, EVENTS, PARAM_KEY } from '../constants.js';
import type { TreeNode } from '../withDomTree.js';
import type { TailwindTheme } from '../types.js';
import { ElementTree } from './ElementTree.js';
import { PropertyPanel } from './PropertyPanel.js';
import { buildCopyContext } from '../buildCopyContext.js';

export const Panel = () => {
  const [tree, setTree] = useAddonState<TreeNode | null>(`${ADDON_ID}/tree`, null);
  const [selectedId, setSelectedId] = useAddonState<string | null>(`${ADDON_ID}/selectedId`, null);
  const [selectedTag, setSelectedTag] = useAddonState<string>(`${ADDON_ID}/selectedTag`, '');
  const [originalClasses, setOriginalClasses] = useAddonState<string>(`${ADDON_ID}/original`, '');
  const [editedClasses, setEditedClasses] = useAddonState<string>(`${ADDON_ID}/edited`, '');
  const [copied, setCopied] = useState(false);

  const { storyId } = useStorybookState();
  const fileName = useParameter<string>('fileName', '');
  const theme = useParameter<TailwindTheme | null>(PARAM_KEY, null);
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

  const hasChanges = editedClasses !== originalClasses;

  if (!tree) {
    return (
      <div style={{ padding: 16, color: '#666', fontFamily: 'sans-serif' }}>
        No story loaded yet. Navigate to a story.
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', height: '100%', overflow: 'hidden' }}>
      {/* Left: element tree */}
      <div style={{ flex: 1, overflowY: 'auto', borderRight: '1px solid #eee' }}>
        <ElementTree nodes={[tree]} selectedId={selectedId} onSelect={selectNode} />
      </div>

      {/* Right: class editor */}
      <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column' }}>
        {/* Sticky header */}
        <div
          style={{
            position: 'sticky',
            top: 0,
            zIndex: 10,
            backgroundColor: '#fff',
            borderBottom: '1px solid #eee',
            padding: '8px 12px',
            display: 'flex',
            alignItems: 'center',
            gap: 8,
          }}
        >
          <strong style={{ fontFamily: 'monospace', fontSize: 13, flex: 1 }}>
            {selectedId ? `<${selectedTag}>` : 'No element selected'}
          </strong>
          <button
            onClick={handleCopy}
            disabled={!selectedId}
            style={{
              padding: '4px 12px',
              borderRadius: 4,
              border: 'none',
              cursor: selectedId ? 'pointer' : 'not-allowed',
              fontSize: 12,
              fontFamily: 'monospace',
              backgroundColor: copied ? '#28a745' : selectedId ? '#1EA7FD' : '#ccc',
              color: '#fff',
              opacity: selectedId ? 1 : 0.6,
              transition: 'background-color 0.15s',
            }}
          >
            {copied ? '✓ Copied!' : 'Copy context'}
          </button>
          <button
            onClick={handleReset}
            disabled={!hasChanges}
            style={{
              padding: '4px 12px',
              borderRadius: 4,
              border: `1px solid ${hasChanges ? '#E53E3E' : '#ddd'}`,
              cursor: hasChanges ? 'pointer' : 'not-allowed',
              fontSize: 12,
              fontFamily: 'monospace',
              backgroundColor: 'transparent',
              color: hasChanges ? '#E53E3E' : '#aaa',
              transition: 'border-color 0.15s, color 0.15s',
            }}
          >
            Reset
          </button>
        </div>

        {/* Class editor body */}
        <div style={{ padding: '8px 12px', flex: 1 }}>
          {selectedId ? (
            <>
              <PropertyPanel
                classes={editedClasses}
                theme={theme}
                onChange={handleClassChange}
              />
              {hasChanges && (
                <div style={{
                  marginTop: 12,
                  fontSize: 11,
                  color: '#666',
                  backgroundColor: '#f9f9f9',
                  padding: 8,
                  borderRadius: 4,
                  fontFamily: 'monospace',
                  whiteSpace: 'pre',
                }}>
                  {buildCopyContext({
                    storyId,
                    fileName,
                    selectedTag,
                    originalClasses,
                    editedClasses,
                    args: args as Record<string, unknown>,
                  })}
                </div>
              )}
            </>
          ) : (
            <div style={{ color: '#666', fontSize: 12 }}>Select an element from the tree.</div>
          )}
        </div>
      </div>
    </div>
  );
};
