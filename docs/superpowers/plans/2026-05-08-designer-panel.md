# Designer Property Panel Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the Tailwind class chip editor (`ClassEditor`) with a Figma-style property panel that maps Tailwind classes to semantic controls — dropdowns, icon toggles, and color swatches — organized into Typography, Layout, Spacing, and Appearance sections.

**Architecture:** Per-section strategy — each section owns its class prefixes, parses its slice of the class string into typed values, renders its own controls, and emits an updated class string on change. A shared `classUtils.ts` handles string manipulation. `PropertyPanel` orchestrates all sections and passes unrecognized classes to `UnmappedChips`. Sections are pure React components — no Storybook channel knowledge needed.

**Tech Stack:** React 18, TypeScript, Vitest, @testing-library/react, existing `TailwindTheme` / `ResolvedClass` types from `src/types.ts`. Run tests with `npm test`. All styling via inline styles (matching existing codebase convention).

---

## File Map

| File | Status | Responsibility |
|---|---|---|
| `src/components/classUtils.ts` | Create | Pure string utilities: find, replace, extract, parseSide |
| `src/components/classUtils.test.ts` | Create | Unit tests for classUtils |
| `src/components/UnmappedChips.tsx` | Create | Chip UI for unrecognized classes |
| `src/components/sections/TypographySection.tsx` | Create | Font, size, weight, color, align, line-height, tracking controls |
| `src/components/sections/TypographySection.test.tsx` | Create | Tests for TypographySection |
| `src/components/sections/LayoutSection.tsx` | Create | Flex/grid direction, justify, align, gap controls |
| `src/components/sections/LayoutSection.test.tsx` | Create | Tests for LayoutSection |
| `src/components/sections/SpacingSection.tsx` | Create | Padding T/R/B/L and Margin T/R/B/L dropdowns |
| `src/components/sections/SpacingSection.test.tsx` | Create | Tests for SpacingSection |
| `src/components/sections/AppearanceSection.tsx` | Create | Opacity, bg color, border, border-radius controls |
| `src/components/sections/AppearanceSection.test.tsx` | Create | Tests for AppearanceSection |
| `src/components/PropertyPanel.tsx` | Create | Orchestrator — renders all sections + UnmappedChips |
| `src/components/PropertyPanel.test.tsx` | Create | Integration tests |
| `src/components/Panel.tsx` | Modify | Swap `<ClassEditor>` → `<PropertyPanel>` (one line) |
| `src/components/ClassEditor.tsx` | Delete | Replaced by PropertyPanel |
| `src/components/ClassEditor.test.tsx` | Delete | Replaced by PropertyPanel tests |

---

## Task 1: `classUtils.ts` — shared string utilities

**Files:**
- Create: `src/components/classUtils.ts`
- Create: `src/components/classUtils.test.ts`

- [ ] **Step 1: Write the failing tests**

Create `src/components/classUtils.test.ts`:

```ts
import { describe, it, expect } from 'vitest';
import { findByPrefix, replaceByPrefix, extractUnmapped, parseSide, removeClass } from './classUtils';

describe('findByPrefix', () => {
  it('returns first class matching a prefix', () => {
    expect(findByPrefix(['pt-4', 'text-sm', 'flex'], ['pt-'])).toBe('pt-4');
  });
  it('returns undefined when no prefix matches', () => {
    expect(findByPrefix(['text-sm', 'flex'], ['pt-'])).toBeUndefined();
  });
  it('matches an exact class name used as prefix', () => {
    expect(findByPrefix(['flex', 'text-sm'], ['flex'])).toBe('flex');
  });
  it('tries prefixes in order and returns first match', () => {
    expect(findByPrefix(['p-4'], ['pt-', 'p-'])).toBe('p-4');
  });
});

describe('replaceByPrefix', () => {
  it('removes matching class and appends new one', () => {
    expect(replaceByPrefix('flex pt-4 text-sm', ['pt-'], 'pt-8')).toBe('flex text-sm pt-8');
  });
  it('removes shorthand and explicit when both prefixes given', () => {
    expect(replaceByPrefix('flex p-4 pt-2 text-sm', ['p-', 'pt-'], 'pt-8')).toBe('flex text-sm pt-8');
  });
  it('removes all matching classes', () => {
    expect(replaceByPrefix('pt-4 pt-8 text-sm', ['pt-'], 'pt-2')).toBe('text-sm pt-2');
  });
  it('removes without inserting when newClass is empty string', () => {
    expect(replaceByPrefix('flex pt-4 text-sm', ['pt-'], '')).toBe('flex text-sm');
  });
  it('handles empty input string', () => {
    expect(replaceByPrefix('', ['pt-'], 'pt-4')).toBe('pt-4');
  });
});

describe('extractUnmapped', () => {
  it('returns classes not matched by any owned prefix', () => {
    expect(
      extractUnmapped('flex pt-4 hover:bg-red-500 text-sm', ['flex', 'pt-', 'text-'])
    ).toEqual(['hover:bg-red-500']);
  });
  it('returns empty array when all classes are owned', () => {
    expect(extractUnmapped('flex text-sm', ['flex', 'text-'])).toEqual([]);
  });
  it('returns all classes when ownedPrefixes is empty', () => {
    expect(extractUnmapped('flex text-sm', [])).toEqual(['flex', 'text-sm']);
  });
  it('handles empty class string', () => {
    expect(extractUnmapped('', ['flex'])).toEqual([]);
  });
});

describe('parseSide', () => {
  it('returns explicit side class when present', () => {
    expect(parseSide(['pt-8', 'text-sm'], 'pt-', 'p-')).toBe('pt-8');
  });
  it('derives explicit side class from shorthand when no explicit present', () => {
    expect(parseSide(['p-4', 'text-sm'], 'pt-', 'p-')).toBe('pt-4');
  });
  it('prefers explicit side over shorthand', () => {
    expect(parseSide(['p-4', 'pt-8'], 'pt-', 'p-')).toBe('pt-8');
  });
  it('returns undefined when neither explicit nor shorthand present', () => {
    expect(parseSide(['text-sm'], 'pt-', 'p-')).toBeUndefined();
  });
  it('works for border-radius corners', () => {
    expect(parseSide(['rounded-md'], 'rounded-tl-', 'rounded-')).toBe('rounded-tl-md');
  });
});

describe('removeClass', () => {
  it('removes an exact class', () => {
    expect(removeClass('flex text-sm pt-4', 'text-sm')).toBe('flex pt-4');
  });
  it('returns unchanged string when class not present', () => {
    expect(removeClass('flex text-sm', 'pt-4')).toBe('flex text-sm');
  });
  it('only removes exact match, not prefix matches', () => {
    expect(removeClass('text-sm text-lg', 'text-sm')).toBe('text-lg');
  });
  it('handles empty string', () => {
    expect(removeClass('', 'flex')).toBe('');
  });
});
```

- [ ] **Step 2: Run tests to confirm they fail**

```bash
npm test -- classUtils
```

Expected: FAIL — `classUtils` module not found.

- [ ] **Step 3: Implement `classUtils.ts`**

Create `src/components/classUtils.ts`:

```ts
/**
 * Returns the first class in `classes` that starts with any of `prefixes`.
 */
export function findByPrefix(classes: string[], prefixes: string[]): string | undefined {
  return classes.find(cls => prefixes.some(p => cls.startsWith(p)));
}

/**
 * Removes all classes matching any prefix in `prefixes`, then appends `newClass` if non-empty.
 */
export function replaceByPrefix(classStr: string, prefixes: string[], newClass: string): string {
  const kept = classStr.trim().split(/\s+/).filter(Boolean)
    .filter(cls => !prefixes.some(p => cls.startsWith(p)));
  return newClass ? [...kept, newClass].join(' ') : kept.join(' ');
}

/**
 * Removes a single exact class from `classStr`.
 */
export function removeClass(classStr: string, cls: string): string {
  return classStr.trim().split(/\s+/).filter(Boolean).filter(c => c !== cls).join(' ');
}

/**
 * Returns classes in `classStr` that don't start with any prefix in `ownedPrefixes`.
 */
export function extractUnmapped(classStr: string, ownedPrefixes: string[]): string[] {
  return classStr.trim().split(/\s+/).filter(Boolean)
    .filter(cls => !ownedPrefixes.some(p => cls.startsWith(p)));
}

/**
 * Returns the class for a given side, preferring an explicit side class (e.g. `pt-4`)
 * over a shorthand (e.g. `p-4`). When falling back to the shorthand, constructs the
 * explicit side class by swapping the shorthand prefix with the side prefix.
 *
 * Example: parseSide(['p-4'], 'pt-', 'p-') → 'pt-4'
 */
export function parseSide(
  classes: string[],
  sidePrefix: string,
  shorthandPrefix: string,
): string | undefined {
  const explicit = classes.find(cls => cls.startsWith(sidePrefix));
  if (explicit) return explicit;
  const shorthand = classes.find(
    cls => cls.startsWith(shorthandPrefix) && !cls.startsWith(sidePrefix),
  );
  if (shorthand) {
    const scale = shorthand.slice(shorthandPrefix.length);
    return `${sidePrefix}${scale}`;
  }
  return undefined;
}
```

- [ ] **Step 4: Run tests to confirm they pass**

```bash
npm test -- classUtils
```

Expected: all tests PASS.

- [ ] **Step 5: Commit**

```bash
git add src/components/classUtils.ts src/components/classUtils.test.ts
git commit -m "feat: add classUtils — findByPrefix, replaceByPrefix, extractUnmapped, parseSide"
```

---

## Task 2: `UnmappedChips.tsx` — fallback chip list

**Files:**
- Create: `src/components/UnmappedChips.tsx`

No test file needed — this is a presentational extraction of logic already tested in ClassEditor. Integration coverage comes from Task 7.

- [ ] **Step 1: Create `UnmappedChips.tsx`**

```tsx
import React from 'react';

interface UnmappedChipsProps {
  chips: string[];
  onRemove: (chip: string) => void;
}

const CHIP_STYLE: React.CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: 4,
  padding: '2px 8px',
  backgroundColor: '#e8f4fd',
  border: '1px solid #1EA7FD',
  borderRadius: 4,
  fontFamily: 'monospace',
  fontSize: 11,
};

const REMOVE_STYLE: React.CSSProperties = {
  background: 'none',
  border: 'none',
  cursor: 'pointer',
  color: '#999',
  fontSize: 14,
  lineHeight: 1,
  padding: 0,
};

export const UnmappedChips: React.FC<UnmappedChipsProps> = ({ chips, onRemove }) => {
  if (chips.length === 0) return null;
  return (
    <div>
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
        Other
      </div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
        {chips.map(cls => (
          <span key={cls} style={CHIP_STYLE}>
            {cls}
            <button
              data-testid={`remove-unmapped-${cls}`}
              onClick={() => onRemove(cls)}
              style={REMOVE_STYLE}
            >
              ×
            </button>
          </span>
        ))}
      </div>
    </div>
  );
};
```

- [ ] **Step 2: Commit**

```bash
git add src/components/UnmappedChips.tsx
git commit -m "feat: add UnmappedChips — chip fallback for unrecognized classes"
```

---

## Task 3: `TypographySection`

**Files:**
- Create: `src/components/sections/TypographySection.tsx`
- Create: `src/components/sections/TypographySection.test.tsx`

**Background:**
`theme.typography` contains:
- Font sizes: `text-{name}` (value is a CSS length like `0.875rem`)
- Font families: `font-{name}` (value is a font stack string, non-numeric)
- Font weights: `font-{name}` (value is a numeric string like `700`)
- Line heights: `leading-{name}`
- Letter spacing: `tracking-{name}`

`theme.colors` contains text colors with `text-` prefix (`text-red-500`, etc.).

Font family and font weight both use `font-` prefix — distinguish by whether `value` is numeric (`!isNaN(Number(value))`).
Font size and text color both use `text-` prefix — distinguish by which set the class belongs to.

`mkdir -p src/components/sections` before creating files.

- [ ] **Step 1: Create the sections directory**

```bash
mkdir -p src/components/sections
```

- [ ] **Step 2: Write the failing tests**

Create `src/components/sections/TypographySection.test.tsx`:

```tsx
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { TypographySection } from './TypographySection';
import type { TailwindTheme } from '../../types';

const theme: TailwindTheme = {
  colors: [
    { className: 'text-red-500', value: '#ef4444' },
    { className: 'text-blue-500', value: '#3b82f6' },
    { className: 'bg-red-500', value: '#ef4444' },
    { className: 'border-red-500', value: '#ef4444' },
  ],
  typography: [
    { className: 'text-sm', value: '0.875rem' },
    { className: 'text-lg', value: '1.125rem' },
    { className: 'font-sans', value: 'ui-sans-serif, system-ui' },
    { className: 'font-mono', value: 'ui-monospace' },
    { className: 'font-bold', value: '700' },
    { className: 'font-normal', value: '400' },
    { className: 'leading-tight', value: '1.25' },
    { className: 'leading-normal', value: '1.5' },
    { className: 'tracking-tight', value: '-0.025em' },
    { className: 'tracking-wide', value: '0.025em' },
  ],
  spacing: [],
  border: [],
  sizing: [],
  layout: [],
  effects: [],
};

describe('TypographySection', () => {
  it('renders the Typography section header', () => {
    render(<TypographySection classes="" theme={theme} onChange={vi.fn()} />);
    expect(screen.getByText('Typography')).toBeInTheDocument();
  });

  it('shows current font-size in the Size dropdown', () => {
    render(<TypographySection classes="text-sm flex" theme={theme} onChange={vi.fn()} />);
    const sizeSelect = screen.getByTestId('select-fontSize') as HTMLSelectElement;
    expect(sizeSelect.value).toBe('text-sm');
  });

  it('shows current text-color in the Color dropdown', () => {
    render(<TypographySection classes="text-red-500 flex" theme={theme} onChange={vi.fn()} />);
    const colorSelect = screen.getByTestId('select-textColor') as HTMLSelectElement;
    expect(colorSelect.value).toBe('text-red-500');
  });

  it('shows current font-weight in the Weight dropdown', () => {
    render(<TypographySection classes="font-bold flex" theme={theme} onChange={vi.fn()} />);
    const weightSelect = screen.getByTestId('select-fontWeight') as HTMLSelectElement;
    expect(weightSelect.value).toBe('font-bold');
  });

  it('shows current font-family in the Font dropdown', () => {
    render(<TypographySection classes="font-sans flex" theme={theme} onChange={vi.fn()} />);
    const familySelect = screen.getByTestId('select-fontFamily') as HTMLSelectElement;
    expect(familySelect.value).toBe('font-sans');
  });

  it('highlights active text-align button', () => {
    render(<TypographySection classes="text-center flex" theme={theme} onChange={vi.fn()} />);
    const centerBtn = screen.getByTestId('align-text-center');
    expect(centerBtn).toHaveStyle({ backgroundColor: '#1EA7FD' });
  });

  it('calls onChange with new font-size when dropdown changes', () => {
    const onChange = vi.fn();
    render(<TypographySection classes="text-sm font-bold flex" theme={theme} onChange={onChange} />);
    fireEvent.change(screen.getByTestId('select-fontSize'), { target: { value: 'text-lg' } });
    expect(onChange).toHaveBeenCalledWith('font-bold flex text-lg');
  });

  it('calls onChange preserving other classes when text-color changes', () => {
    const onChange = vi.fn();
    render(<TypographySection classes="text-sm text-red-500 flex" theme={theme} onChange={onChange} />);
    fireEvent.change(screen.getByTestId('select-textColor'), { target: { value: 'text-blue-500' } });
    expect(onChange).toHaveBeenCalledWith('text-sm flex text-blue-500');
  });

  it('calls onChange with text-align class when align button clicked', () => {
    const onChange = vi.fn();
    render(<TypographySection classes="text-sm" theme={theme} onChange={onChange} />);
    fireEvent.click(screen.getByTestId('align-text-right'));
    expect(onChange).toHaveBeenCalledWith('text-sm text-right');
  });

  it('calls onChange replacing old align when new align button clicked', () => {
    const onChange = vi.fn();
    render(<TypographySection classes="text-sm text-left" theme={theme} onChange={onChange} />);
    fireEvent.click(screen.getByTestId('align-text-center'));
    expect(onChange).toHaveBeenCalledWith('text-sm text-center');
  });

  it('does not remove font-weight when font-family changes', () => {
    const onChange = vi.fn();
    render(<TypographySection classes="font-sans font-bold" theme={theme} onChange={onChange} />);
    fireEvent.change(screen.getByTestId('select-fontFamily'), { target: { value: 'font-mono' } });
    expect(onChange).toHaveBeenCalledWith('font-bold font-mono');
  });

  it('does not remove font-family when font-weight changes', () => {
    const onChange = vi.fn();
    render(<TypographySection classes="font-sans font-bold" theme={theme} onChange={onChange} />);
    fireEvent.change(screen.getByTestId('select-fontWeight'), { target: { value: 'font-normal' } });
    expect(onChange).toHaveBeenCalledWith('font-sans font-normal');
  });
});
```

- [ ] **Step 3: Run tests to confirm they fail**

```bash
npm test -- TypographySection
```

Expected: FAIL — module not found.

- [ ] **Step 4: Implement `TypographySection.tsx`**

Create `src/components/sections/TypographySection.tsx`:

```tsx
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

/** Remove any class in `removeSet` from `classStr`, then append `newCls` if non-empty. */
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
```

- [ ] **Step 5: Run tests to confirm they pass**

```bash
npm test -- TypographySection
```

Expected: all tests PASS.

- [ ] **Step 6: Commit**

```bash
git add src/components/sections/TypographySection.tsx src/components/sections/TypographySection.test.tsx
git commit -m "feat: add TypographySection with font, size, weight, color, align, line-height, tracking controls"
```

---

## Task 4: `LayoutSection`

**Files:**
- Create: `src/components/sections/LayoutSection.tsx`
- Create: `src/components/sections/LayoutSection.test.tsx`

**Background:**
LayoutSection only renders when the element has `flex`, `inline-flex`, `grid`, or `inline-grid` in its classes. Direction, justify, and align use hardcoded option sets (not theme-driven). Gap uses `theme.spacing` filtered to `gap-` prefix.

- [ ] **Step 1: Write the failing tests**

Create `src/components/sections/LayoutSection.test.tsx`:

```tsx
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { LayoutSection } from './LayoutSection';
import type { TailwindTheme } from '../../types';

const theme: TailwindTheme = {
  colors: [],
  typography: [],
  border: [],
  sizing: [],
  layout: [],
  effects: [],
  spacing: [
    { className: 'gap-2', value: '0.5rem' },
    { className: 'gap-4', value: '1rem' },
    { className: 'gap-8', value: '2rem' },
  ],
};

describe('LayoutSection', () => {
  it('renders nothing when element has no flex or grid class', () => {
    const { container } = render(
      <LayoutSection classes="text-sm pt-4" theme={theme} onChange={vi.fn()} />,
    );
    expect(container.firstChild).toBeNull();
  });

  it('renders when flex is present', () => {
    render(<LayoutSection classes="flex text-sm" theme={theme} onChange={vi.fn()} />);
    expect(screen.getByText('Layout')).toBeInTheDocument();
  });

  it('renders when grid is present', () => {
    render(<LayoutSection classes="grid text-sm" theme={theme} onChange={vi.fn()} />);
    expect(screen.getByText('Layout')).toBeInTheDocument();
  });

  it('renders when inline-flex is present', () => {
    render(<LayoutSection classes="inline-flex" theme={theme} onChange={vi.fn()} />);
    expect(screen.getByText('Layout')).toBeInTheDocument();
  });

  it('highlights active direction button', () => {
    render(<LayoutSection classes="flex flex-col" theme={theme} onChange={vi.fn()} />);
    expect(screen.getByTestId('dir-flex-col')).toHaveStyle({ backgroundColor: '#1EA7FD' });
    expect(screen.getByTestId('dir-flex-row')).not.toHaveStyle({ backgroundColor: '#1EA7FD' });
  });

  it('highlights active justify button', () => {
    render(<LayoutSection classes="flex justify-center" theme={theme} onChange={vi.fn()} />);
    expect(screen.getByTestId('justify-justify-center')).toHaveStyle({ backgroundColor: '#1EA7FD' });
  });

  it('highlights active align button', () => {
    render(<LayoutSection classes="flex items-end" theme={theme} onChange={vi.fn()} />);
    expect(screen.getByTestId('align-items-end')).toHaveStyle({ backgroundColor: '#1EA7FD' });
  });

  it('shows current gap in dropdown', () => {
    render(<LayoutSection classes="flex gap-4" theme={theme} onChange={vi.fn()} />);
    const gapSelect = screen.getByTestId('select-gap') as HTMLSelectElement;
    expect(gapSelect.value).toBe('gap-4');
  });

  it('calls onChange with new direction, preserving other classes', () => {
    const onChange = vi.fn();
    render(<LayoutSection classes="flex flex-row text-sm" theme={theme} onChange={onChange} />);
    fireEvent.click(screen.getByTestId('dir-flex-col'));
    expect(onChange).toHaveBeenCalledWith('flex text-sm flex-col');
  });

  it('calls onChange with new justify, preserving other classes', () => {
    const onChange = vi.fn();
    render(<LayoutSection classes="flex justify-start" theme={theme} onChange={onChange} />);
    fireEvent.click(screen.getByTestId('justify-justify-end'));
    expect(onChange).toHaveBeenCalledWith('flex justify-end');
  });

  it('calls onChange with new gap from dropdown', () => {
    const onChange = vi.fn();
    render(<LayoutSection classes="flex gap-4" theme={theme} onChange={onChange} />);
    fireEvent.change(screen.getByTestId('select-gap'), { target: { value: 'gap-8' } });
    expect(onChange).toHaveBeenCalledWith('flex gap-8');
  });
});
```

- [ ] **Step 2: Run tests to confirm they fail**

```bash
npm test -- LayoutSection
```

Expected: FAIL — module not found.

- [ ] **Step 3: Implement `LayoutSection.tsx`**

Create `src/components/sections/LayoutSection.tsx`:

```tsx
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

  const direction = cls.find(c => DIRECTION_OPTIONS.some(o => o.value === c));
  const justify = cls.find(c => JUSTIFY_OPTIONS.some(o => o.value === c));
  const align = cls.find(c => ALIGN_OPTIONS.some(o => o.value === c));
  const gap = cls.find(c => c.startsWith('gap-'));

  const DIRECTION_VALUES = new Set(DIRECTION_OPTIONS.map(o => o.value));
  const JUSTIFY_VALUES = new Set(JUSTIFY_OPTIONS.map(o => o.value));
  const ALIGN_VALUES = new Set(ALIGN_OPTIONS.map(o => o.value));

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
```

- [ ] **Step 4: Run tests to confirm they pass**

```bash
npm test -- LayoutSection
```

Expected: all tests PASS.

- [ ] **Step 5: Commit**

```bash
git add src/components/sections/LayoutSection.tsx src/components/sections/LayoutSection.test.tsx
git commit -m "feat: add LayoutSection with flex/grid direction, justify, align, gap controls"
```

---

## Task 5: `SpacingSection`

**Files:**
- Create: `src/components/sections/SpacingSection.tsx`
- Create: `src/components/sections/SpacingSection.test.tsx`

**Background:**
Spacing dropdowns use `theme.spacing` filtered by each side prefix. When any side changes, all four sides are written out explicitly — this decomposes any shorthand (e.g. `p-4` becomes `pt-4 pr-4 pb-4 pl-4` on first edit). `parseSide` from classUtils handles shorthand fallback when reading current values.

- [ ] **Step 1: Write the failing tests**

Create `src/components/sections/SpacingSection.test.tsx`:

```tsx
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { SpacingSection } from './SpacingSection';
import type { TailwindTheme } from '../../types';

const theme: TailwindTheme = {
  colors: [],
  typography: [],
  border: [],
  sizing: [],
  layout: [],
  effects: [],
  spacing: [
    { className: 'p-4', value: '1rem' },
    { className: 'pt-4', value: '1rem' },
    { className: 'pr-4', value: '1rem' },
    { className: 'pb-4', value: '1rem' },
    { className: 'pl-4', value: '1rem' },
    { className: 'pt-8', value: '2rem' },
    { className: 'pr-8', value: '2rem' },
    { className: 'pb-8', value: '2rem' },
    { className: 'pl-8', value: '2rem' },
    { className: 'mt-4', value: '1rem' },
    { className: 'mr-4', value: '1rem' },
    { className: 'mb-4', value: '1rem' },
    { className: 'ml-4', value: '1rem' },
    { className: 'mt-8', value: '2rem' },
    { className: 'mr-8', value: '2rem' },
    { className: 'mb-8', value: '2rem' },
    { className: 'ml-8', value: '2rem' },
  ],
};

describe('SpacingSection', () => {
  it('renders Padding and Margin section headers', () => {
    render(<SpacingSection classes="" theme={theme} onChange={vi.fn()} />);
    expect(screen.getByText('Padding')).toBeInTheDocument();
    expect(screen.getByText('Margin')).toBeInTheDocument();
  });

  it('shows current padding-top from explicit class', () => {
    render(<SpacingSection classes="pt-4 text-sm" theme={theme} onChange={vi.fn()} />);
    const select = screen.getByTestId('select-pt') as HTMLSelectElement;
    expect(select.value).toBe('pt-4');
  });

  it('shows padding-top derived from shorthand p-4', () => {
    render(<SpacingSection classes="p-4 text-sm" theme={theme} onChange={vi.fn()} />);
    const select = screen.getByTestId('select-pt') as HTMLSelectElement;
    expect(select.value).toBe('pt-4');
  });

  it('shows current margin-top from explicit class', () => {
    render(<SpacingSection classes="mt-8" theme={theme} onChange={vi.fn()} />);
    const select = screen.getByTestId('select-mt') as HTMLSelectElement;
    expect(select.value).toBe('mt-8');
  });

  it('calls onChange with explicit sides when padding-top changes from explicit', () => {
    const onChange = vi.fn();
    render(<SpacingSection classes="pt-4 pr-4 pb-4 pl-4 flex" theme={theme} onChange={onChange} />);
    fireEvent.change(screen.getByTestId('select-pt'), { target: { value: 'pt-8' } });
    const result = onChange.mock.calls[0][0] as string;
    expect(result).toContain('pt-8');
    expect(result).toContain('pr-4');
    expect(result).toContain('pb-4');
    expect(result).toContain('pl-4');
    expect(result).toContain('flex');
    expect(result).not.toContain('p-4');
  });

  it('decomposes shorthand p-4 when one side changes', () => {
    const onChange = vi.fn();
    render(<SpacingSection classes="p-4 flex" theme={theme} onChange={onChange} />);
    fireEvent.change(screen.getByTestId('select-pt'), { target: { value: 'pt-8' } });
    const result = onChange.mock.calls[0][0] as string;
    expect(result).toContain('pt-8');
    expect(result).toContain('pr-4');
    expect(result).toContain('pb-4');
    expect(result).toContain('pl-4');
    expect(result).not.toContain('p-4');
    expect(result).toContain('flex');
  });

  it('calls onChange with new margin-top, preserving other classes', () => {
    const onChange = vi.fn();
    render(<SpacingSection classes="mt-4 text-sm" theme={theme} onChange={onChange} />);
    fireEvent.change(screen.getByTestId('select-mt'), { target: { value: 'mt-8' } });
    const result = onChange.mock.calls[0][0] as string;
    expect(result).toContain('mt-8');
    expect(result).toContain('text-sm');
    expect(result).not.toContain('mt-4');
  });
});
```

- [ ] **Step 2: Run tests to confirm they fail**

```bash
npm test -- SpacingSection
```

Expected: FAIL — module not found.

- [ ] **Step 3: Implement `SpacingSection.tsx`**

Create `src/components/sections/SpacingSection.tsx`:

```tsx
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

const SIDE_LABEL: Record<string, string> = { pt: 'T', pr: 'R', pb: 'B', pl: 'L', mt: 'T', mr: 'R', mb: 'B', ml: 'L' };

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

/**
 * Rebuilds the class string with all four explicit side classes for a given kind (padding/margin).
 * Decomposes any shorthand (p-4 / m-4) into explicit sides.
 */
function updateSide(
  classStr: string,
  kind: 'p' | 'm',
  changedSide: string,
  newSideClass: string,
): string {
  const cls = classStr.trim().split(/\s+/).filter(Boolean);
  const sides = kind === 'p' ? PADDING_SIDES : MARGIN_SIDES;

  // Derive current value for each side (explicit or shorthand-derived)
  const sideValues: Record<string, string | undefined> = {};
  for (const side of sides) {
    sideValues[side] = parseSide(cls, `${side}-`, `${kind}-`);
  }

  // Apply the change
  sideValues[changedSide] = newSideClass || undefined;

  // Remove all current padding/margin classes (incl. shorthand)
  const allPrefixes = kind === 'p'
    ? ['p-', 'px-', 'py-', 'pt-', 'pr-', 'pb-', 'pl-']
    : ['m-', 'mx-', 'my-', 'mt-', 'mr-', 'mb-', 'ml-'];
  let updated = replaceByPrefix(classStr, allPrefixes, '');

  // Add back explicit sides (in order)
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
```

- [ ] **Step 4: Run tests to confirm they pass**

```bash
npm test -- SpacingSection
```

Expected: all tests PASS.

- [ ] **Step 5: Commit**

```bash
git add src/components/sections/SpacingSection.tsx src/components/sections/SpacingSection.test.tsx
git commit -m "feat: add SpacingSection with padding and margin T/R/B/L dropdowns and shorthand decomposition"
```

---

## Task 6: `AppearanceSection`

**Files:**
- Create: `src/components/sections/AppearanceSection.tsx`
- Create: `src/components/sections/AppearanceSection.test.tsx`

**Background:**
- **Opacity**: `theme.effects` filtered to `opacity-` prefix.
- **Bg color**: `theme.colors` filtered to `bg-` prefix.
- **Border color**: `theme.colors` filtered to `border-` prefix.
- **Border width**: `theme.border` filtered to `border-` prefix (from `--border-width-*` vars, e.g. `border-2`). Direction-specific classes use `border-t-{scale}` pattern — scale derived by stripping `border-` from the option (e.g. `border-2` → scale `2` → side class `border-t-2`).
- **Border radius corners**: `theme.border` filtered to `rounded-` prefix and matching `/^rounded-\w+$/` (no corner suffix, e.g. `rounded-md`). Corner classes use `rounded-{corner}-{scale}` — scale derived by stripping `rounded-` (e.g. `rounded-md` → scale `md` → corner class `rounded-tl-md`). `parseSide` handles shorthand fallback.

- [ ] **Step 1: Write the failing tests**

Create `src/components/sections/AppearanceSection.test.tsx`:

```tsx
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { AppearanceSection } from './AppearanceSection';
import type { TailwindTheme } from '../../types';

const theme: TailwindTheme = {
  typography: [],
  spacing: [],
  sizing: [],
  layout: [],
  colors: [
    { className: 'bg-red-500', value: '#ef4444' },
    { className: 'bg-blue-500', value: '#3b82f6' },
    { className: 'border-red-500', value: '#ef4444' },
    { className: 'border-blue-500', value: '#3b82f6' },
    { className: 'text-red-500', value: '#ef4444' },
  ],
  effects: [
    { className: 'opacity-0', value: '0' },
    { className: 'opacity-50', value: '0.5' },
    { className: 'opacity-100', value: '1' },
  ],
  border: [
    { className: 'rounded-sm', value: '0.125rem' },
    { className: 'rounded-md', value: '0.375rem' },
    { className: 'rounded-lg', value: '0.5rem' },
    { className: 'border-0', value: '0px' },
    { className: 'border-2', value: '2px' },
    { className: 'border-4', value: '4px' },
  ],
};

describe('AppearanceSection', () => {
  it('renders Appearance section headers', () => {
    render(<AppearanceSection classes="" theme={theme} onChange={vi.fn()} />);
    expect(screen.getByText('Appearance')).toBeInTheDocument();
  });

  it('shows current opacity in dropdown', () => {
    render(<AppearanceSection classes="opacity-50 flex" theme={theme} onChange={vi.fn()} />);
    const select = screen.getByTestId('select-opacity') as HTMLSelectElement;
    expect(select.value).toBe('opacity-50');
  });

  it('shows current bg-color in dropdown', () => {
    render(<AppearanceSection classes="bg-red-500 flex" theme={theme} onChange={vi.fn()} />);
    const select = screen.getByTestId('select-bgColor') as HTMLSelectElement;
    expect(select.value).toBe('bg-red-500');
  });

  it('shows current border-color in dropdown', () => {
    render(<AppearanceSection classes="border-red-500 flex" theme={theme} onChange={vi.fn()} />);
    const select = screen.getByTestId('select-borderColor') as HTMLSelectElement;
    expect(select.value).toBe('border-red-500');
  });

  it('shows current border-top width from explicit class', () => {
    render(<AppearanceSection classes="border-t-2 flex" theme={theme} onChange={vi.fn()} />);
    const select = screen.getByTestId('select-border-t') as HTMLSelectElement;
    expect(select.value).toBe('border-t-2');
  });

  it('shows border-top width derived from shorthand border-2', () => {
    render(<AppearanceSection classes="border-2 flex" theme={theme} onChange={vi.fn()} />);
    const select = screen.getByTestId('select-border-t') as HTMLSelectElement;
    expect(select.value).toBe('border-t-2');
  });

  it('shows current rounded-tl from explicit class', () => {
    render(<AppearanceSection classes="rounded-tl-md flex" theme={theme} onChange={vi.fn()} />);
    const select = screen.getByTestId('select-rounded-tl') as HTMLSelectElement;
    expect(select.value).toBe('rounded-tl-md');
  });

  it('shows rounded-tl derived from shorthand rounded-md', () => {
    render(<AppearanceSection classes="rounded-md flex" theme={theme} onChange={vi.fn()} />);
    const select = screen.getByTestId('select-rounded-tl') as HTMLSelectElement;
    expect(select.value).toBe('rounded-tl-md');
  });

  it('calls onChange with new opacity', () => {
    const onChange = vi.fn();
    render(<AppearanceSection classes="opacity-50 flex" theme={theme} onChange={onChange} />);
    fireEvent.change(screen.getByTestId('select-opacity'), { target: { value: 'opacity-100' } });
    expect(onChange).toHaveBeenCalledWith('flex opacity-100');
  });

  it('calls onChange with new bg-color, preserving other classes', () => {
    const onChange = vi.fn();
    render(<AppearanceSection classes="bg-red-500 opacity-50 flex" theme={theme} onChange={onChange} />);
    fireEvent.change(screen.getByTestId('select-bgColor'), { target: { value: 'bg-blue-500' } });
    expect(onChange).toHaveBeenCalledWith('opacity-50 flex bg-blue-500');
  });

  it('decomposes border shorthand when one border-side changes', () => {
    const onChange = vi.fn();
    render(<AppearanceSection classes="border-2 flex" theme={theme} onChange={onChange} />);
    fireEvent.change(screen.getByTestId('select-border-t'), { target: { value: 'border-t-4' } });
    const result = onChange.mock.calls[0][0] as string;
    expect(result).toContain('border-t-4');
    expect(result).toContain('border-r-2');
    expect(result).toContain('border-b-2');
    expect(result).toContain('border-l-2');
    expect(result).not.toContain('border-2');
  });

  it('decomposes rounded shorthand when one corner changes', () => {
    const onChange = vi.fn();
    render(<AppearanceSection classes="rounded-md flex" theme={theme} onChange={onChange} />);
    fireEvent.change(screen.getByTestId('select-rounded-tl'), { target: { value: 'rounded-tl-lg' } });
    const result = onChange.mock.calls[0][0] as string;
    expect(result).toContain('rounded-tl-lg');
    expect(result).toContain('rounded-tr-md');
    expect(result).toContain('rounded-br-md');
    expect(result).toContain('rounded-bl-md');
    expect(result).not.toContain('rounded-md');
  });
});
```

- [ ] **Step 2: Run tests to confirm they fail**

```bash
npm test -- AppearanceSection
```

Expected: FAIL — module not found.

- [ ] **Step 3: Implement `AppearanceSection.tsx`**

Create `src/components/sections/AppearanceSection.tsx`:

```tsx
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

/**
 * Rebuilds all four border-direction classes, decomposing any shorthand.
 * `borderWidthOptions` are the base classes like `border-2`, `border-4`.
 * Side classes are constructed as `border-t-2`, `border-r-4`, etc.
 */
function updateBorderSide(
  classStr: string,
  changedSide: BorderSide,
  newSideClass: string,
  borderWidthOptions: ResolvedClass[],
): string {
  const cls = classStr.trim().split(/\s+/).filter(Boolean);

  // Map option className (e.g. 'border-2') to side class (e.g. 'border-t-2')
  const toSideClass = (side: BorderSide, optCls: string) => {
    const scale = optCls.slice('border-'.length); // e.g. '2'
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
      // Try explicit side class first, then derive from shorthand
      const explicit = cls.find(c => c.startsWith(`${side}-`));
      if (explicit) {
        sideValues[side] = explicit;
      } else {
        // Shorthand: a border-width option class (e.g. 'border-2') — no direction suffix
        const shorthand = cls.find(c =>
          borderWidthOptions.some(opt => opt.className === c),
        );
        if (shorthand) {
          sideValues[side] = toSideClass(side, shorthand);
        }
      }
    }
  }

  // Remove all border-width related classes (shorthand + all sides)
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

/**
 * Rebuilds all four border-radius corner classes, decomposing any shorthand.
 */
function updateRadiusCorner(
  classStr: string,
  changedCorner: RadiusCorner,
  newCornerClass: string,
  radiusOptions: ResolvedClass[],
): string {
  const cls = classStr.trim().split(/\s+/).filter(Boolean);

  const toCornerClass = (corner: RadiusCorner, optCls: string) => {
    const scale = optCls.slice('rounded-'.length); // e.g. 'md'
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
        // Shorthand: a simple rounded-{x} (not a corner-specific class)
        const shorthand = cls.find(c =>
          radiusOptions.some(opt => opt.className === c),
        );
        if (shorthand) {
          cornerValues[corner] = toCornerClass(corner, shorthand);
        }
      }
    }
  }

  // Remove all rounded classes (shorthand + corners)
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
  // Border widths: border-{x} entries (not rounded-*)
  const borderWidthOptions = theme.border.filter(
    c => c.className.startsWith('border-') && !c.className.startsWith('rounded-'),
  );
  // Radius shorthand options: rounded-{x} with no corner suffix
  const radiusOptions = theme.border.filter(c => /^rounded-\w+$/.test(c.className));

  const opacity = cls.find(c => c.startsWith('opacity-'));
  const bgColor = cls.find(c => c.startsWith('bg-'));
  const borderColor = cls.find(c =>
    borderColorOptions.some(opt => opt.className === c),
  );

  // Border side values: explicit side class first, then derived from border-width shorthand.
  // Cannot use parseSide here — 'border-red-500' also starts with 'border-', so we must
  // check only against known borderWidthOptions to identify the shorthand.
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
      } else {
        borderSideValues[side] = undefined;
      }
    }
  }

  // Radius corner values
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

  // Build side-specific option lists for border width (e.g. 'border-t-2')
  const borderSideOptions = (side: BorderSide): ResolvedClass[] =>
    borderWidthOptions.map(opt => ({
      className: `${side}-${opt.className.slice('border-'.length)}`,
      value: opt.value,
    }));

  // Build corner-specific option lists for radius (e.g. 'rounded-tl-md')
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
            onChange={newCls =>
              onChange(updateBorderSide(classes, side, newCls, borderWidthOptions))
            }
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
            onChange={newCls =>
              onChange(updateRadiusCorner(classes, corner, newCls, radiusOptions))
            }
          />
        ))}
      </div>
    </div>
  );
};
```

- [ ] **Step 4: Run tests to confirm they pass**

```bash
npm test -- AppearanceSection
```

Expected: all tests PASS.

- [ ] **Step 5: Commit**

```bash
git add src/components/sections/AppearanceSection.tsx src/components/sections/AppearanceSection.test.tsx
git commit -m "feat: add AppearanceSection with opacity, bg color, border, and border-radius controls"
```

---

## Task 7: `PropertyPanel`

**Files:**
- Create: `src/components/PropertyPanel.tsx`
- Create: `src/components/PropertyPanel.test.tsx`

**Background:**
`PropertyPanel` replaces `ClassEditor` with the same props interface. It computes unmapped classes using `OWNED_PREFIXES` and passes them to `UnmappedChips`. When `theme` is null, it renders only `UnmappedChips` with all classes (matching existing no-theme fallback behavior).

- [ ] **Step 1: Write the failing tests**

Create `src/components/PropertyPanel.test.tsx`:

```tsx
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { PropertyPanel } from './PropertyPanel';
import type { TailwindTheme } from '../types';

const theme: TailwindTheme = {
  colors: [
    { className: 'text-red-500', value: '#ef4444' },
    { className: 'bg-blue-500', value: '#3b82f6' },
    { className: 'border-red-500', value: '#ef4444' },
  ],
  typography: [
    { className: 'text-sm', value: '0.875rem' },
    { className: 'font-bold', value: '700' },
    { className: 'leading-tight', value: '1.25' },
    { className: 'tracking-wide', value: '0.025em' },
  ],
  spacing: [
    { className: 'pt-4', value: '1rem' },
    { className: 'pr-4', value: '1rem' },
    { className: 'pb-4', value: '1rem' },
    { className: 'pl-4', value: '1rem' },
    { className: 'gap-4', value: '1rem' },
  ],
  border: [
    { className: 'rounded-md', value: '0.375rem' },
    { className: 'border-2', value: '2px' },
  ],
  sizing: [],
  layout: [
    { className: 'flex', value: '' },
  ],
  effects: [
    { className: 'opacity-50', value: '0.5' },
  ],
};

describe('PropertyPanel', () => {
  it('renders all four section headers when theme provided', () => {
    render(<PropertyPanel classes="flex text-sm pt-4 opacity-50" theme={theme} onChange={vi.fn()} />);
    expect(screen.getByText('Typography')).toBeInTheDocument();
    expect(screen.getByText('Layout')).toBeInTheDocument();
    expect(screen.getByText('Padding')).toBeInTheDocument();
    expect(screen.getByText('Appearance')).toBeInTheDocument();
  });

  it('renders unrecognized classes in UnmappedChips', () => {
    render(
      <PropertyPanel classes="flex text-sm hover:bg-red-500 md:pt-4" theme={theme} onChange={vi.fn()} />,
    );
    expect(screen.getByText('hover:bg-red-500')).toBeInTheDocument();
    expect(screen.getByText('md:pt-4')).toBeInTheDocument();
  });

  it('does not render recognized classes in UnmappedChips', () => {
    render(
      <PropertyPanel classes="flex text-sm hover:bg-red-500" theme={theme} onChange={vi.fn()} />,
    );
    expect(screen.queryByText('flex')).not.toBeInTheDocument();
    expect(screen.queryByText('text-sm')).not.toBeInTheDocument();
  });

  it('removes unmapped chip and calls onChange', () => {
    const onChange = vi.fn();
    render(
      <PropertyPanel classes="flex hover:bg-red-500" theme={theme} onChange={onChange} />,
    );
    fireEvent.click(screen.getByTestId('remove-unmapped-hover:bg-red-500'));
    expect(onChange).toHaveBeenCalledWith('flex');
  });

  it('renders flat chip list for all classes when theme is null', () => {
    render(<PropertyPanel classes="flex text-sm hover:bg-red-500" theme={null} onChange={vi.fn()} />);
    expect(screen.getByText('flex')).toBeInTheDocument();
    expect(screen.getByText('text-sm')).toBeInTheDocument();
    expect(screen.getByText('hover:bg-red-500')).toBeInTheDocument();
    expect(screen.queryByText('Typography')).not.toBeInTheDocument();
  });

  it('does not render LayoutSection when no flex/grid class', () => {
    render(<PropertyPanel classes="text-sm pt-4" theme={theme} onChange={vi.fn()} />);
    expect(screen.queryByText('Layout')).not.toBeInTheDocument();
  });

  it('propagates onChange from a section correctly', () => {
    const onChange = vi.fn();
    render(<PropertyPanel classes="flex opacity-50 text-sm" theme={theme} onChange={onChange} />);
    fireEvent.change(screen.getByTestId('select-opacity'), { target: { value: 'opacity-100' } });
    // Check opacity class updated, other classes preserved
    const result = onChange.mock.calls[0][0] as string;
    expect(result).toContain('opacity-100');
    expect(result).toContain('flex');
    expect(result).toContain('text-sm');
    expect(result).not.toContain('opacity-50');
  });
});
```

- [ ] **Step 2: Run tests to confirm they fail**

```bash
npm test -- PropertyPanel
```

Expected: FAIL — module not found.

- [ ] **Step 3: Implement `PropertyPanel.tsx`**

Create `src/components/PropertyPanel.tsx`:

```tsx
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

/**
 * All class prefixes claimed by the four sections.
 * Classes not matching any prefix are passed to UnmappedChips.
 */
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
    // No theme: render all classes as flat chip list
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

  const handleRemoveUnmapped = (chip: string) => {
    onChange(removeClass(classes, chip));
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
      <TypographySection classes={classes} theme={theme} onChange={onChange} />
      <LayoutSection classes={classes} theme={theme} onChange={onChange} />
      <SpacingSection classes={classes} theme={theme} onChange={onChange} />
      <AppearanceSection classes={classes} theme={theme} onChange={onChange} />
      <UnmappedChips chips={unmapped} onRemove={handleRemoveUnmapped} />
    </div>
  );
};
```

- [ ] **Step 4: Run tests to confirm they pass**

```bash
npm test -- PropertyPanel
```

Expected: all tests PASS.

- [ ] **Step 5: Run full test suite to confirm no regressions**

```bash
npm test
```

Expected: all tests PASS.

- [ ] **Step 6: Commit**

```bash
git add src/components/PropertyPanel.tsx src/components/PropertyPanel.test.tsx src/components/UnmappedChips.tsx
git commit -m "feat: add PropertyPanel — orchestrates TypographySection, LayoutSection, SpacingSection, AppearanceSection"
```

---

## Task 8: Wire `PropertyPanel` into `Panel.tsx` and delete `ClassEditor`

**Files:**
- Modify: `src/components/Panel.tsx`
- Delete: `src/components/ClassEditor.tsx`
- Delete: `src/components/ClassEditor.test.tsx`

- [ ] **Step 1: Update the import in `Panel.tsx`**

In `src/components/Panel.tsx`, line 7, change:

```ts
import { ClassEditor } from './ClassEditor.js';
```

to:

```ts
import { PropertyPanel } from './PropertyPanel.js';
```

- [ ] **Step 2: Replace the `<ClassEditor>` usage in `Panel.tsx`**

In `src/components/Panel.tsx`, find the JSX block (around line 95):

```tsx
<ClassEditor
  classes={editedClasses}
  theme={theme}
  onChange={handleClassChange}
/>
```

Replace with:

```tsx
<PropertyPanel
  classes={editedClasses}
  theme={theme}
  onChange={handleClassChange}
/>
```

- [ ] **Step 3: Run full test suite**

```bash
npm test
```

Expected: all tests PASS. `ClassEditor` tests will now fail because the file still exists — that's expected, continue.

- [ ] **Step 4: Delete `ClassEditor.tsx` and `ClassEditor.test.tsx`**

```bash
rm src/components/ClassEditor.tsx src/components/ClassEditor.test.tsx
```

- [ ] **Step 5: Run full test suite again**

```bash
npm test
```

Expected: all tests PASS with no errors.

- [ ] **Step 6: Commit**

```bash
git add -A
git commit -m "feat: replace ClassEditor with PropertyPanel — Figma-style designer property panel"
```

---

## Done

All eight tasks complete. `PropertyPanel` replaces `ClassEditor` in the addon panel. Tailwind classes are now shown as semantic controls — dropdowns with scale+value, icon toggles for alignment and flex direction, color swatches, and a fallback chip list for unrecognized classes. Run `npm test` to verify the full suite.
