import React from 'react';
import type { TailwindTheme, ResolvedClass } from '../../types.js';
import { parseSide, replaceByPrefix } from '../classUtils.js';

interface SpacingSectionProps {
  classes: string;
  theme: TailwindTheme;
  onChange: (classes: string) => void;
}

type PaddingSide = 'pt' | 'pr' | 'pb' | 'pl';
type MarginSide = 'mt' | 'mr' | 'mb' | 'ml';

const PADDING_SIDES: PaddingSide[] = ['pt', 'pr', 'pb', 'pl'];
const MARGIN_SIDES: MarginSide[] = ['mt', 'mr', 'mb', 'ml'];

const SIDE_LABEL: Record<string, string> = {
  pt: 'T', pr: 'R', pb: 'B', pl: 'L',
  mt: 'T', mr: 'R', mb: 'B', ml: 'L',
};

function SectionLabel({ label }: { label: string }) {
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

function SideSelect({
  testId,
  label,
  value,
  options,
  onChange,
}: {
  testId: string;
  label: string;
  value: string | undefined;
  options: ResolvedClass[];
  onChange: (cls: string) => void;
}) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 4, flex: 1 }}>
      <span style={{ fontSize: 11, color: '#888', minWidth: 12 }}>{label}</span>
      <select
        data-testid={testId}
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
    </div>
  );
}

function updateSide(
  classStr: string,
  kind: 'p' | 'm',
  changedSide: string,
  newSideClass: string,
): string {
  const cls = classStr.trim().split(/\s+/).filter(Boolean);
  const sides = kind === 'p' ? PADDING_SIDES : MARGIN_SIDES;

  const sideValues: Record<string, string | undefined> = {};
  for (const side of sides) {
    sideValues[side] = parseSide(cls, `${side}-`, `${kind}-`);
  }
  sideValues[changedSide] = newSideClass || undefined;

  const allPrefixes = kind === 'p'
    ? ['p-', 'px-', 'py-', 'pt-', 'pr-', 'pb-', 'pl-']
    : ['m-', 'mx-', 'my-', 'mt-', 'mr-', 'mb-', 'ml-'];
  let updated = replaceByPrefix(classStr, allPrefixes, '');

  for (const side of sides) {
    const v = sideValues[side];
    if (v) updated = (updated.trim() + ' ' + v).trim();
  }

  return updated.trim();
}

export const SpacingSection: React.FC<SpacingSectionProps> = ({ classes, theme, onChange }) => {
  const cls = classes.trim().split(/\s+/).filter(Boolean);

  const paddingOptions = (side: PaddingSide) =>
    theme.spacing.filter(c => c.className.startsWith(`${side}-`));

  const marginOptions = (side: MarginSide) =>
    theme.spacing.filter(c => c.className.startsWith(`${side}-`));

  const paddingValues: Record<PaddingSide, string | undefined> = {
    pt: parseSide(cls, 'pt-', 'p-'),
    pr: parseSide(cls, 'pr-', 'p-'),
    pb: parseSide(cls, 'pb-', 'p-'),
    pl: parseSide(cls, 'pl-', 'p-'),
  };

  const marginValues: Record<MarginSide, string | undefined> = {
    mt: parseSide(cls, 'mt-', 'm-'),
    mr: parseSide(cls, 'mr-', 'm-'),
    mb: parseSide(cls, 'mb-', 'm-'),
    ml: parseSide(cls, 'ml-', 'm-'),
  };

  return (
    <div style={{ marginBottom: 12 }}>
      <SectionLabel label="Padding" />
      <div style={{ display: 'flex', gap: 4, marginBottom: 8, flexWrap: 'wrap' }}>
        {PADDING_SIDES.map(side => (
          <SideSelect
            key={side}
            testId={`select-${side}`}
            label={SIDE_LABEL[side]}
            value={paddingValues[side]}
            options={paddingOptions(side)}
            onChange={newCls => onChange(updateSide(classes, 'p', side, newCls))}
          />
        ))}
      </div>

      <SectionLabel label="Margin" />
      <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
        {MARGIN_SIDES.map(side => (
          <SideSelect
            key={side}
            testId={`select-${side}`}
            label={SIDE_LABEL[side]}
            value={marginValues[side]}
            options={marginOptions(side)}
            onChange={newCls => onChange(updateSide(classes, 'm', side, newCls))}
          />
        ))}
      </div>
    </div>
  );
};
