# Theme Population Fix — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Fix empty dropdowns in PropertyPanel by reading Tailwind v4 default theme vars at build time and correcting CSS variable name mismatches in the classifier.

**Architecture:** Read `tailwindcss/theme.css` from the user's `node_modules` in `viteFinal`, merge with user's `@theme` vars, then feed the merged set into `classifyThemeVars`. Fix `classify.ts` to recognise Tailwind v4 CSS variable naming (`--text-*`, `--font-*`) and generate the spacing scale from the `--spacing` base unit.

**Tech Stack:** TypeScript, Vitest, Vite plugin API, Node.js `fs.readFileSync`

---

## File map

| File | Change |
|---|---|
| `src/classify.ts` | Add `--text-*` branch, `--font-*` catch-all, `--spacing` base handler, `generateSpacingScale` helper |
| `src/classify.test.ts` | New tests for all three new branches |
| `src/preset.ts` | Export `readTailwindDefaultVars`; merge defaults into `viteFinal` |
| `src/preset.test.ts` | New tests for `readTailwindDefaultVars` |

---

## Task 1: `--text-*` font size mapping (Tailwind v4)

**Files:**
- Modify: `src/classify.ts`
- Modify: `src/classify.test.ts`

Tailwind v4 uses `--text-sm: 0.875rem` for font sizes instead of `--font-size-sm`. The value can be compound (`0.875rem / 1.25rem`); only the size part is used.

- [ ] **Step 1: Write the failing tests**

Add to the `describe('classifyThemeVars')` block in `src/classify.test.ts`:

```typescript
it('maps v4 --text-* to Typography as text-*', () => {
  const theme = classifyThemeVars({ '--text-sm': '0.875rem' });
  expect(theme.typography).toContainEqual({ className: 'text-sm', value: '0.875rem' });
});

it('strips compound line-height from --text-* values', () => {
  const theme = classifyThemeVars({ '--text-sm': '0.875rem / 1.25rem' });
  expect(theme.typography).toContainEqual({ className: 'text-sm', value: '0.875rem' });
});
```

- [ ] **Step 2: Run tests and confirm they fail**

```bash
pnpm test -- --reporter=verbose src/classify.test.ts
```

Expected: two new tests fail with `expected [] to contain equal ...`

- [ ] **Step 3: Add the `--text-*` branch in `src/classify.ts`**

In `classifyThemeVars`, the current final `else if` chain ends with `--blur-*`. Add a new branch **after** the existing `--tracking-*` branch and **before** `--radius-*`:

```typescript
    } else if (prop.startsWith('--text-')) {
      const sizeValue = value.split('/')[0].trim();
      theme.typography.push({ className: `text-${prop.slice('--text-'.length)}`, value: sizeValue });
    } else if (prop.startsWith('--radius-')) {
```

The full updated section of the if-else chain (showing context):

```typescript
    } else if (prop.startsWith('--tracking-')) {
      theme.typography.push({ className: `tracking-${prop.slice('--tracking-'.length)}`, value });
    } else if (prop.startsWith('--text-')) {
      const sizeValue = value.split('/')[0].trim();
      theme.typography.push({ className: `text-${prop.slice('--text-'.length)}`, value: sizeValue });
    } else if (prop.startsWith('--radius-')) {
      theme.border.push({ className: `rounded-${prop.slice('--radius-'.length)}`, value });
```

- [ ] **Step 4: Run tests and confirm they pass**

```bash
pnpm test -- --reporter=verbose src/classify.test.ts
```

Expected: all tests pass, including the two new ones.

- [ ] **Step 5: Commit**

```bash
git add src/classify.ts src/classify.test.ts
git commit -m "feat(classify): map Tailwind v4 --text-* vars to text-* font-size classes"
```

---

## Task 2: `--font-*` font family mapping (Tailwind v4)

**Files:**
- Modify: `src/classify.ts`
- Modify: `src/classify.test.ts`

Tailwind v4 uses `--font-sans`, `--font-serif`, `--font-mono` instead of `--font-family-sans`. The existing `--font-weight-*` and `--font-family-*` branches must remain — this adds a catch-all for any remaining `--font-*` vars.

- [ ] **Step 1: Write the failing tests**

Add to the `describe('classifyThemeVars')` block in `src/classify.test.ts`:

```typescript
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
```

- [ ] **Step 2: Run tests and confirm they fail**

```bash
pnpm test -- --reporter=verbose src/classify.test.ts
```

Expected: two new tests fail.

- [ ] **Step 3: Add the `--font-*` catch-all branch in `src/classify.ts`**

This branch must come **after** the existing `--font-weight-*`, `--font-size-*`, and `--font-family-*` checks so those take priority. Add it after the `--font-family-*` branch:

```typescript
    } else if (prop.startsWith('--font-weight-')) {
      theme.typography.push({ className: `font-${prop.slice('--font-weight-'.length)}`, value });
    } else if (prop.startsWith('--font-size-')) {
      theme.typography.push({ className: `text-${prop.slice('--font-size-'.length)}`, value });
    } else if (prop.startsWith('--font-family-')) {
      theme.typography.push({ className: `font-${prop.slice('--font-family-'.length)}`, value });
    } else if (prop.startsWith('--font-')) {
      theme.typography.push({ className: `font-${prop.slice('--font-'.length)}`, value });
    } else if (prop.startsWith('--leading-')) {
```

- [ ] **Step 4: Run tests and confirm they pass**

```bash
pnpm test -- --reporter=verbose src/classify.test.ts
```

Expected: all tests pass.

- [ ] **Step 5: Commit**

```bash
git add src/classify.ts src/classify.test.ts
git commit -m "feat(classify): map Tailwind v4 --font-* vars to font-* font-family classes"
```

---

## Task 3: Spacing scale from `--spacing` base unit

**Files:**
- Modify: `src/classify.ts`
- Modify: `src/classify.test.ts`

Tailwind v4 defines spacing as a single base unit: `--spacing: 0.25rem`. There are no individual `--spacing-4` vars in the defaults. We generate the standard Tailwind spacing scale from this base and populate all spacing and sizing prefixes.

- [ ] **Step 1: Write the failing tests**

Add to the `describe('classifyThemeVars')` block in `src/classify.test.ts`:

```typescript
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
```

- [ ] **Step 2: Run tests and confirm they fail**

```bash
pnpm test -- --reporter=verbose src/classify.test.ts
```

Expected: three new tests fail.

- [ ] **Step 3: Add `SPACING_SCALE` constant, `computeSpacingValue`, and `generateSpacingScale` to `src/classify.ts`**

Add these **before** the `classifyThemeVars` function (at module level, after the constants):

```typescript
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
```

- [ ] **Step 4: Add `prop === '--spacing'` branch in `classifyThemeVars` in `src/classify.ts`**

Add this **before** the existing `prop.startsWith('--spacing-')` branch so the exact match fires first:

```typescript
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
    } else if (prop.startsWith('--font-weight-')) {
```

- [ ] **Step 5: Run tests and confirm they pass**

```bash
pnpm test -- --reporter=verbose src/classify.test.ts
```

Expected: all tests pass.

- [ ] **Step 6: Commit**

```bash
git add src/classify.ts src/classify.test.ts
git commit -m "feat(classify): generate spacing scale from Tailwind v4 --spacing base unit"
```

---

## Task 4: Read `tailwindcss/theme.css` defaults in `preset.ts`

**Files:**
- Modify: `src/preset.ts`
- Modify: `src/preset.test.ts`

Export a `readTailwindDefaultVars` helper that reads `node_modules/tailwindcss/theme.css` from the project root and returns its vars. In `viteFinal`, merge these defaults with user vars (user wins on conflict) before calling `classifyThemeVars`.

- [ ] **Step 1: Write the failing tests**

Add a new `describe('readTailwindDefaultVars')` block in `src/preset.test.ts`:

```typescript
import { findTailwindCssFile, readTailwindDefaultVars } from './preset.js';

describe('readTailwindDefaultVars', () => {
  let tmpDir: string;

  beforeEach(() => {
    tmpDir = join(tmpdir(), `tw-inspector-defaults-test-${Date.now()}`);
    mkdirSync(tmpDir, { recursive: true });
  });

  afterEach(() => {
    rmSync(tmpDir, { recursive: true, force: true });
  });

  it('returns vars from tailwindcss/theme.css when present', () => {
    const tailwindDir = join(tmpDir, 'node_modules', 'tailwindcss');
    mkdirSync(tailwindDir, { recursive: true });
    writeFileSync(
      join(tailwindDir, 'theme.css'),
      '@theme {\n  --text-sm: 0.875rem;\n  --font-sans: ui-sans-serif;\n  --spacing: 0.25rem;\n}',
    );
    const vars = readTailwindDefaultVars(tmpDir);
    expect(vars['--text-sm']).toBe('0.875rem');
    expect(vars['--font-sans']).toBe('ui-sans-serif');
    expect(vars['--spacing']).toBe('0.25rem');
  });

  it('returns empty object when tailwindcss/theme.css is missing', () => {
    const vars = readTailwindDefaultVars(tmpDir);
    expect(vars).toEqual({});
  });

  it('returns empty object when node_modules/tailwindcss does not exist', () => {
    const vars = readTailwindDefaultVars(tmpDir);
    expect(vars).toEqual({});
  });
});
```

- [ ] **Step 2: Run tests and confirm they fail**

```bash
pnpm test -- --reporter=verbose src/preset.test.ts
```

Expected: three new tests fail with import error (function not exported yet).

- [ ] **Step 3: Add `readTailwindDefaultVars` to `src/preset.ts`**

Add the function after the `findTailwindCssFile` function:

```typescript
export function readTailwindDefaultVars(projectRoot: string): Record<string, string> {
  const themePath = join(projectRoot, 'node_modules', 'tailwindcss', 'theme.css');
  try {
    const css = readFileSync(themePath, 'utf8');
    return extractThemeVars(css);
  } catch {
    return {};
  }
}
```

- [ ] **Step 4: Run tests and confirm they pass**

```bash
pnpm test -- --reporter=verbose src/preset.test.ts
```

Expected: all tests pass.

- [ ] **Step 5: Update `viteFinal` in `src/preset.ts` to merge defaults**

Replace the current `viteFinal` body (the part that reads the user CSS and builds the theme) with:

```typescript
export const viteFinal = async (
  config: InlineConfig,
  options: PresetOptions,
): Promise<InlineConfig> => {
  const projectRoot = (config.root as string | undefined) ?? process.cwd();
  const cssFile = findTailwindCssFile(projectRoot, options.tailwindCssPath);

  const tailwindDefaults = readTailwindDefaultVars(projectRoot);

  let userVars: Record<string, string> = {};
  if (cssFile) {
    try {
      const css = readFileSync(cssFile, 'utf8');
      userVars = extractThemeVars(css);
    } catch (e) {
      console.warn('[tailwind-inspector] Failed to classify Tailwind theme:', e);
    }
  } else {
    console.warn('[tailwind-inspector] No Tailwind CSS file found. Class grouping disabled.');
  }

  const mergedVars = { ...tailwindDefaults, ...userVars };
  const theme = classifyThemeVars(mergedVars);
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

Note: `theme` is now always a `TailwindTheme` (never `null`). Even with no CSS file and no `tailwindcss` in node_modules, `classifyThemeVars({})` returns a valid theme with layout classes populated.

- [ ] **Step 6: Run all tests**

```bash
pnpm test
```

Expected: all tests pass.

- [ ] **Step 7: Commit**

```bash
git add src/preset.ts src/preset.test.ts
git commit -m "feat(preset): read tailwindcss/theme.css defaults and merge with user @theme vars"
```
