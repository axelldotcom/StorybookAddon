# Theme Population Fix — Design Spec

**Date:** 2026-05-12  
**Status:** Approved  
**Scope:** Fix empty dropdowns in PropertyPanel (fonts, font size, weight, gap, padding, margin, etc.)

---

## Problem

The Tailwind Inspector addon shows empty dropdowns for font, font size, weight, gap, padding, margin, and most other properties. Two bugs combine to cause this.

### Bug 1 — No data source for Tailwind defaults

`preset.ts` reads the user's source CSS file and calls `extractThemeVars`, which parses only `@theme { ... }` blocks. Tailwind v4's built-in default theme (spacing, color palette, font sizes, weights, families, line heights, radii, etc.) lives inside the `tailwindcss` npm package — not in the user's CSS. A typical user CSS file contains only `@import "tailwindcss"` with perhaps a few custom `@theme` overrides. Result: `classifyThemeVars` receives an empty or near-empty `vars` object, producing empty arrays for `theme.spacing`, `theme.typography`, `theme.colors`, etc. All dropdowns have zero options.

### Bug 2 — Wrong CSS variable names in `classify.ts`

`classify.ts` uses Tailwind v3 CSS variable naming conventions. Tailwind v4 changed the naming for several properties:

| Property | v3 (what classify.ts expects) | v4 (what theme.css uses) |
|---|---|---|
| Font size | `--font-size-sm` → `text-sm` | `--text-sm` → `text-sm` |
| Font family | `--font-family-sans` → `font-sans` | `--font-sans` → `font-sans` |
| Font weight | `--font-weight-bold` → `font-bold` | same ✅ |
| Line height | `--leading-*` | same ✅ |
| Colors | `--color-*` | same ✅ |
| Border radius | `--radius-*` | same ✅ |

Even if Bug 1 is fixed, font size and font family dropdowns remain empty because the var names don't match.

### Bug 3 — Spacing scale not generatable from base unit

In Tailwind v4, spacing utilities (`p-4`, `gap-2`, etc.) are generated via `calc(var(--spacing) * N)` where `--spacing: 0.25rem` is a single base unit. There are no individual `--spacing-4: 1rem` variables in the defaults. The existing `--spacing-*` branch in `classify.ts` generates nothing from the Tailwind defaults, so spacing dropdowns are empty.

---

## Solution — Option A: Read `tailwindcss/theme.css` + fix var names + generate spacing scale

### Design goals

- Zero config: user installs addon, gets full dropdowns with no extra setup
- User's custom `@theme` overrides merge alongside defaults (both appear in dropdowns; user wins on conflict for display value)
- Stays in sync automatically with user's installed Tailwind version
- Graceful fallback if `tailwindcss` is not found in node_modules

---

## Changes

### 1. `preset.ts` — Add Tailwind defaults as base layer

In `viteFinal`, before processing user CSS, attempt to read `tailwindcss/theme.css` from the user's project `node_modules`. Extract its vars using `extractThemeVars`. Merge with user's own CSS vars, with user vars taking precedence on any conflict.

```
layer 1 (base):   extractThemeVars(tailwindcss/theme.css)
layer 2 (custom): extractThemeVars(userSourceCss)
merged = { ...tailwindDefaults, ...userVars }
theme = classifyThemeVars(merged)
```

Path resolution: `join(projectRoot, 'node_modules/tailwindcss/theme.css')`. Wrapped in try/catch — if file not found or unreadable, falls back silently to current behavior (user vars only). No warning emitted; absence of Tailwind defaults is a graceful degradation.

### 2. `classify.ts` — Fix var name mappings for v4

Add new branches in `classifyThemeVars` for Tailwind v4 naming:

**Font sizes (`--text-*`):**
```
--text-xs: 0.75rem            → text-xs  (strip /line-height part if compound)
--text-sm: 0.875rem           → text-sm
--text-base: 1rem             → text-base
--text-lg: 1.125rem           → text-lg
...
```
Strip compound values: `0.875rem / 1.25rem` → use only the first token `0.875rem`.

**Font families (`--font-*` non-weight):**
```
--font-sans: ui-sans-serif, system-ui, ... → font-sans
--font-serif: ui-serif, Georgia, ...       → font-serif
--font-mono: ui-monospace, ...             → font-mono
```
Rule: `prop.startsWith('--font-')` AND NOT `prop.startsWith('--font-weight-')`.

Keep existing `--font-size-*` and `--font-family-*` branches for backward compatibility (users may write these explicitly).

Branch evaluation order matters — check `--font-weight-*` first to avoid misclassification.

### 3. `classify.ts` — Spacing scale generation from base unit

Add a `generateSpacingScale(base: string): ResolvedClass[]` function.

**Trigger:** When `classifyThemeVars` encounters `--spacing: <value>` (exact key, no suffix), call this function instead of ignoring it.

**Scale values** (standard Tailwind scale):
```
0, px, 0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 5, 6, 7, 8, 9, 10, 11, 12,
14, 16, 20, 24, 28, 32, 36, 40, 44, 48, 52, 56, 60, 64, 72, 80, 96
```

**Value computation per scale step:**
- `0` → `0px`
- `px` → `1px`
- numeric N (e.g., `4`) → `calc(${N} * ${base})` — e.g., `calc(4 * 0.25rem)`

**Output:** For each scale value, generate `ResolvedClass` entries for every spacing and sizing prefix:
- Spacing: `p-`, `px-`, `py-`, `pt-`, `pr-`, `pb-`, `pl-`, `m-`, `mx-`, `my-`, `mt-`, `mr-`, `mb-`, `ml-`, `gap-`, `space-x-`, `space-y-`
- Sizing: `w-`, `h-`, `min-w-`, `max-w-`, `min-h-`, `max-h-`, `size-`

All generated entries go into `theme.spacing` and `theme.sizing` respectively. They are added as the base layer — any user-defined `--spacing-*` named vars (e.g., `--spacing-128: 32rem`) are still processed by the existing `--spacing-*` branch and merged in.

---

## Data flow after fix

```
viteFinal (build time)
  ├── read node_modules/tailwindcss/theme.css    [new]
  │     └── extractThemeVars → tailwindDefaults
  ├── find user CSS file (existing logic)
  │     └── extractThemeVars → userVars
  ├── merged = { ...tailwindDefaults, ...userVars }
  └── classifyThemeVars(merged)
        ├── --color-*        → theme.colors      (unchanged)
        ├── --spacing: base  → generateSpacingScale(base) [new]
        ├── --spacing-*      → theme.spacing + theme.sizing (unchanged)
        ├── --text-*         → theme.typography  [new: v4 font sizes]
        ├── --font-*         → theme.typography  [new: v4 font families]
        ├── --font-weight-*  → theme.typography  (unchanged)
        ├── --font-size-*    → theme.typography  (kept for compat)
        ├── --font-family-*  → theme.typography  (kept for compat)
        ├── --leading-*      → theme.typography  (unchanged)
        ├── --tracking-*     → theme.typography  (unchanged)
        ├── --radius-*       → theme.border      (unchanged)
        ├── --border-width-* → theme.border      (unchanged)
        ├── --opacity-*      → theme.effects     (unchanged)
        └── layout classes   → theme.layout      (unchanged)
```

---

## Files changed

| File | Change |
|---|---|
| `src/preset.ts` | Read `tailwindcss/theme.css` from node_modules, merge with user vars |
| `src/classify.ts` | Add `--text-*` and `--font-*` branches; add `generateSpacingScale` function; handle `--spacing` base unit |
| `src/classify.test.ts` | Tests for new var name mappings and spacing scale generation |
| `src/preset.test.ts` | Test that tailwind defaults are merged when file exists; graceful fallback when not |

---

## Out of scope

- Tailwind v3 support
- HMR invalidation when CSS is edited at runtime (Option B — future enhancement)
- Showing sizing (`w-*`, `h-*`) dropdowns in the panel UI (data is generated but panel doesn't expose sizing section yet)
