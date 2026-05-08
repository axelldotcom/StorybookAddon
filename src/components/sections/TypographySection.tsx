import React from 'react';
import type { TailwindTheme, ResolvedClass } from '../../types.js';
import { replaceByPrefix } from '../classUtils.js';

interface TypographySectionProps {
  classes: string;
  theme: TailwindTheme;
  onChange: (classes: string) => void;
}

const TEXT_ALIGN_OPTIONS = [
  { value: 'text-left', label: 'L' },
  { value: 'text-center', label: 'C' },
  { value: 'text-right', label: 'R' },
  { value: 'text-justify', label: 'J' },
];

const TEXT_ALIGN_SET = new Set(TEXT_ALIGN_OPTIONS.map(o => o.value));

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
}: {
  testId: string;
  value: string | undefined;
  options: ResolvedClass[];
  onChange: (cls: string) => void;
}) {
  return (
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
  );
}

function swapClass(classStr: string, removeSet: Set<string>, newCls: string): string {
  const kept = classStr.trim().split(/\s+/).filter(Boolean).filter(c => !removeSet.has(c));
  return newCls ? [...kept, newCls].join(' ') : kept.join(' ');
}

export const TypographySection: React.FC<TypographySectionProps> = ({
  classes,
  theme,
  onChange,
}) => {
  const cls = classes.trim().split(/\s+/).filter(Boolean);

  const fontFamilies = theme.typography.filter(
    c => c.className.startsWith('font-') && isNaN(Number(c.value)),
  );
  const fontWeights = theme.typography.filter(
    c => c.className.startsWith('font-') && !isNaN(Number(c.value)),
  );
  const fontSizes = theme.typography.filter(c => c.className.startsWith('text-'));
  const lineHeights = theme.typography.filter(c => c.className.startsWith('leading-'));
  const trackings = theme.typography.filter(c => c.className.startsWith('tracking-'));
  const textColors = theme.colors.filter(c => c.className.startsWith('text-'));

  const fontSizeSet = new Set(fontSizes.map(c => c.className));
  const textColorSet = new Set(textColors.map(c => c.className));
  const fontFamilySet = new Set(fontFamilies.map(c => c.className));
  const fontWeightSet = new Set(fontWeights.map(c => c.className));

  const textCls = cls.filter(c => c.startsWith('text-'));
  const fontCls = cls.filter(c => c.startsWith('font-'));

  const fontSize = textCls.find(c => fontSizeSet.has(c));
  const textColor = textCls.find(c => textColorSet.has(c));
  const textAlign = textCls.find(c => TEXT_ALIGN_SET.has(c));
  const fontFamily = fontCls.find(c => fontFamilySet.has(c));
  const fontWeight = fontCls.find(c => fontWeightSet.has(c));
  const lineHeight = cls.find(c => c.startsWith('leading-'));
  const tracking = cls.find(c => c.startsWith('tracking-'));

  const colorEntry = textColors.find(c => c.className === textColor);

  return (
    <div style={{ marginBottom: 12 }}>
      <SectionHeader label="Typography" />

      <Row label="Font">
        <Select
          testId="select-fontFamily"
          value={fontFamily}
          options={fontFamilies}
          onChange={cls => onChange(swapClass(classes, fontFamilySet, cls))}
        />
      </Row>

      <Row label="Size">
        <Select
          testId="select-fontSize"
          value={fontSize}
          options={fontSizes}
          onChange={cls => onChange(swapClass(classes, fontSizeSet, cls))}
        />
      </Row>

      <Row label="Weight">
        <Select
          testId="select-fontWeight"
          value={fontWeight}
          options={fontWeights}
          onChange={cls => onChange(swapClass(classes, fontWeightSet, cls))}
        />
      </Row>

      <Row label="Color">
        {colorEntry && (
          <div
            style={{
              width: 16,
              height: 16,
              borderRadius: 3,
              border: '1px solid #ccc',
              backgroundColor: colorEntry.value,
              flexShrink: 0,
            }}
          />
        )}
        <Select
          testId="select-textColor"
          value={textColor}
          options={textColors}
          onChange={cls => onChange(swapClass(classes, textColorSet, cls))}
        />
      </Row>

      <Row label="Align">
        <div style={{ display: 'flex', gap: 2 }}>
          {TEXT_ALIGN_OPTIONS.map(opt => (
            <button
              key={opt.value}
              data-testid={`align-${opt.value}`}
              onClick={() => onChange(swapClass(classes, TEXT_ALIGN_SET, opt.value))}
              style={{
                padding: '2px 8px',
                fontSize: 11,
                fontFamily: 'monospace',
                border: '1px solid #ddd',
                borderRadius: 3,
                cursor: 'pointer',
                backgroundColor: textAlign === opt.value ? '#1EA7FD' : '#fff',
                color: textAlign === opt.value ? '#fff' : '#333',
              }}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </Row>

      <Row label="Line">
        <Select
          testId="select-lineHeight"
          value={lineHeight}
          options={lineHeights}
          onChange={cls => onChange(replaceByPrefix(classes, ['leading-'], cls))}
        />
      </Row>

      <Row label="Tracking">
        <Select
          testId="select-tracking"
          value={tracking}
          options={trackings}
          onChange={cls => onChange(replaceByPrefix(classes, ['tracking-'], cls))}
        />
      </Row>
    </div>
  );
};
