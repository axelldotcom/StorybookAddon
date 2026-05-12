import { describe, it, expect } from 'vitest';
import { extractThemeVars, classifyThemeVars } from './classify';

describe('extractThemeVars', () => {
  it('extracts properties from a single-line @theme block', () => {
    const css = `@theme inline { --color-primary: var(--primary); --spacing-4: 1rem; }`;
    const vars = extractThemeVars(css);
    expect(vars['--color-primary']).toBe('var(--primary)');
    expect(vars['--spacing-4']).toBe('1rem');
  });

  it('extracts from multi-line @theme blocks', () => {
    const css = `@theme {\n  --color-red: #f00;\n  --font-size-sm: 0.875rem;\n}`;
    const vars = extractThemeVars(css);
    expect(vars['--color-red']).toBe('#f00');
    expect(vars['--font-size-sm']).toBe('0.875rem');
  });

  it('handles multiple @theme blocks', () => {
    const css = `@theme { --color-a: red; }\n@theme inline { --color-b: blue; }`;
    const vars = extractThemeVars(css);
    expect(vars['--color-a']).toBe('red');
    expect(vars['--color-b']).toBe('blue');
  });

  it('returns empty object when no @theme block', () => {
    expect(extractThemeVars(`body { color: red; }`)).toEqual({});
  });
});

describe('classifyThemeVars', () => {
  it('maps --color-* to all color utility prefixes', () => {
    const theme = classifyThemeVars({ '--color-primary': 'var(--primary)' });
    expect(theme.colors).toContainEqual({ className: 'text-primary', value: 'var(--primary)' });
    expect(theme.colors).toContainEqual({ className: 'bg-primary', value: 'var(--primary)' });
    expect(theme.colors).toContainEqual({ className: 'border-primary', value: 'var(--primary)' });
    expect(theme.colors).toContainEqual({ className: 'ring-primary', value: 'var(--primary)' });
  });

  it('maps --spacing-* to both Spacing and Sizing prefixes', () => {
    const theme = classifyThemeVars({ '--spacing-4': '1rem' });
    expect(theme.spacing).toContainEqual({ className: 'p-4', value: '1rem' });
    expect(theme.spacing).toContainEqual({ className: 'mx-4', value: '1rem' });
    expect(theme.spacing).toContainEqual({ className: 'gap-4', value: '1rem' });
    expect(theme.sizing).toContainEqual({ className: 'w-4', value: '1rem' });
    expect(theme.sizing).toContainEqual({ className: 'h-4', value: '1rem' });
    expect(theme.sizing).toContainEqual({ className: 'size-4', value: '1rem' });
  });

  it('maps --font-size-* to Typography as text-*', () => {
    const theme = classifyThemeVars({ '--font-size-sm': '0.875rem' });
    expect(theme.typography).toContainEqual({ className: 'text-sm', value: '0.875rem' });
  });

  it('maps --font-weight-* to Typography as font-*', () => {
    const theme = classifyThemeVars({ '--font-weight-bold': '700' });
    expect(theme.typography).toContainEqual({ className: 'font-bold', value: '700' });
  });

  it('maps --font-family-* to Typography as font-*', () => {
    const theme = classifyThemeVars({ '--font-family-sans': 'Inter, sans-serif' });
    expect(theme.typography).toContainEqual({ className: 'font-sans', value: 'Inter, sans-serif' });
  });

  it('keeps --font-family-* and --font-weight-* independent', () => {
    const theme = classifyThemeVars({
      '--font-family-sans': 'Inter, sans-serif',
      '--font-weight-bold': '700',
    });
    const classNames = theme.typography.map(c => c.className);
    expect(classNames).toContain('font-sans');
    expect(classNames).toContain('font-bold');
    // font-sans entry has font-family value, not font-weight value
    const sansCls = theme.typography.find(c => c.className === 'font-sans');
    expect(sansCls?.value).toBe('Inter, sans-serif');
    const boldCls = theme.typography.find(c => c.className === 'font-bold');
    expect(boldCls?.value).toBe('700');
  });

  it('maps --leading-* to Typography as leading-*', () => {
    const theme = classifyThemeVars({ '--leading-tight': '1.25' });
    expect(theme.typography).toContainEqual({ className: 'leading-tight', value: '1.25' });
  });

  it('maps --tracking-* to Typography as tracking-*', () => {
    const theme = classifyThemeVars({ '--tracking-wide': '0.025em' });
    expect(theme.typography).toContainEqual({ className: 'tracking-wide', value: '0.025em' });
  });

  it('maps v4 --text-* to Typography as text-*', () => {
    const theme = classifyThemeVars({ '--text-sm': '0.875rem' });
    expect(theme.typography).toContainEqual({ className: 'text-sm', value: '0.875rem' });
  });

  it('strips compound line-height from --text-* values', () => {
    const theme = classifyThemeVars({ '--text-sm': '0.875rem / 1.25rem' });
    expect(theme.typography).toContainEqual({ className: 'text-sm', value: '0.875rem' });
  });

  it('maps --radius-* to Border as rounded-*', () => {
    const theme = classifyThemeVars({ '--radius-md': '0.375rem' });
    expect(theme.border).toContainEqual({ className: 'rounded-md', value: '0.375rem' });
  });

  it('maps --border-width-* to Border as border-*', () => {
    const theme = classifyThemeVars({ '--border-width-2': '2px' });
    expect(theme.border).toContainEqual({ className: 'border-2', value: '2px' });
  });

  it('maps --opacity-* to Effects as opacity-*', () => {
    const theme = classifyThemeVars({ '--opacity-50': '0.5' });
    expect(theme.effects).toContainEqual({ className: 'opacity-50', value: '0.5' });
  });

  it('maps --shadow-* to Effects as shadow-*', () => {
    const theme = classifyThemeVars({ '--shadow-md': '0 4px 6px -1px rgb(0 0 0 / 0.1)' });
    expect(theme.effects).toContainEqual({ className: 'shadow-md', value: '0 4px 6px -1px rgb(0 0 0 / 0.1)' });
  });

  it('maps --blur-* to Effects as blur-*', () => {
    const theme = classifyThemeVars({ '--blur-sm': '4px' });
    expect(theme.effects).toContainEqual({ className: 'blur-sm', value: '4px' });
  });

  it('always includes static layout classes with empty value', () => {
    const theme = classifyThemeVars({});
    expect(theme.layout).toContainEqual({ className: 'flex', value: '' });
    expect(theme.layout).toContainEqual({ className: 'grid', value: '' });
    expect(theme.layout).toContainEqual({ className: 'items-center', value: '' });
    expect(theme.layout).toContainEqual({ className: 'justify-between', value: '' });
    expect(theme.layout).toContainEqual({ className: 'absolute', value: '' });
  });

  it('maps v4 --font-* to Typography as font-* (font family)', () => {
    const theme = classifyThemeVars({ '--font-sans': 'ui-sans-serif, system-ui, sans-serif' });
    expect(theme.typography).toContainEqual({
      className: 'font-sans',
      value: 'ui-sans-serif, system-ui, sans-serif',
    });
  });

  it('--font-* catch-all does not shadow --font-weight-*', () => {
    const theme = classifyThemeVars({
      '--font-weight-bold': '700',
      '--font-sans': 'ui-sans-serif, system-ui, sans-serif',
    });
    expect(theme.typography).toContainEqual({ className: 'font-bold', value: '700' });
    expect(theme.typography).toContainEqual({
      className: 'font-sans',
      value: 'ui-sans-serif, system-ui, sans-serif',
    });
    // font-bold must not appear twice
    const boldEntries = theme.typography.filter(c => c.className === 'font-bold');
    expect(boldEntries).toHaveLength(1);
  });

  it('ignores unrecognized CSS properties', () => {
    const theme = classifyThemeVars({ '--unknown-foo': 'bar' });
    const allClasses = [...theme.colors, ...theme.spacing, ...theme.border,
      ...theme.typography, ...theme.sizing, ...theme.effects];
    expect(allClasses.some(c => c.value === 'bar')).toBe(false);
  });

  it('generates full spacing scale from --spacing base unit', () => {
    const theme = classifyThemeVars({ '--spacing': '0.25rem' });
    expect(theme.spacing).toContainEqual({ className: 'p-4', value: '1rem' });
    expect(theme.spacing).toContainEqual({ className: 'pt-2', value: '0.5rem' });
    expect(theme.spacing).toContainEqual({ className: 'gap-8', value: '2rem' });
    expect(theme.spacing).toContainEqual({ className: 'mx-16', value: '4rem' });
    expect(theme.sizing).toContainEqual({ className: 'w-4', value: '1rem' });
    expect(theme.sizing).toContainEqual({ className: 'h-8', value: '2rem' });
    expect(theme.sizing).toContainEqual({ className: 'size-2', value: '0.5rem' });
  });

  it('includes p-0 and p-px in spacing scale', () => {
    const theme = classifyThemeVars({ '--spacing': '0.25rem' });
    expect(theme.spacing).toContainEqual({ className: 'p-0', value: '0px' });
    expect(theme.spacing).toContainEqual({ className: 'p-px', value: '1px' });
    expect(theme.spacing).toContainEqual({ className: 'gap-0', value: '0px' });
    expect(theme.spacing).toContainEqual({ className: 'gap-px', value: '1px' });
  });

  it('--spacing base does not prevent explicit --spacing-* vars from working', () => {
    const theme = classifyThemeVars({ '--spacing': '0.25rem', '--spacing-128': '32rem' });
    expect(theme.spacing).toContainEqual({ className: 'p-128', value: '32rem' });
    expect(theme.spacing).toContainEqual({ className: 'p-4', value: '1rem' });
  });

  it('falls back to calc() expression for non-rem non-px spacing base', () => {
    const theme = classifyThemeVars({ '--spacing': '1em' });
    expect(theme.spacing).toContainEqual({ className: 'p-4', value: 'calc(4 * 1em)' });
  });
});
