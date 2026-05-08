import React from 'react';
import type { TailwindTheme, ResolvedClass } from '../../types.js';
import { replaceByPrefix } from '../classUtils.js';

interface LayoutSectionProps {
  classes: string;
  theme: TailwindTheme;
  onChange: (classes: string) => void;
}

const FLEX_GRID_TRIGGERS = new Set(['flex', 'inline-flex', 'grid', 'inline-grid']);

const DIRECTION_OPTIONS = [
  { value: 'flex-row', label: '→' },
  { value: 'flex-col', label: '↓' },
];

const JUSTIFY_OPTIONS = [
  { value: 'justify-start', label: '|←' },
  { value: 'justify-center', label: '|·|' },
  { value: 'justify-end', label: '→|' },
  { value: 'justify-between', label: '|↔|' },
];

const ALIGN_OPTIONS = [
  { value: 'items-start', label: '⊤' },
  { value: 'items-center', label: '⊕' },
  { value: 'items-end', label: '⊥' },
  { value: 'items-stretch', label: '↕' },
];

const DIRECTION_VALUES = new Set(DIRECTION_OPTIONS.map(o => o.value));
const JUSTIFY_VALUES = new Set(JUSTIFY_OPTIONS.map(o => o.value));
const ALIGN_VALUES = new Set(ALIGN_OPTIONS.map(o => o.value));

function SectionHeader({ label }: { label: string }) {
  return (
    <div
      style={{
        fontSize: 10,
        fontWeight: 700,
        color: '#888',
        letterSpacing: '0.08em',
        textTransform: 'uppercase',
        padding: '4px 0',
        marginBottom: 6,
        borderBottom: '1px solid #eee',
      }}
    >
      {label}
    </div>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 6 }}>
      <span style={{ fontSize: 11, color: '#666', minWidth: 60 }}>{label}</span>
      {children}
    </div>
  );
}

function IconToggle({
  testIdPrefix,
  options,
  active,
  onSelect,
}: {
  testIdPrefix: string;
  options: { value: string; label: string }[];
  active: string | undefined;
  onSelect: (value: string) => void;
}) {
  return (
    <div style={{ display: 'flex', gap: 2 }}>
      {options.map(opt => (
        <button
          key={opt.value}
          data-testid={`${testIdPrefix}-${opt.value}`}
          onClick={() => onSelect(opt.value)}
          style={{
            padding: '2px 8px',
            fontSize: 11,
            fontFamily: 'monospace',
            border: '1px solid #ddd',
            borderRadius: 3,
            cursor: 'pointer',
            backgroundColor: active === opt.value ? '#1EA7FD' : '#fff',
            color: active === opt.value ? '#fff' : '#333',
          }}
        >
          {opt.label}
        </button>
      ))}
    </div>
  );
}

function GapSelect({
  value,
  options,
  onChange,
}: {
  value: string | undefined;
  options: ResolvedClass[];
  onChange: (cls: string) => void;
}) {
  return (
    <select
      data-testid="select-gap"
      value={value ?? ''}
      onChange={e => onChange(e.target.value)}
      style={{
        flex: 1,
        fontSize: 11,
        fontFamily: 'monospace',
        padding: '2px 4px',
        borderRadius: 3,
        border: '1px solid #ddd',
      }}
    >
      <option value="">—</option>
      {options.map(opt => (
        <option key={opt.className} value={opt.className}>
          {opt.className}  •  {opt.value}
        </option>
      ))}
    </select>
  );
}

export const LayoutSection: React.FC<LayoutSectionProps> = ({ classes, theme, onChange }) => {
  const cls = classes.trim().split(/\s+/).filter(Boolean);

  if (!cls.some(c => FLEX_GRID_TRIGGERS.has(c))) return null;

  const gapOptions = theme.spacing.filter(c => c.className.startsWith('gap-'));

  const direction = cls.find(c => DIRECTION_VALUES.has(c));
  const justify = cls.find(c => JUSTIFY_VALUES.has(c));
  const align = cls.find(c => ALIGN_VALUES.has(c));
  const gap = cls.find(c => c.startsWith('gap-'));

  return (
    <div style={{ marginBottom: 12 }}>
      <SectionHeader label="Layout" />

      <Row label="Direction">
        <IconToggle
          testIdPrefix="dir"
          options={DIRECTION_OPTIONS}
          active={direction}
          onSelect={val => {
            const kept = cls.filter(c => !DIRECTION_VALUES.has(c));
            onChange([...kept, val].join(' '));
          }}
        />
      </Row>

      <Row label="Justify">
        <IconToggle
          testIdPrefix="justify"
          options={JUSTIFY_OPTIONS}
          active={justify}
          onSelect={val => {
            const kept = cls.filter(c => !JUSTIFY_VALUES.has(c));
            onChange([...kept, val].join(' '));
          }}
        />
      </Row>

      <Row label="Align">
        <IconToggle
          testIdPrefix="align"
          options={ALIGN_OPTIONS}
          active={align}
          onSelect={val => {
            const kept = cls.filter(c => !ALIGN_VALUES.has(c));
            onChange([...kept, val].join(' '));
          }}
        />
      </Row>

      <Row label="Gap">
        <GapSelect
          value={gap}
          options={gapOptions}
          onChange={newCls => onChange(replaceByPrefix(classes, ['gap-'], newCls))}
        />
      </Row>
    </div>
  );
};
