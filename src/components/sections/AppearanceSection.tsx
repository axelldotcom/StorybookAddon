import React from 'react';
import type { TailwindTheme, ResolvedClass } from '../../types.js';
import { replaceByPrefix } from '../classUtils.js';

interface AppearanceSectionProps {
  classes: string;
  theme: TailwindTheme;
  onChange: (classes: string) => void;
}

type BorderSide = 'border-t' | 'border-r' | 'border-b' | 'border-l';
type RadiusCorner = 'rounded-tl' | 'rounded-tr' | 'rounded-br' | 'rounded-bl';

const BORDER_SIDES: BorderSide[] = ['border-t', 'border-r', 'border-b', 'border-l'];
const RADIUS_CORNERS: RadiusCorner[] = ['rounded-tl', 'rounded-tr', 'rounded-br', 'rounded-bl'];

const CORNER_LABEL: Record<RadiusCorner, string> = {
  'rounded-tl': '↖',
  'rounded-tr': '↗',
  'rounded-br': '↘',
  'rounded-bl': '↙',
};

const BORDER_LABEL: Record<BorderSide, string> = {
  'border-t': 'T',
  'border-r': 'R',
  'border-b': 'B',
  'border-l': 'L',
};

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

function Select({
  testId,
  value,
  options,
  onChange,
  swatch,
}: {
  testId: string;
  value: string | undefined;
  options: ResolvedClass[];
  onChange: (cls: string) => void;
  swatch?: string;
}) {
  return (
    <>
      {swatch && (
        <div
          style={{
            width: 16,
            height: 16,
            borderRadius: 3,
            border: '1px solid #ccc',
            backgroundColor: swatch,
            flexShrink: 0,
          }}
        />
      )}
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
    </>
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

// Cannot use parseSide for border sides because 'border-red-500' (color) also starts with 'border-'.
// Must check against known borderWidthOptions (exact className match) to detect the shorthand.
function updateBorderSide(
  classStr: string,
  changedSide: BorderSide,
  newSideClass: string,
  borderWidthOptions: ResolvedClass[],
): string {
  const cls = classStr.trim().split(/\s+/).filter(Boolean);

  const toSideClass = (side: BorderSide, optCls: string) => {
    const scale = optCls.slice('border-'.length);
    return `${side}-${scale}`;
  };

  const sideValues: Record<BorderSide, string | undefined> = {
    'border-t': undefined,
    'border-r': undefined,
    'border-b': undefined,
    'border-l': undefined,
  };

  for (const side of BORDER_SIDES) {
    if (side === changedSide) {
      sideValues[side] = newSideClass || undefined;
    } else {
      const explicit = cls.find(c => c.startsWith(`${side}-`));
      if (explicit) {
        sideValues[side] = explicit;
      } else {
        const shorthand = cls.find(c => borderWidthOptions.some(opt => opt.className === c));
        if (shorthand) {
          sideValues[side] = toSideClass(side, shorthand);
        }
      }
    }
  }

  const borderWidthPrefixes = [
    ...borderWidthOptions.map(o => o.className),
    'border-t-', 'border-r-', 'border-b-', 'border-l-',
  ];
  let updated = cls.filter(c => !borderWidthPrefixes.some(p => c.startsWith(p) || c === p)).join(' ');

  for (const side of BORDER_SIDES) {
    const v = sideValues[side];
    if (v) updated = (updated.trim() + ' ' + v).trim();
  }

  return updated.trim();
}

function updateRadiusCorner(
  classStr: string,
  changedCorner: RadiusCorner,
  newCornerClass: string,
  radiusOptions: ResolvedClass[],
): string {
  const cls = classStr.trim().split(/\s+/).filter(Boolean);

  const toCornerClass = (corner: RadiusCorner, optCls: string) => {
    const scale = optCls.slice('rounded-'.length);
    return `${corner}-${scale}`;
  };

  const cornerValues: Record<RadiusCorner, string | undefined> = {
    'rounded-tl': undefined,
    'rounded-tr': undefined,
    'rounded-br': undefined,
    'rounded-bl': undefined,
  };

  for (const corner of RADIUS_CORNERS) {
    if (corner === changedCorner) {
      cornerValues[corner] = newCornerClass || undefined;
    } else {
      const explicit = cls.find(c => c.startsWith(`${corner}-`));
      if (explicit) {
        cornerValues[corner] = explicit;
      } else {
        const shorthand = cls.find(c => radiusOptions.some(opt => opt.className === c));
        if (shorthand) {
          cornerValues[corner] = toCornerClass(corner, shorthand);
        }
      }
    }
  }

  const roundedPrefixes = [
    ...radiusOptions.map(o => o.className),
    'rounded-tl-', 'rounded-tr-', 'rounded-br-', 'rounded-bl-',
  ];
  let updated = cls.filter(c => !roundedPrefixes.some(p => c.startsWith(p) || c === p)).join(' ');

  for (const corner of RADIUS_CORNERS) {
    const v = cornerValues[corner];
    if (v) updated = (updated.trim() + ' ' + v).trim();
  }

  return updated.trim();
}

export const AppearanceSection: React.FC<AppearanceSectionProps> = ({
  classes,
  theme,
  onChange,
}) => {
  const cls = classes.trim().split(/\s+/).filter(Boolean);

  const opacityOptions = theme.effects.filter(c => c.className.startsWith('opacity-'));
  const bgColorOptions = theme.colors.filter(c => c.className.startsWith('bg-'));
  const borderColorOptions = theme.colors.filter(c => c.className.startsWith('border-'));
  const borderWidthOptions = theme.border.filter(
    c => c.className.startsWith('border-') && !c.className.startsWith('rounded-'),
  );
  const radiusOptions = theme.border.filter(c => /^rounded-\w+$/.test(c.className));

  const opacity = cls.find(c => c.startsWith('opacity-'));
  const bgColor = cls.find(c => c.startsWith('bg-'));
  const borderColor = cls.find(c => borderColorOptions.some(opt => opt.className === c));

  // Border side values — cannot use parseSide because border-color classes also start with 'border-'
  const borderSideValues: Record<BorderSide, string | undefined> = {
    'border-t': undefined,
    'border-r': undefined,
    'border-b': undefined,
    'border-l': undefined,
  };
  for (const side of BORDER_SIDES) {
    const explicit = cls.find(c => c.startsWith(`${side}-`));
    if (explicit) {
      borderSideValues[side] = explicit;
    } else {
      const shorthand = cls.find(c => borderWidthOptions.some(opt => opt.className === c));
      if (shorthand) {
        const scale = shorthand.slice('border-'.length);
        borderSideValues[side] = `${side}-${scale}`;
      }
    }
  }

  const radiusCornerValues: Record<RadiusCorner, string | undefined> = {
    'rounded-tl': undefined,
    'rounded-tr': undefined,
    'rounded-br': undefined,
    'rounded-bl': undefined,
  };
  for (const corner of RADIUS_CORNERS) {
    const explicit = cls.find(c => c.startsWith(`${corner}-`));
    if (explicit) {
      radiusCornerValues[corner] = explicit;
    } else {
      const shorthand = cls.find(c => radiusOptions.some(opt => opt.className === c));
      if (shorthand) {
        const scale = shorthand.slice('rounded-'.length);
        radiusCornerValues[corner] = `${corner}-${scale}`;
      }
    }
  }

  const borderSideOptions = (side: BorderSide): ResolvedClass[] =>
    borderWidthOptions.map(opt => ({
      className: `${side}-${opt.className.slice('border-'.length)}`,
      value: opt.value,
    }));

  const radiusCornerOptions = (corner: RadiusCorner): ResolvedClass[] =>
    radiusOptions.map(opt => ({
      className: `${corner}-${opt.className.slice('rounded-'.length)}`,
      value: opt.value,
    }));

  const bgColorEntry = bgColorOptions.find(c => c.className === bgColor);
  const borderColorEntry = borderColorOptions.find(c => c.className === borderColor);

  return (
    <div style={{ marginBottom: 12 }}>
      <SectionHeader label="Appearance" />

      <Row label="Opacity">
        <Select
          testId="select-opacity"
          value={opacity}
          options={opacityOptions}
          onChange={cls => onChange(replaceByPrefix(classes, ['opacity-'], cls))}
        />
      </Row>

      <Row label="Background">
        <Select
          testId="select-bgColor"
          value={bgColor}
          options={bgColorOptions}
          onChange={cls => onChange(replaceByPrefix(classes, ['bg-'], cls))}
          swatch={bgColorEntry?.value}
        />
      </Row>

      <Row label="Border color">
        <Select
          testId="select-borderColor"
          value={borderColor}
          options={borderColorOptions}
          onChange={newCls => {
            const kept = classes.trim().split(/\s+/).filter(Boolean)
              .filter(c => !borderColorOptions.some(opt => opt.className === c));
            onChange(newCls ? [...kept, newCls].join(' ') : kept.join(' '));
          }}
          swatch={borderColorEntry?.value}
        />
      </Row>

      <div style={{ fontSize: 10, fontWeight: 600, color: '#aaa', marginBottom: 4 }}>Border width</div>
      <div style={{ display: 'flex', gap: 4, marginBottom: 8, flexWrap: 'wrap' }}>
        {BORDER_SIDES.map(side => (
          <SideSelect
            key={side}
            testId={`select-${side}`}
            label={BORDER_LABEL[side]}
            value={borderSideValues[side]}
            options={borderSideOptions(side)}
            onChange={newCls => onChange(updateBorderSide(classes, side, newCls, borderWidthOptions))}
          />
        ))}
      </div>

      <div style={{ fontSize: 10, fontWeight: 600, color: '#aaa', marginBottom: 4 }}>Border radius</div>
      <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
        {RADIUS_CORNERS.map(corner => (
          <SideSelect
            key={corner}
            testId={`select-${corner}`}
            label={CORNER_LABEL[corner]}
            value={radiusCornerValues[corner]}
            options={radiusCornerOptions(corner)}
            onChange={newCls => onChange(updateRadiusCorner(classes, corner, newCls, radiusOptions))}
          />
        ))}
      </div>
    </div>
  );
};
