import React from 'react';
import type { TreeNode } from '../withDomTree';

interface ElementTreeProps {
  nodes: TreeNode[];
  selectedId: string | null;
  onSelect: (node: TreeNode) => void;
  depth?: number;
}

export const ElementTree: React.FC<ElementTreeProps> = ({ nodes, selectedId, onSelect, depth = 0 }) => {
  return (
    <>
      {nodes.map((node) => {
        const isSelected = node.id === selectedId;
        const truncatedClasses = node.classes.length > 40
          ? node.classes.slice(0, 40) + '…'
          : node.classes;

        return (
          <div key={node.id}>
            <div
              onClick={() => onSelect(node)}
              style={{
                paddingLeft: depth * 16 + 8,
                paddingTop: 4,
                paddingBottom: 4,
                cursor: 'pointer',
                backgroundColor: isSelected ? 'rgba(30, 167, 253, 0.15)' : 'transparent',
                borderLeft: isSelected ? '2px solid #1EA7FD' : '2px solid transparent',
                fontFamily: 'monospace',
                fontSize: 12,
                display: 'flex',
                gap: 8,
                alignItems: 'baseline',
              }}
            >
              <span style={{ color: '#1EA7FD' }}>{`<${node.tag}>`}</span>
              {truncatedClasses && (
                <span style={{ color: '#888', fontSize: 11 }}>{truncatedClasses}</span>
              )}
            </div>
            {node.children.length > 0 && (
              <ElementTree
                nodes={node.children}
                selectedId={selectedId}
                onSelect={onSelect}
                depth={depth + 1}
              />
            )}
          </div>
        );
      })}
    </>
  );
};
