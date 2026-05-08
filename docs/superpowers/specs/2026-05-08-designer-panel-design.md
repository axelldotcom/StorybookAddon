# Designer Property Panel — Design Spec

**Goal:** Replace the Tailwind class chip editor with a Figma-style property panel that maps classes to semantic controls (dropdowns, icon toggles, color swatches, grid inputs).

**Architecture:** Per-section strategy — each section owns its class prefixes, parses its slice of the class string into typed values, and renders its own controls. A shared `classUtils` module handles class string manipulation. `PropertyPanel` orchestrates all sections and passes unrecognized classes to a fallback chip list.

**Tech Stack:** React, TypeScript, existing `TailwindTheme` type, Storybook addon panel context.

---

## Scope

Four sections in v1: Typography, Layout, Spacing, Appearance. Classes not claimed by any section fall through to `UnmappedChips` (existing chip UI). No arbitrary value input — all controls are dropdowns or toggles limited to values present in `TailwindTheme`.

---

## Architecture

`ClassEditor` is replaced by `PropertyPanel`. Props interface is identical (`classes: string`, `theme: TailwindTheme | null`, `onChange: (classes: string) => void`) — the swap in `Panel.tsx` is one line.

```
PropertyPanel
├── TypographySection   (font, size, weight, color, align, line-height, tracking)
├── LayoutSection       (flex direction, justify, align, gap — only if flex/grid class present)
├── SpacingSection      (padding T/R/B/L, margin T/R/B/L)
├── AppearanceSection   (opacity, bg color, border width/color, border-radius)
└── UnmappedChips       (existing chip UI for unrecognized classes)
```

Each section:
- Has a **parser** — scans the class array, extracts its properties as a typed value object
- Has a **renderer** — renders controls from `theme` options; calls `onChange(newClassString)` on any change

---

## Controls Per Section

### TypographySection

| Property | Control | Example classes |
|---|---|---|
| Font family | dropdown | `font-sans`, `font-mono` |
| Size | dropdown (scale value + px) | `text-sm`, `text-xl` |
| Weight | dropdown | `font-thin`, `font-bold` |
| Color | dropdown + color swatch | `text-red-500`, `text-slate-900` |
| Align | icon toggle (L / C / R / J) | `text-left`, `text-center`, `text-right`, `text-justify` |
| Line height | dropdown | `leading-tight`, `leading-loose` |
| Tracking | dropdown | `tracking-tight`, `tracking-wide` |

### LayoutSection

Only renders when element has a `flex` or `grid` class.

| Property | Control | Example classes |
|---|---|---|
| Direction | icon toggle (→ ↓) | `flex-row`, `flex-col` |
| Justify | icon toggle | `justify-start`, `justify-center`, `justify-end`, `justify-between` |
| Align | icon toggle | `items-start`, `items-center`, `items-end`, `items-stretch` |
| Gap | dropdown (scale + px) | `gap-4`, `gap-8` |

### SpacingSection

Two 2×4 grids — Padding and Margin — each with T / R / B / L dropdowns showing scale value + px.

| Property | Control | Example classes |
|---|---|---|
| Padding T/R/B/L | 4 dropdowns | `pt-4`, `pr-2`, `pb-4`, `pl-2` |
| Margin T/R/B/L | 4 dropdowns | `mt-0`, `mr-auto`, `mb-8`, `ml-auto` |

### AppearanceSection

| Property | Control | Example classes |
|---|---|---|
| Opacity | dropdown | `opacity-50`, `opacity-100` |
| Bg color | dropdown + color swatch | `bg-red-500`, `bg-slate-100` |
| Border width | 4-input grid (T/R/B/L) | `border-t-2`, `border-r-0` |
| Border color | dropdown + color swatch | `border-red-500` |
| Border radius | 4-input grid (TL/TR/BR/BL) | `rounded-tl-md`, `rounded-br-full` |

---

## Parsing & Class Ownership

### Parsing strategy

Each section's parser receives `classes: string[]` and returns a typed value object. `findByPrefixes` returns the first matching class for a list of prefixes (specific before general — `pt-` before `p-`).

```ts
// SpacingSection parser example
function parseSpacing(classes: string[]): SpacingValues {
  return {
    paddingTop:    findByPrefixes(classes, ['pt-', 'p-']),
    paddingRight:  findByPrefixes(classes, ['pr-', 'p-']),
    paddingBottom: findByPrefixes(classes, ['pb-', 'p-']),
    paddingLeft:   findByPrefixes(classes, ['pl-', 'p-']),
    marginTop:     findByPrefixes(classes, ['mt-', 'm-']),
    marginRight:   findByPrefixes(classes, ['mr-', 'm-']),
    marginBottom:  findByPrefixes(classes, ['mb-', 'm-']),
    marginLeft:    findByPrefixes(classes, ['ml-', 'm-']),
  };
}
```

### On change

Section calls `replaceByPrefix(classes, 'pt-', 'pt-6')` — removes any existing `pt-*` and inserts `pt-6`. Shorthand classes like `p-4` get decomposed into explicit sides (`pt-4 pr-4 pb-4 pl-4`) on first edit of any side.

### Prefix ownership (for unmapped extraction)

```ts
// Prefix = class starts with this string. Exact matches (flex, grid) included too.
const OWNED_PREFIXES = [
  // Typography
  'font-', 'text-', 'leading-', 'tracking-',
  // Layout (flex/grid are exact classes; flex- covers flex-row, flex-col etc.)
  'flex', 'flex-', 'grid', 'grid-', 'justify-', 'items-', 'gap-',
  // Spacing
  'p-', 'pt-', 'pr-', 'pb-', 'pl-',
  'm-', 'mt-', 'mr-', 'mb-', 'ml-',
  // Appearance (border- covers border-t-2 etc.; rounded- covers rounded-tl-md etc.)
  'opacity-', 'bg-', 'border', 'border-', 'rounded', 'rounded-',
];
```

Classes not matching any prefix → `UnmappedChips`.

---

## File Structure

### New files

```
src/components/
  PropertyPanel.tsx
  PropertyPanel.test.tsx
  UnmappedChips.tsx
  classUtils.ts
  classUtils.test.ts
  sections/
    TypographySection.tsx
    TypographySection.test.tsx
    LayoutSection.tsx
    LayoutSection.test.tsx
    SpacingSection.tsx
    SpacingSection.test.tsx
    AppearanceSection.tsx
    AppearanceSection.test.tsx
```

### Modified files

- `src/components/Panel.tsx` — swap `<ClassEditor>` → `<PropertyPanel>` (one line)
- `src/components/ClassEditor.tsx` — deleted after `PropertyPanel` is complete and tested

---

## Testing Strategy

- **`classUtils.test.ts`** — pure function tests: prefix replacement, removal, `findByPrefixes`, unmapped extraction
- **Section tests** — given a class string + `TailwindTheme` mock: correct parsed values, correct dropdown options rendered, `onChange` emits correct class string
- **`PropertyPanel.test.tsx`** — integration: full class string in → correct sections rendered → edit in one section propagates without corrupting other sections → unmapped chips appear for unrecognized classes
- **No Storybook channel tests needed** — all components are pure React

---

## Out of Scope (v1)

- Responsive prefixes (`md:`, `lg:`) — fall through to `UnmappedChips`
- State/variant prefixes (`hover:`, `focus:`, `dark:`) — fall through to `UnmappedChips`
- Arbitrary value classes (`pt-[17px]`) — fall through to `UnmappedChips`
- Grid layout properties (columns, rows, template) — future section
