import React from 'react';

interface UnmappedChipsProps {
  chips: string[];
  onRemove: (chip: string) => void;
}

export const UnmappedChips: React.FC<UnmappedChipsProps> = ({ chips, onRemove }) => {
  if (chips.length === 0) return null;

  return (
    <div>
      <div style={{ fontSize: 10, color: '#999', fontFamily: 'monospace', marginBottom: 4, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
        Other
      </div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
        {chips.map(chip => (
          <span
            key={chip}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 4,
              padding: '2px 8px',
              backgroundColor: '#f5f5f5',
              border: '1px solid #ddd',
              borderRadius: 4,
              fontFamily: 'monospace',
              fontSize: 11,
            }}
          >
            {chip}
            <button
              data-testid={`remove-unmapped-${chip}`}
              onClick={() => onRemove(chip)}
              style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#999', fontSize: 14, lineHeight: 1, padding: 0 }}
            >
              ×
            </button>
          </span>
        ))}
      </div>
    </div>
  );
};
