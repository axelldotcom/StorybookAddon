import type { TailwindTheme } from './types.js';

export function extractThemeVars(css: string): Record<string, string> {
  const vars: Record<string, string> = {};
  const themeBlocks = [...css.matchAll(/@theme[^{]*\{([^}]+)\}/g)];
  for (const block of themeBlocks) {
    const content = block[1] ?? '';
    const props = [...content.matchAll(/\s*(--[\w-]+)\s*:\s*([^;]+);/g)];
    for (const [, prop, val] of props) {
      if (prop && val) vars[prop] = val.trim();
    }
  }
  return vars;
}

const COLOR_PREFIXES = [
  'text-', 'bg-', 'border-', 'ring-', 'accent-', 'caret-', 'fill-', 'stroke-',
] as const;

const SPACING_PREFIXES = [
  'p-', 'px-', 'py-', 'pt-', 'pb-', 'pl-', 'pr-',
  'm-', 'mx-', 'my-', 'mt-', 'mb-', 'ml-', 'mr-',
  'gap-', 'space-x-', 'space-y-',
] as const;

const SIZING_PREFIXES = [
  'w-', 'h-', 'min-w-', 'max-w-', 'min-h-', 'max-h-', 'size-',
] as const;

const SPACING_SCALE = [
  '0', 'px', '0.5', '1', '1.5', '2', '2.5', '3', '3.5', '4',
  '5', '6', '7', '8', '9', '10', '11', '12', '14', '16', '20',
  '24', '28', '32', '36', '40', '44', '48', '52', '56', '60',
  '64', '72', '80', '96',
] as const;

function computeSpacingValue(step: string, base: string): string {
  if (step === '0') return '0px';
  if (step === 'px') return '1px';
  const n = parseFloat(step);
  if (!isNaN(n)) {
    const remMatch = base.match(/^([\d.]+)rem$/);
    if (remMatch) return `${n * parseFloat(remMatch[1])}rem`;
    const pxMatch = base.match(/^([\d.]+)px$/);
    if (pxMatch) return `${n * parseFloat(pxMatch[1])}px`;
  }
  return `calc(${step} * ${base})`;
}

function generateSpacingScale(theme: TailwindTheme, base: string): void {
  for (const step of SPACING_SCALE) {
    const value = computeSpacingValue(step, base);
    for (const prefix of SPACING_PREFIXES) {
      theme.spacing.push({ className: `${prefix}${step}`, value });
    }
    for (const prefix of SIZING_PREFIXES) {
      theme.sizing.push({ className: `${prefix}${step}`, value });
    }
  }
}

const LAYOUT_CLASSES = [
  'flex', 'flex-row', 'flex-col', 'flex-wrap', 'flex-nowrap',
  'flex-1', 'flex-auto', 'flex-none',
  'grid', 'block', 'inline-block', 'inline', 'inline-flex', 'inline-grid',
  'hidden', 'contents', 'flow-root',
  'items-start', 'items-center', 'items-end', 'items-stretch', 'items-baseline',
  'justify-start', 'justify-center', 'justify-end',
  'justify-between', 'justify-around', 'justify-evenly',
  'self-auto', 'self-start', 'self-center', 'self-end', 'self-stretch', 'self-baseline',
  'place-items-start', 'place-items-center', 'place-items-end', 'place-items-stretch',
  'overflow-auto', 'overflow-hidden', 'overflow-scroll',
  'overflow-x-auto', 'overflow-y-auto', 'overflow-x-hidden', 'overflow-y-hidden',
  'static', 'fixed', 'absolute', 'relative', 'sticky',
  'col-span-1', 'col-span-2', 'col-span-3', 'col-span-4', 'col-span-full',
  'row-span-1', 'row-span-2', 'row-span-3', 'row-span-4',
  'order-first', 'order-last', 'order-none',
  'grow', 'grow-0', 'shrink', 'shrink-0',
] as const;

export function classifyThemeVars(vars: Record<string, string>): TailwindTheme {
  const theme: TailwindTheme = {
    colors: [], spacing: [], border: [],
    typography: [], sizing: [], layout: [], effects: [],
  };

  for (const [prop, value] of Object.entries(vars)) {
    if (prop.startsWith('--color-')) {
      const name = prop.slice('--color-'.length);
      for (const prefix of COLOR_PREFIXES) {
        theme.colors.push({ className: `${prefix}${name}`, value });
      }
    } else if (prop === '--spacing') {
      generateSpacingScale(theme, value);
    } else if (prop.startsWith('--spacing-')) {
      const name = prop.slice('--spacing-'.length);
      for (const prefix of SPACING_PREFIXES) {
        theme.spacing.push({ className: `${prefix}${name}`, value });
      }
      for (const prefix of SIZING_PREFIXES) {
        theme.sizing.push({ className: `${prefix}${name}`, value });
      }
    } else if (prop.startsWith('--font-size-')) {
      theme.typography.push({ className: `text-${prop.slice('--font-size-'.length)}`, value });
    } else if (prop.startsWith('--font-weight-')) {
      theme.typography.push({ className: `font-${prop.slice('--font-weight-'.length)}`, value });
    } else if (prop.startsWith('--font-family-')) {
      theme.typography.push({ className: `font-${prop.slice('--font-family-'.length)}`, value });
    } else if (prop.startsWith('--font-')) {
      theme.typography.push({ className: `font-${prop.slice('--font-'.length)}`, value });
    } else if (prop.startsWith('--leading-')) {
      theme.typography.push({ className: `leading-${prop.slice('--leading-'.length)}`, value });
    } else if (prop.startsWith('--tracking-')) {
      theme.typography.push({ className: `tracking-${prop.slice('--tracking-'.length)}`, value });
    } else if (prop.startsWith('--text-')) {
      const sizeValue = value.split('/')[0].trim();
      theme.typography.push({ className: `text-${prop.slice('--text-'.length)}`, value: sizeValue });
    } else if (prop.startsWith('--radius-')) {
      theme.border.push({ className: `rounded-${prop.slice('--radius-'.length)}`, value });
    } else if (prop.startsWith('--border-width-')) {
      theme.border.push({ className: `border-${prop.slice('--border-width-'.length)}`, value });
    } else if (prop.startsWith('--opacity-')) {
      theme.effects.push({ className: `opacity-${prop.slice('--opacity-'.length)}`, value });
    } else if (prop.startsWith('--shadow-')) {
      theme.effects.push({ className: `shadow-${prop.slice('--shadow-'.length)}`, value });
    } else if (prop.startsWith('--blur-')) {
      theme.effects.push({ className: `blur-${prop.slice('--blur-'.length)}`, value });
    }
  }

  theme.layout = LAYOUT_CLASSES.map(cls => ({ className: cls, value: '' }));
  return theme;
}
