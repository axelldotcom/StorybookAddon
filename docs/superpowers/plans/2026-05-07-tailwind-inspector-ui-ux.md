# Tailwind Inspector UI/UX Redesign — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the flat chip-based class editor with grouped, collapsible sections driven by the project's Tailwind v4 CSS config, add per-category autocomplete with color swatches, and fix button readability.

**Architecture:** A new `viteFinal` export in `preset.ts` reads the project's CSS file, extracts `@theme` custom properties via `classify.ts`, serializes the result as a virtual Vite module (`virtual:tailwind-inspector-theme`), and injects it into the preview bundle as a Storybook parameter. The Panel reads the parameter and passes it to a rebuilt `ClassEditor` that renders collapsible groups; each chip opens a `Combobox` filtered to that group's candidates.

**Tech Stack:** TypeScript, React 18, Vitest 4, @testing-library/react, jsdom, Storybook 10 preset API, Vite virtual modules.

---

## File Map

| File | Action | Responsibility |
|------|--------|---------------|
| `src/types.ts` | Create | Shared `ResolvedClass` + `TailwindTheme` types |
| `src/classify.ts` | Create | Node-side: parse `@theme` CSS vars → `TailwindTheme` |
| `src/preset.ts` | Modify | Add `viteFinal`: detect CSS file, classify, inject virtual module |
| `tsup.config.ts` | Modify | Externalize `virtual:tailwind-inspector-theme` for preview build |
| `src/preview.ts` | Modify | Import virtual module, expose as `tailwindTheme` parameter |
| `src/constants.ts` | Modify | Add `EVENTS.CSS_VARS`, `PARAM_KEY` |
| `src/components/Combobox.tsx` | Create | Autocomplete input with color swatches |
| `src/components/ClassEditor.tsx` | Rewrite | Grouped collapsible sections, chip edit/add via Combobox |
| `src/components/Panel.tsx` | Modify | Sticky header, button polish, pass theme to ClassEditor |
| `vite.config.ts` | Modify | Add vitest config with jsdom environment |
| `package.json` | Modify | Add test script, add `jsdom` devDep |
| `src/classify.test.ts` | Create | Unit tests for classify |
| `src/components/Combobox.test.tsx` | Create | Unit tests for Combobox |
| `src/components/ClassEditor.test.tsx` | Create | Unit tests for ClassEditor |

---

## Task 1: Configure Vitest

**Files:**
- Modify: `vite.config.ts`
- Modify: `package.json`

- [ ] **Step 1: Install jsdom**

```bash
cd /Users/admin/Documents/storybook-addon-tailwind-inspector
pnpm add -D jsdom @types/jsdom
```

Expected: `jsdom` appears in `devDependencies` in `package.json`.

- [ ] **Step 2: Add vitest config to `vite.config.ts`**

Replace the entire file:

```ts
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/test-setup.ts'],
  },
});
```

- [ ] **Step 3: Create test setup file**

Create `src/test-setup.ts`:

```ts
import '@testing-library/jest-dom';
```

- [ ] **Step 4: Update test script in `package.json`**

Change `"test": "echo \"Error: no test specified\" && exit 1"` to:

```json
"test": "vitest run",
"test:watch": "vitest"
```

- [ ] **Step 5: Run existing test to confirm setup**

```bash
cd /Users/admin/Documents/storybook-addon-tailwind-inspector
pnpm test
```

Expected: `buildCopyContext.test.ts` — 5 tests pass. No failures.

- [ ] **Step 6: Commit**

```bash
git add vite.config.ts package.json src/test-setup.ts
git commit -m "test: configure vitest with jsdom environment"
```

---

## Task 2: Shared types

**Files:**
- Create: `src/types.ts`

- [ ] **Step 1: Create `src/types.ts`**

```ts
export type ResolvedClass = {
  className: string;
  value: string;
};

export type TailwindTheme = {
  colors:     ResolvedClass[];
  spacing:    ResolvedClass[];
  border:     ResolvedClass[];
  typography: ResolvedClass[];
  sizing:     ResolvedClass[];
  layout:     ResolvedClass[];
  effects:    ResolvedClass[];
};

export type ThemeCategory = keyof TailwindTheme;
```

- [ ] **Step 2: Commit**

```bash
git add src/types.ts
git commit -m "feat: add shared TailwindTheme types"
```

---

## Task 3: Implement `classify.ts` (TDD)

**Files:**
- Create: `src/classify.ts`
- Create: `src/classify.test.ts`

- [ ] **Step 1: Write failing tests**

Create `src/classify.test.ts`:

```ts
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

  it('maps --leading-* to Typography as leading-*', () => {
    const theme = classifyThemeVars({ '--leading-tight': '1.25' });
    expect(theme.typography).toContainEqual({ className: 'leading-tight', value: '1.25' });
  });

  it('maps --tracking-* to Typography as tracking-*', () => {
    const theme = classifyThemeVars({ '--tracking-wide': '0.025em' });
    expect(theme.typography).toContainEqual({ className: 'tracking-wide', value: '0.025em' });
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

  it('ignores unrecognized CSS properties', () => {
    const theme = classifyThemeVars({ '--unknown-foo': 'bar' });
    const allClasses = [...theme.colors, ...theme.spacing, ...theme.border,
      ...theme.typography, ...theme.sizing, ...theme.effects];
    expect(allClasses.some(c => c.value === 'bar')).toBe(false);
  });
});
```

- [ ] **Step 2: Run tests — confirm they fail**

```bash
cd /Users/admin/Documents/storybook-addon-tailwind-inspector
pnpm test
```

Expected: `Cannot find module './classify'` errors.

- [ ] **Step 3: Implement `src/classify.ts`**

```ts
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
    } else if (prop.startsWith('--leading-')) {
      theme.typography.push({ className: `leading-${prop.slice('--leading-'.length)}`, value });
    } else if (prop.startsWith('--tracking-')) {
      theme.typography.push({ className: `tracking-${prop.slice('--tracking-'.length)}`, value });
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
```

- [ ] **Step 4: Run tests — confirm they pass**

```bash
pnpm test
```

Expected: all `classify.test.ts` tests pass + existing `buildCopyContext.test.ts` tests still pass.

- [ ] **Step 5: Commit**

```bash
git add src/classify.ts src/classify.test.ts
git commit -m "feat: add classify — parse Tailwind v4 CSS theme vars into grouped class lists"
```

---

## Task 4: Extend `preset.ts` with viteFinal

**Files:**
- Modify: `src/preset.ts`
- Modify: `src/constants.ts`

- [ ] **Step 1: Add `PARAM_KEY` to `src/constants.ts`**

```ts
export const ADDON_ID = 'tailwind-inspector';
export const PANEL_ID = `${ADDON_ID}/panel`;
export const PARAM_KEY = 'tailwindTheme';
export const EVENTS = {
  DOM_TREE:        'tw-inspector/dom-tree',
  UPDATE_CLASSES:  'tw-inspector/update',
  CLEAR_OVERRIDES: 'tw-inspector/clear',
};
```

- [ ] **Step 2: Rewrite `src/preset.ts`**

```ts
import { dirname, join } from 'path';
import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { mergeConfig, type InlineConfig } from 'vite';
import { extractThemeVars, classifyThemeVars } from './classify.js';

const __dirname = dirname(fileURLToPath(import.meta.url));

export const previewAnnotations = (entry: string[] = []) => {
  return [...entry, join(__dirname, 'preview.js')];
};

const VIRTUAL_ID = 'virtual:tailwind-inspector-theme';
const RESOLVED_ID = `\0${VIRTUAL_ID}`;

interface PresetOptions {
  tailwindCssPath?: string;
  configDir?: string;
}

function findTailwindCssFile(projectRoot: string, cssPath?: string): string | null {
  if (cssPath) {
    return join(projectRoot, cssPath);
  }
  const candidates = [
    'src/styles/global.css',
    'src/styles/globals.css',
    'src/index.css',
    'src/app.css',
    'src/global.css',
    'app/globals.css',
    'styles/globals.css',
    'styles/global.css',
  ];
  for (const candidate of candidates) {
    const full = join(projectRoot, candidate);
    try {
      const content = readFileSync(full, 'utf8');
      if (content.includes('@theme') || content.includes('@import "tailwindcss"')) {
        return full;
      }
    } catch {
      // not found, try next
    }
  }
  return null;
}

export const viteFinal = async (
  config: InlineConfig,
  options: PresetOptions,
): Promise<InlineConfig> => {
  const projectRoot = (config.root as string | undefined) ?? process.cwd();
  const cssFile = findTailwindCssFile(projectRoot, options.tailwindCssPath);

  let theme = null;
  if (cssFile) {
    try {
      const css = readFileSync(cssFile, 'utf8');
      const vars = extractThemeVars(css);
      theme = classifyThemeVars(vars);
    } catch (e) {
      console.warn('[tailwind-inspector] Failed to classify Tailwind theme:', e);
    }
  } else {
    console.warn('[tailwind-inspector] No Tailwind CSS file found. Class grouping disabled.');
  }

  const serialized = JSON.stringify(theme);

  return mergeConfig(config as object, {
    plugins: [
      {
        name: 'tailwind-inspector-theme',
        resolveId(id: string) {
          if (id === VIRTUAL_ID) return RESOLVED_ID;
        },
        load(id: string) {
          if (id === RESOLVED_ID) return `export default ${serialized}`;
        },
      },
    ],
  }) as InlineConfig;
};
```

- [ ] **Step 3: Commit**

```bash
git add src/preset.ts src/constants.ts
git commit -m "feat: add viteFinal to preset — auto-detect Tailwind CSS, inject theme via virtual module"
```

---

## Task 5: Wire virtual module into preview bundle

**Files:**
- Modify: `tsup.config.ts`
- Modify: `src/preview.ts`

- [ ] **Step 1: Externalize the virtual module in `tsup.config.ts`**

In the preview entries config block, add `'virtual:tailwind-inspector-theme'` to the external list. Find the block that sets `platform: 'browser'` for preview entries and update:

```ts
if (previewEntries.length) {
  configs.push({
    ...commonConfig,
    entry: previewEntries,
    platform: 'browser',
    target: 'esnext',
    dts: true,
    external: [
      ...(commonConfig.external as string[]),
      'virtual:tailwind-inspector-theme',
    ],
  });
}
```

- [ ] **Step 2: Update `src/preview.ts`**

```ts
import type { ProjectAnnotations, Renderer } from 'storybook/internal/types';
import { withDomTree } from './withDomTree.js';
import type { TailwindTheme } from './types.js';
import { PARAM_KEY } from './constants.js';

// Resolved by Vite at bundle time via the viteFinal virtual module plugin
// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-ignore — virtual module not visible to tsc
import theme from 'virtual:tailwind-inspector-theme';

const preview: ProjectAnnotations<Renderer> = {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  decorators: [withDomTree as any],
  parameters: {
    [PARAM_KEY]: theme as TailwindTheme | null,
  },
};

export default preview;
```

- [ ] **Step 3: Build to confirm tsup compiles without error**

```bash
cd /Users/admin/Documents/storybook-addon-tailwind-inspector
pnpm build
```

Expected: `dist/` regenerates. No TypeScript errors (the `@ts-ignore` suppresses the virtual module error). The `dist/preview.js` file should contain `import ... from "virtual:tailwind-inspector-theme"` as an unresolved import (Vite will resolve it at the user's project build time).

Verify:
```bash
grep 'virtual:tailwind-inspector-theme' dist/preview.js
```

Expected: the import appears in the output.

- [ ] **Step 4: Commit**

```bash
git add tsup.config.ts src/preview.ts
git commit -m "feat: wire virtual:tailwind-inspector-theme into preview bundle"
```

---

## Task 6: Implement `Combobox.tsx` (TDD)

**Files:**
- Create: `src/components/Combobox.tsx`
- Create: `src/components/Combobox.test.tsx`

- [ ] **Step 1: Write failing tests**

Create `src/components/Combobox.test.tsx`:

```tsx
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Combobox } from './Combobox';

const candidates = [
  { className: 'text-primary', value: 'var(--primary)' },
  { className: 'text-secondary', value: '#6B7280' },
  { className: 'text-destructive', value: 'var(--destructive)' },
  { className: 'text-sm', value: '0.875rem' },
];

describe('Combobox', () => {
  it('renders input with initial value', () => {
    render(
      <Combobox
        value="text-primary"
        candidates={candidates}
        isColorGroup={false}
        onConfirm={vi.fn()}
        onCancel={vi.fn()}
      />
    );
    expect(screen.getByRole('combobox')).toHaveValue('text-primary');
  });

  it('filters candidates by typed substring', async () => {
    render(
      <Combobox
        value=""
        candidates={candidates}
        isColorGroup={false}
        onConfirm={vi.fn()}
        onCancel={vi.fn()}
      />
    );
    await userEvent.type(screen.getByRole('combobox'), 'sec');
    expect(screen.getByText('text-secondary')).toBeInTheDocument();
    expect(screen.queryByText('text-primary')).not.toBeInTheDocument();
  });

  it('calls onConfirm with selected candidate on Enter', async () => {
    const onConfirm = vi.fn();
    render(
      <Combobox
        value=""
        candidates={candidates}
        isColorGroup={false}
        onConfirm={onConfirm}
        onCancel={vi.fn()}
      />
    );
    await userEvent.type(screen.getByRole('combobox'), 'primary');
    await userEvent.keyboard('{ArrowDown}{Enter}');
    expect(onConfirm).toHaveBeenCalledWith('text-primary');
  });

  it('calls onCancel on Escape', async () => {
    const onCancel = vi.fn();
    render(
      <Combobox
        value="text-primary"
        candidates={candidates}
        isColorGroup={false}
        onConfirm={vi.fn()}
        onCancel={onCancel}
      />
    );
    await userEvent.keyboard('{Escape}');
    expect(onCancel).toHaveBeenCalled();
  });

  it('shows resolved value alongside class name', async () => {
    render(
      <Combobox
        value=""
        candidates={candidates}
        isColorGroup={false}
        onConfirm={vi.fn()}
        onCancel={vi.fn()}
      />
    );
    await userEvent.type(screen.getByRole('combobox'), 'sm');
    expect(screen.getByText('0.875rem')).toBeInTheDocument();
  });

  it('shows color swatch for direct color values when isColorGroup', async () => {
    render(
      <Combobox
        value=""
        candidates={candidates}
        isColorGroup={true}
        onConfirm={vi.fn()}
        onCancel={vi.fn()}
      />
    );
    await userEvent.type(screen.getByRole('combobox'), 'secondary');
    const swatch = screen.getByTestId('color-swatch-text-secondary');
    expect(swatch).toHaveStyle({ backgroundColor: '#6B7280' });
  });

  it('does not show swatch for var() color values', async () => {
    render(
      <Combobox
        value=""
        candidates={candidates}
        isColorGroup={true}
        onConfirm={vi.fn()}
        onCancel={vi.fn()}
      />
    );
    await userEvent.type(screen.getByRole('combobox'), 'primary');
    expect(screen.queryByTestId('color-swatch-text-primary')).not.toBeInTheDocument();
  });
});
```

- [ ] **Step 2: Run tests — confirm they fail**

```bash
pnpm test
```

Expected: `Cannot find module './Combobox'`.

- [ ] **Step 3: Implement `src/components/Combobox.tsx`**

```tsx
import React, { useState, useRef, useEffect, useCallback } from 'react';
import type { ResolvedClass } from '../types.js';

interface ComboboxProps {
  value: string;
  candidates: ResolvedClass[];
  isColorGroup: boolean;
  onConfirm: (className: string) => void;
  onCancel: () => void;
  autoFocus?: boolean;
}

function isDirectColor(value: string): boolean {
  return /^(#|rgb|hsl|oklch|color\()/.test(value.trim());
}

export const Combobox: React.FC<ComboboxProps> = ({
  value,
  candidates,
  isColorGroup,
  onConfirm,
  onCancel,
  autoFocus = true,
}) => {
  const [input, setInput] = useState(value);
  const [highlighted, setHighlighted] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const filtered = candidates
    .filter(c => c.className.includes(input))
    .slice(0, 8);

  useEffect(() => {
    if (autoFocus) inputRef.current?.focus();
  }, [autoFocus]);

  useEffect(() => {
    setHighlighted(0);
  }, [input]);

  const confirm = useCallback((className: string) => {
    if (className.trim()) onConfirm(className.trim());
  }, [onConfirm]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlighted(h => Math.min(h + 1, filtered.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlighted(h => Math.max(h - 1, 0));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const target = filtered[highlighted];
      confirm(target ? target.className : input);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      onCancel();
    }
  };

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        onCancel();
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [onCancel]);

  return (
    <div ref={containerRef} style={{ position: 'relative', display: 'inline-block' }}>
      <input
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={filtered.length > 0}
        ref={inputRef}
        value={input}
        onChange={e => setInput(e.target.value)}
        onKeyDown={handleKeyDown}
        style={{
          border: '1px solid #1EA7FD',
          borderRadius: 4,
          padding: '2px 8px',
          fontFamily: 'monospace',
          fontSize: 11,
          width: 160,
          outline: 'none',
        }}
      />
      {filtered.length > 0 && (
        <ul
          style={{
            position: 'absolute',
            top: '100%',
            left: 0,
            zIndex: 100,
            background: '#fff',
            border: '1px solid #ddd',
            borderRadius: 4,
            margin: 0,
            padding: 0,
            listStyle: 'none',
            maxHeight: 200,
            overflowY: 'auto',
            minWidth: 220,
            boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
          }}
        >
          {filtered.map((c, i) => (
            <li
              key={c.className}
              onMouseDown={e => { e.preventDefault(); confirm(c.className); }}
              onMouseEnter={() => setHighlighted(i)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                padding: '4px 8px',
                cursor: 'pointer',
                backgroundColor: i === highlighted ? 'rgba(30, 167, 253, 0.1)' : 'transparent',
                fontFamily: 'monospace',
                fontSize: 11,
              }}
            >
              {isColorGroup && isDirectColor(c.value) && (
                <span
                  data-testid={`color-swatch-${c.className}`}
                  style={{
                    display: 'inline-block',
                    width: 16,
                    height: 16,
                    borderRadius: 2,
                    border: '1px solid #ddd',
                    backgroundColor: c.value,
                    flexShrink: 0,
                  }}
                />
              )}
              <span style={{ color: '#333' }}>{c.className}</span>
              {c.value && (
                <span style={{ color: '#999', marginLeft: 'auto', fontSize: 10 }}>{c.value}</span>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};
```

- [ ] **Step 4: Run tests — confirm they pass**

```bash
pnpm test
```

Expected: all `Combobox.test.tsx` tests pass.

- [ ] **Step 5: Commit**

```bash
git add src/components/Combobox.tsx src/components/Combobox.test.tsx
git commit -m "feat: add Combobox component with per-category filtering and color swatches"
```

---

## Task 7: Rewrite `ClassEditor.tsx` (TDD)

**Files:**
- Rewrite: `src/components/ClassEditor.tsx`
- Create: `src/components/ClassEditor.test.tsx`

- [ ] **Step 1: Write failing tests**

Create `src/components/ClassEditor.test.tsx`:

```tsx
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ClassEditor } from './ClassEditor';
import type { TailwindTheme } from '../types';

const theme: TailwindTheme = {
  colors: [
    { className: 'text-primary', value: 'var(--primary)' },
    { className: 'bg-primary', value: 'var(--primary)' },
    { className: 'text-secondary', value: '#6B7280' },
  ],
  spacing: [
    { className: 'p-4', value: '1rem' },
    { className: 'mx-4', value: '1rem' },
  ],
  border: [{ className: 'rounded-md', value: '0.375rem' }],
  typography: [{ className: 'text-sm', value: '0.875rem' }],
  sizing: [{ className: 'w-4', value: '1rem' }],
  layout: [
    { className: 'flex', value: '' },
    { className: 'items-center', value: '' },
  ],
  effects: [{ className: 'opacity-50', value: '0.5' }],
};

describe('ClassEditor', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('renders classes grouped into sections', () => {
    render(
      <ClassEditor
        classes="text-primary p-4 flex rounded-md"
        theme={theme}
        onChange={vi.fn()}
      />
    );
    expect(screen.getByText('Colors')).toBeInTheDocument();
    expect(screen.getByText('Spacing')).toBeInTheDocument();
    expect(screen.getByText('Border')).toBeInTheDocument();
    expect(screen.getByText('Layout')).toBeInTheDocument();
  });

  it('shows class chips in their correct group', () => {
    render(
      <ClassEditor
        classes="text-primary p-4 flex"
        theme={theme}
        onChange={vi.fn()}
      />
    );
    // text-primary is a color class
    const colorsSection = screen.getByTestId('group-colors');
    expect(colorsSection).toHaveTextContent('text-primary');
    // p-4 is spacing
    const spacingSection = screen.getByTestId('group-spacing');
    expect(spacingSection).toHaveTextContent('p-4');
    // flex is layout
    const layoutSection = screen.getByTestId('group-layout');
    expect(layoutSection).toHaveTextContent('flex');
  });

  it('unrecognized classes go into Other group', () => {
    render(
      <ClassEditor
        classes="hover:scale-105 unknown-class"
        theme={theme}
        onChange={vi.fn()}
      />
    );
    const otherSection = screen.getByTestId('group-other');
    expect(otherSection).toHaveTextContent('hover:scale-105');
    expect(otherSection).toHaveTextContent('unknown-class');
  });

  it('shows badge count with number of active classes per group', () => {
    render(
      <ClassEditor
        classes="text-primary text-secondary p-4"
        theme={theme}
        onChange={vi.fn()}
      />
    );
    // Colors group has 2 active classes
    expect(screen.getByTestId('badge-colors')).toHaveTextContent('2');
    // Spacing group has 1
    expect(screen.getByTestId('badge-spacing')).toHaveTextContent('1');
  });

  it('collapses and expands a group on header click', async () => {
    render(
      <ClassEditor
        classes="text-primary"
        theme={theme}
        onChange={vi.fn()}
      />
    );
    const colorsHeader = screen.getByTestId('header-colors');
    // Initially open — chip visible
    expect(screen.getByTestId('group-colors')).toBeVisible();
    await userEvent.click(colorsHeader);
    // After click — group body hidden
    expect(screen.queryByTestId('group-colors')).not.toBeInTheDocument();
  });

  it('removes a class when × is clicked', async () => {
    const onChange = vi.fn();
    render(
      <ClassEditor
        classes="text-primary p-4"
        theme={theme}
        onChange={onChange}
      />
    );
    await userEvent.click(screen.getByTestId('remove-text-primary'));
    expect(onChange).toHaveBeenCalledWith('p-4');
  });

  it('does not render empty groups (groups with 0 active classes and count=0) header with badge', () => {
    render(
      <ClassEditor
        classes="text-primary"
        theme={theme}
        onChange={vi.fn()}
      />
    );
    // Spacing has 0 active classes — badge shows 0, group still renders
    expect(screen.getByTestId('badge-spacing')).toHaveTextContent('0');
  });
});
```

- [ ] **Step 2: Run tests — confirm they fail**

```bash
pnpm test src/components/ClassEditor.test.tsx
```

Expected: module not found or component does not match test expectations.

- [ ] **Step 3: Implement `src/components/ClassEditor.tsx`**

```tsx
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
```

- [ ] **Step 4: Run tests — confirm they pass**

```bash
pnpm test
```

Expected: all `ClassEditor.test.tsx` tests pass. Total test count includes all prior suites.

- [ ] **Step 5: Commit**

```bash
git add src/components/ClassEditor.tsx src/components/ClassEditor.test.tsx
git commit -m "feat: rewrite ClassEditor with grouped collapsible sections and Combobox"
```

---

## Task 8: Update `Panel.tsx` — sticky header, button polish, wire theme

**Files:**
- Modify: `src/components/Panel.tsx`

- [ ] **Step 1: Rewrite `src/components/Panel.tsx`**

```tsx
import React, { useState } from 'react';
import { useAddonState, useChannel, useParameter, useStorybookState, useArgs } from 'storybook/manager-api';
import { ADDON_ID, EVENTS, PARAM_KEY } from '../constants.js';
import type { TreeNode } from '../withDomTree.js';
import type { TailwindTheme } from '../types.js';
import { ElementTree } from './ElementTree.js';
import { ClassEditor } from './ClassEditor.js';
import { buildCopyContext } from '../buildCopyContext.js';

export const Panel = () => {
  const [tree, setTree] = useAddonState<TreeNode | null>(`${ADDON_ID}/tree`, null);
  const [selectedId, setSelectedId] = useAddonState<string | null>(`${ADDON_ID}/selectedId`, null);
  const [selectedTag, setSelectedTag] = useAddonState<string>(`${ADDON_ID}/selectedTag`, '');
  const [originalClasses, setOriginalClasses] = useAddonState<string>(`${ADDON_ID}/original`, '');
  const [editedClasses, setEditedClasses] = useAddonState<string>(`${ADDON_ID}/edited`, '');
  const [copied, setCopied] = useState(false);

  const { storyId } = useStorybookState();
  const fileName = useParameter<string>('fileName', '');
  const theme = useParameter<TailwindTheme | null>(PARAM_KEY, null);
  const [args] = useArgs();

  const emit = useChannel({
    [EVENTS.DOM_TREE]: ({ tree: newTree }: { tree: TreeNode }) => {
      setTree(newTree);
      setSelectedId(null);
      setSelectedTag('');
      setOriginalClasses('');
      setEditedClasses('');
      emit(EVENTS.CLEAR_OVERRIDES);
    },
  });

  const selectNode = (node: TreeNode) => {
    setSelectedId(node.id);
    setSelectedTag(node.tag);
    setOriginalClasses(node.classes);
    setEditedClasses(node.classes);
  };

  const handleClassChange = (newClasses: string) => {
    setEditedClasses(newClasses);
    if (!selectedId) return;
    emit(EVENTS.UPDATE_CLASSES, {
      id: selectedId,
      classes: newClasses.trim().split(/\s+/).filter(Boolean),
    });
  };

  const handleCopy = () => {
    const text = buildCopyContext({
      storyId,
      fileName,
      selectedTag,
      originalClasses,
      editedClasses,
      args: args as Record<string, unknown>,
    });
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleReset = () => {
    setEditedClasses(originalClasses);
    emit(EVENTS.CLEAR_OVERRIDES);
  };

  const hasChanges = editedClasses !== originalClasses;

  if (!tree) {
    return (
      <div style={{ padding: 16, color: '#666', fontFamily: 'sans-serif' }}>
        No story loaded yet. Navigate to a story.
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', height: '100%', overflow: 'hidden' }}>
      {/* Left: element tree */}
      <div style={{ flex: 1, overflowY: 'auto', borderRight: '1px solid #eee' }}>
        <ElementTree nodes={[tree]} selectedId={selectedId} onSelect={selectNode} />
      </div>

      {/* Right: class editor */}
      <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column' }}>
        {/* Sticky header */}
        <div
          style={{
            position: 'sticky',
            top: 0,
            zIndex: 10,
            backgroundColor: '#fff',
            borderBottom: '1px solid #eee',
            padding: '8px 12px',
            display: 'flex',
            alignItems: 'center',
            gap: 8,
          }}
        >
          <strong style={{ fontFamily: 'monospace', fontSize: 13, flex: 1 }}>
            {selectedId ? `<${selectedTag}>` : 'No element selected'}
          </strong>
          <button
            onClick={handleCopy}
            disabled={!selectedId}
            style={{
              padding: '4px 12px',
              borderRadius: 4,
              border: 'none',
              cursor: selectedId ? 'pointer' : 'not-allowed',
              fontSize: 12,
              fontFamily: 'monospace',
              backgroundColor: copied ? '#28a745' : selectedId ? '#1EA7FD' : '#ccc',
              color: '#fff',
              opacity: selectedId ? 1 : 0.6,
              transition: 'background-color 0.15s',
            }}
          >
            {copied ? '✓ Copied!' : 'Copy context'}
          </button>
          <button
            onClick={handleReset}
            disabled={!hasChanges}
            style={{
              padding: '4px 12px',
              borderRadius: 4,
              border: `1px solid ${hasChanges ? '#E53E3E' : '#ddd'}`,
              cursor: hasChanges ? 'pointer' : 'not-allowed',
              fontSize: 12,
              fontFamily: 'monospace',
              backgroundColor: 'transparent',
              color: hasChanges ? '#E53E3E' : '#aaa',
              transition: 'border-color 0.15s, color 0.15s',
            }}
          >
            Reset
          </button>
        </div>

        {/* Class editor body */}
        <div style={{ padding: '8px 12px', flex: 1 }}>
          {selectedId ? (
            <>
              <ClassEditor
                classes={editedClasses}
                theme={theme}
                onChange={handleClassChange}
              />
              {hasChanges && (
                <div style={{
                  marginTop: 12,
                  fontSize: 11,
                  color: '#666',
                  backgroundColor: '#f9f9f9',
                  padding: 8,
                  borderRadius: 4,
                  fontFamily: 'monospace',
                  whiteSpace: 'pre',
                }}>
                  {buildCopyContext({
                    storyId,
                    fileName,
                    selectedTag,
                    originalClasses,
                    editedClasses,
                    args: args as Record<string, unknown>,
                  })}
                </div>
              )}
            </>
          ) : (
            <div style={{ color: '#666', fontSize: 12 }}>Select an element from the tree.</div>
          )}
        </div>
      </div>
    </div>
  );
};
```

- [ ] **Step 2: Run full test suite**

```bash
pnpm test
```

Expected: all tests pass. Zero failures.

- [ ] **Step 3: Build the addon**

```bash
pnpm build
```

Expected: clean build, no TypeScript errors.

- [ ] **Step 4: Commit**

```bash
git add src/components/Panel.tsx
git commit -m "feat: update Panel with sticky header, accessible buttons, and theme wiring"
```

---

## Task 9: Smoke test in Storybook

**Files:** None changed.

- [ ] **Step 1: Start Storybook**

```bash
cd /Users/admin/Documents/storybook-addon-tailwind-inspector
pnpm storybook
```

Expected: Storybook launches at `http://localhost:6006`.

- [ ] **Step 2: Navigate to any story and open the Tailwind Inspector panel**

Verify:
- Left pane shows the DOM tree.
- Right pane shows the sticky header with `<tag>` label and `Copy context` / `Reset` buttons.
- `Copy context` is blue with white text. `Reset` is outlined red.
- Both buttons are disabled until an element is selected.

- [ ] **Step 3: Select an element with Tailwind classes**

Verify:
- Class groups appear (Colors, Spacing, Border, etc.).
- Active classes appear as chips in the correct group.
- Groups with no active classes show badge `0`.
- Groups are collapsible.

- [ ] **Step 4: Click a chip to edit it**

Verify:
- Chip becomes a Combobox input.
- Typing filters to classes in that category.
- For Colors: options with direct hex values show color swatches.
- Enter confirms, Escape cancels.

- [ ] **Step 5: Add a class via `+ add` button**

Verify:
- Combobox opens, filtered to that group.
- Selecting a class adds it as a chip and emits the live update to the preview.

- [ ] **Step 6: Test Reset button**

Make a change → Reset becomes enabled → click → classes revert.

- [ ] **Step 7: Commit final state**

```bash
git add -p  # stage only if any fixups were made
git commit -m "chore: post-smoke-test fixups" || echo "nothing to commit"
```
