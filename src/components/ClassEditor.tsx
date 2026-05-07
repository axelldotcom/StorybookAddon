import React, { useState } from 'react';
import type { TailwindTheme, ThemeCategory, ResolvedClass } from '../types.js';
import { Combobox } from './Combobox.js';

interface ClassEditorProps {
  classes: string;
  theme: TailwindTheme | null;
  onChange: (classes: string) => void;
}

const GROUP_LABELS: Record<ThemeCategory | 'other', string> = {
  colors:     'Colors',
  spacing:    'Spacing',
  border:     'Border',
  typography: 'Typography',
  sizing:     'Sizing',
  layout:     'Layout',
  effects:    'Effects',
  other:      'Other',
};

const GROUP_ORDER: Array<ThemeCategory | 'other'> = [
  'colors', 'spacing', 'border', 'typography', 'sizing', 'layout', 'effects', 'other',
];

function assignChips(
  chips: string[],
  theme: TailwindTheme,
): Record<ThemeCategory | 'other', string[]> {
  const map: Record<ThemeCategory | 'other', string[]> = {
    colors: [], spacing: [], border: [], typography: [],
    sizing: [], layout: [], effects: [], other: [],
  };
  const bucketSets: Record<ThemeCategory, Set<string>> = {
    colors:     new Set(theme.colors.map(c => c.className)),
    spacing:    new Set(theme.spacing.map(c => c.className)),
    border:     new Set(theme.border.map(c => c.className)),
    typography: new Set(theme.typography.map(c => c.className)),
    sizing:     new Set(theme.sizing.map(c => c.className)),
    layout:     new Set(theme.layout.map(c => c.className)),
    effects:    new Set(theme.effects.map(c => c.className)),
  };
  for (const chip of chips) {
    let placed = false;
    for (const category of GROUP_ORDER.filter(g => g !== 'other') as ThemeCategory[]) {
      if (bucketSets[category].has(chip)) {
        map[category].push(chip);
        placed = true;
        break;
      }
    }
    if (!placed) map.other.push(chip);
  }
  return map;
}

const STORAGE_PREFIX = 'tw-inspector/collapse/';

export const ClassEditor: React.FC<ClassEditorProps> = ({ classes, theme, onChange }) => {
  const chips = classes.trim().split(/\s+/).filter(Boolean);
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>(() => {
    const state: Record<string, boolean> = {};
    for (const group of GROUP_ORDER) {
      try {
        state[group] = localStorage.getItem(`${STORAGE_PREFIX}${group}`) === 'true';
      } catch {
        state[group] = false;
      }
    }
    return state;
  });
  const [editingChip, setEditingChip] = useState<{ group: ThemeCategory | 'other'; chip: string } | null>(null);
  const [addingTo, setAddingTo] = useState<ThemeCategory | 'other' | null>(null);

  if (!theme) {
    // Fallback: flat chip list (no theme loaded)
    return (
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, padding: '8px 0' }}>
        {chips.map(cls => (
          <span key={cls} style={{ display: 'inline-flex', alignItems: 'center', gap: 4, padding: '2px 8px', backgroundColor: '#e8f4fd', border: '1px solid #1EA7FD', borderRadius: 4, fontFamily: 'monospace', fontSize: 11 }}>
            {cls}
            <button onClick={() => onChange(chips.filter(c => c !== cls).join(' '))} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#999', fontSize: 14, lineHeight: 1, padding: 0 }}>×</button>
          </span>
        ))}
      </div>
    );
  }

  const grouped = assignChips(chips, theme);

  const removeChip = (chip: string) => {
    onChange(chips.filter(c => c !== chip).join(' '));
  };

  const replaceChip = (oldChip: string, newChip: string) => {
    onChange(chips.map(c => c === oldChip ? newChip : c).join(' '));
    setEditingChip(null);
  };

  const addChip = (newChip: string) => {
    if (!chips.includes(newChip)) {
      onChange([...chips, newChip].join(' '));
    }
    setAddingTo(null);
  };

  const toggleCollapse = (group: ThemeCategory | 'other') => {
    const next = !collapsed[group];
    setCollapsed(prev => ({ ...prev, [group]: next }));
    try {
      localStorage.setItem(`${STORAGE_PREFIX}${group}`, String(next));
    } catch { /* ignore */ }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
      {GROUP_ORDER.map(group => {
        const groupChips = grouped[group] ?? [];
        const candidates: ResolvedClass[] = group === 'other' ? [] : (theme[group as ThemeCategory] ?? []);
        const isOpen = !collapsed[group];
        const label = GROUP_LABELS[group];
        const isColorGroup = group === 'colors';

        return (
          <div key={group} style={{ border: '1px solid #eee', borderRadius: 4, overflow: 'hidden' }}>
            {/* Header */}
            <div
              data-testid={`header-${group}`}
              onClick={() => toggleCollapse(group)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                padding: '4px 8px',
                cursor: 'pointer',
                backgroundColor: '#fafafa',
                userSelect: 'none',
                fontFamily: 'monospace',
                fontSize: 11,
              }}
            >
              <span style={{ fontSize: 9, color: '#aaa' }}>{isOpen ? '▼' : '▶'}</span>
              <span style={{ fontWeight: 600, color: '#444' }}>{label}</span>
              <span
                data-testid={`badge-${group}`}
                style={{
                  backgroundColor: groupChips.length > 0 ? '#1EA7FD' : '#ddd',
                  color: groupChips.length > 0 ? '#fff' : '#999',
                  borderRadius: 10,
                  padding: '0 6px',
                  fontSize: 10,
                  lineHeight: '16px',
                }}
              >
                {groupChips.length}
              </span>
            </div>

            {/* Body */}
            {isOpen && (
              <div
                data-testid={`group-${group}`}
                style={{ display: 'flex', flexWrap: 'wrap', gap: 4, padding: '6px 8px' }}
              >
                {groupChips.map(chip => (
                  editingChip?.group === group && editingChip?.chip === chip ? (
                    <Combobox
                      key={chip}
                      value={chip}
                      candidates={candidates}
                      isColorGroup={isColorGroup}
                      onConfirm={newChip => replaceChip(chip, newChip)}
                      onCancel={() => setEditingChip(null)}
                      allowFreeText={group === 'other'}
                    />
                  ) : (
                    <span
                      key={chip}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 4,
                        padding: '2px 8px',
                        backgroundColor: '#e8f4fd',
                        border: '1px solid #1EA7FD',
                        borderRadius: 4,
                        fontFamily: 'monospace',
                        fontSize: 11,
                        cursor: 'pointer',
                      }}
                      onClick={() => setEditingChip({ group, chip })}
                    >
                      {chip}
                      <button
                        data-testid={`remove-${chip}`}
                        onClick={e => { e.stopPropagation(); removeChip(chip); }}
                        style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#999', fontSize: 14, lineHeight: 1, padding: 0 }}
                      >
                        ×
                      </button>
                    </span>
                  )
                ))}

                {/* Add button */}
                {addingTo === group ? (
                  <Combobox
                    value=""
                    candidates={candidates}
                    isColorGroup={isColorGroup}
                    onConfirm={addChip}
                    onCancel={() => setAddingTo(null)}
                    allowFreeText={group === 'other'}
                  />
                ) : (
                  <button
                    onClick={() => setAddingTo(group)}
                    style={{
                      border: '1px dashed #ccc',
                      borderRadius: 4,
                      padding: '2px 8px',
                      fontFamily: 'monospace',
                      fontSize: 11,
                      cursor: 'pointer',
                      background: 'none',
                      color: '#999',
                    }}
                  >
                    + add {label.toLowerCase()}
                  </button>
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};
