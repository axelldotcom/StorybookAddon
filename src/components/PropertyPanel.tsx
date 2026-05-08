import React from 'react';
import type { TailwindTheme } from '../types.js';
import { extractUnmapped, removeClass } from './classUtils.js';
import { UnmappedChips } from './UnmappedChips.js';
import { TypographySection } from './sections/TypographySection.js';
import { LayoutSection } from './sections/LayoutSection.js';
import { SpacingSection } from './sections/SpacingSection.js';
import { AppearanceSection } from './sections/AppearanceSection.js';

interface PropertyPanelProps {
  classes: string;
  theme: TailwindTheme | null;
  onChange: (classes: string) => void;
}

const OWNED_PREFIXES = [
  // Typography
  'text-', 'font-', 'leading-', 'tracking-',
  // Layout
  'flex', 'flex-', 'inline-flex', 'grid', 'grid-', 'inline-grid',
  'justify-', 'items-', 'gap-',
  // Spacing
  'p-', 'px-', 'py-', 'pt-', 'pr-', 'pb-', 'pl-',
  'm-', 'mx-', 'my-', 'mt-', 'mr-', 'mb-', 'ml-',
  // Appearance
  'opacity-', 'bg-', 'border', 'rounded',
];

export const PropertyPanel: React.FC<PropertyPanelProps> = ({ classes, theme, onChange }) => {
  if (!theme) {
    const chips = classes.trim().split(/\s+/).filter(Boolean);
    return (
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, padding: '8px 0' }}>
        {chips.map(cls => (
          <span
            key={cls}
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
            }}
          >
            {cls}
            <button
              onClick={() => onChange(removeClass(classes, cls))}
              style={{
                background: 'none',
                border: 'none',
                cursor: 'pointer',
                color: '#999',
                fontSize: 14,
                lineHeight: 1,
                padding: 0,
              }}
            >
              ×
            </button>
          </span>
        ))}
      </div>
    );
  }

  const unmapped = extractUnmapped(classes, OWNED_PREFIXES);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
      <TypographySection classes={classes} theme={theme} onChange={onChange} />
      <LayoutSection classes={classes} theme={theme} onChange={onChange} />
      <SpacingSection classes={classes} theme={theme} onChange={onChange} />
      <AppearanceSection classes={classes} theme={theme} onChange={onChange} />
      <UnmappedChips chips={unmapped} onRemove={chip => onChange(removeClass(classes, chip))} />
    </div>
  );
};
