# Tailwind Inspector — UI/UX Redesign Spec

**Date:** 2026-05-07
**Scope:** Improve class editing UX, add grouped/collapsible class sections with per-category autocomplete derived from project Tailwind config, and fix button readability.

---

## Goals

1. Replace flat chip list with semantic, collapsible class groups.
2. Enable click-to-edit chips with autocomplete filtered to the group's class list.
3. Derive autocomplete candidates exclusively from the project's resolved Tailwind config (no defaults leaking in).
4. Show resolved CSS values and color swatches in autocomplete for color classes.
5. Fix Copy context / Reset button readability and add disabled states.

---

## Architecture

### Data pipeline: preset → panel

The addon's `preset.ts` runs in Node at Storybook startup. It is extended to:

1. Auto-detect the project's Tailwind config file (`tailwind.config.ts` / `tailwind.config.js` / `tailwind.config.cjs`) by walking up from the Storybook config directory. Overridable via addon options: `{ tailwindConfigPath: './tailwind.config.ts' }`.
2. Call `tailwindcss/resolveConfig` on the found config.
3. Pass the resolved theme to `classify.ts`, which produces a `TailwindTheme` object.
4. Inject `TailwindTheme` as a Storybook global parameter (`tailwindTheme`) via `previewAnnotations`.

The Panel reads it with `useParameter<TailwindTheme>('tailwindTheme', null)`.

**Why preset, not runtime:** Tailwind config is Node-only. Building at startup means zero browser-side Node dependency and no user setup beyond the existing addon registration.

**Restart requirement:** Changing `tailwind.config.*` requires restarting Storybook. This is acceptable and consistent with how Tailwind itself behaves.

---

### `classify.ts` (new, Node-side)

Transforms `resolveConfig(userConfig).theme` into a typed `TailwindTheme`.

```ts
type ResolvedClass = {
  className: string  // e.g. 'text-brand-500'
  value: string      // e.g. '#3B82F6' or 'padding: 1rem'
}

type TailwindTheme = {
  colors:     ResolvedClass[]
  spacing:    ResolvedClass[]
  border:     ResolvedClass[]
  typography: ResolvedClass[]
  sizing:     ResolvedClass[]
  layout:     ResolvedClass[]
  effects:    ResolvedClass[]
  other:      ResolvedClass[]  // fallback bucket
}
```

**Classification rules:**

- **Colors** — theme keys: `colors`. Prefixes generated: `text-*`, `bg-*`, `border-*`, `ring-*`, `accent-*`, `caret-*`, `fill-*`, `stroke-*`. A class is color if its resolved value matches `/^#|^rgb|^hsl/`.
- **Spacing** — theme keys: `spacing`. Prefixes: `p-`, `px-`, `py-`, `pt-`, `pb-`, `pl-`, `pr-`, `m-`, `mx-`, `my-`, `mt-`, `mb-`, `ml-`, `mr-`, `gap-`, `space-x-`, `space-y-`.
- **Border** — theme keys: `borderRadius`, `borderWidth`, `borderStyle`. Prefixes: `rounded-`, `border` (width/style classes).
- **Typography** — theme keys: `fontSize`, `fontWeight`, `fontFamily`, `lineHeight`, `letterSpacing`. Prefixes: `text-` (where resolved value is a font-size), `font-`, `leading-`, `tracking-`.
- **Sizing** — theme keys: `width`, `height`, `minWidth`, `maxWidth`, `minHeight`, `maxHeight`. Prefixes: `w-`, `h-`, `min-w-`, `max-w-`, `min-h-`, `max-h-`.
- **Layout** — static utility classes (no theme key): `flex`, `grid`, `block`, `inline*`, `items-*`, `justify-*`, `self-*`, `place-*`, `col-*`, `row-*`, `order-*`, `overflow-*`, `position` utilities. These are a hardcoded list inside `classify.ts` — not derived from the theme. Their `value` is `''` (empty string); the Combobox omits the value column when `value` is empty.
- **Effects** — theme keys: `opacity`, `boxShadow`, `blur`, `dropShadow`. Prefixes: `opacity-`, `shadow-`, `blur-`, `drop-shadow-`.
- **Other** — anything not matched above.

**Disambiguation for ambiguous prefixes:** `text-*` checks resolved value type — color hex/rgb → Colors bucket; font-size value → Typography bucket. `border-*` color value → Colors; width/style value → Border.

---

## Component changes

### `ClassEditor.tsx` — full rewrite

Replaces the flat chip list. Receives `classes: string` and `theme: TailwindTheme`.

**Structure per group:**

```
[▼] Colors  (3)
    [text-brand-500 ×]  [bg-white ×]  [border-gray-200 ×]
    [+ add color]

[▶] Spacing  (2)
    ...collapsed...

[▼] Other  (0)
    (always visible, not collapsible — signals unrecognized classes)
```

- Collapse state stored in `localStorage` keyed by `tw-inspector/collapse/<groupName>`. Default: all open.
- Group header: category label + count badge (count = number of active classes in group) + chevron icon.
- Chips: existing classes assigned to that group. No chip for a class means it belongs to a group where it isn't shown → classified into "Other".

**Chip interaction:**

- Click chip → chip replaced by inline `<Combobox>` pre-populated with current class value, filtered to that group's class list.
- Confirm: Enter key or clicking another chip/area.
- Cancel: Escape key → reverts to original chip value.
- Delete: `×` button on chip removes the class immediately (same as current behavior).

**Add interaction:**

- Each group has `+ add <group>` button at the bottom.
- Click → opens a `<Combobox>` in "new class" mode, filtered to that group.
- Confirm adds class to the element and closes.
- Escape cancels without adding.

---

### `Combobox.tsx` (new component)

Self-contained autocomplete input. Props:

```ts
interface ComboboxProps {
  value: string
  candidates: ResolvedClass[]
  isColorGroup: boolean
  onConfirm: (className: string) => void
  onCancel: () => void
  autoFocus?: boolean
}
```

**Behavior:**

- Renders an `<input>` with a dropdown list below.
- Filters `candidates` by substring match on `className` as user types.
- Max 8 visible options, scrollable.
- Keyboard: `ArrowDown`/`ArrowUp` navigate list, `Enter` selects highlighted or confirms typed value if it exists in candidates, `Escape` calls `onCancel`.
- Click outside calls `onCancel`.

**Option rendering:**

- Color group (`isColorGroup: true`): `[■] text-brand-500   #3B82F6` — 16×16px solid square filled with resolved color value, class name, resolved value.
- Non-color: `px-4   padding: 1rem` — class name, resolved value.
- Options that don't exist in candidates are not selectable (prevents adding arbitrary classes not in the config).
- **Exception — Other group:** Classes in Other are by definition not in the config. The Other group uses a plain `<input>` (no Combobox, no candidates restriction). Any text is accepted.

---

### `Panel.tsx` — button polish + sticky header

**Sticky header** (new): fixed to top of right pane, always visible regardless of scroll position.

```
<button-tag>   [Copy context]  [Reset]
```

- `Copy context`: filled button — `#1EA7FD` background, white text, `font-family: monospace`, `font-size: 12px`. Disabled (greyed, `cursor: not-allowed`) when no element selected.
- `Reset`: outlined button — transparent background, `#E53E3E` border + text. Disabled when `editedClasses === originalClasses`.
- Both buttons get `:hover` styles via a `<style>` tag or CSS-in-JS object.

---

## File map

| File | Change |
|------|--------|
| `src/preset.ts` | Add Tailwind config detection + `classify` call + parameter injection |
| `src/classify.ts` | New — Node-side theme → `TailwindTheme` transformer |
| `src/components/ClassEditor.tsx` | Full rewrite — grouped collapsible sections |
| `src/components/Combobox.tsx` | New — autocomplete with color swatches |
| `src/components/Panel.tsx` | Sticky header, button polish, pass `tailwindTheme` to `ClassEditor` |
| `src/constants.ts` | Add `PARAM_KEY = 'tailwindTheme'` |

---

## Error handling

- Tailwind config not found: log a warning, inject `null` as `tailwindTheme`. Panel shows flat chip list (current behavior) as fallback.
- Config found but `resolveConfig` throws: same fallback + warning.
- A class on the element not found in any category: lands in Other group. Always editable.

---

## Testing

- `classify.ts`: unit tests covering each category, disambiguation of `text-*` (color vs size), custom token expansion, empty config fallback.
- `buildCopyContext.ts`: existing tests unchanged.
- `Combobox.tsx`: unit tests for keyboard navigation, color vs non-color rendering, outside-click cancel.
- `ClassEditor.tsx`: unit tests for group assignment, collapse toggle, chip edit/confirm/cancel/delete, add flow.

---

## Out of scope

- Dark mode for the addon panel.
- Drag-to-reorder chips.
- Multi-select / bulk operations.
- Responsive breakpoint prefix support (e.g. `md:text-lg`) — classes with prefixes land in Other for now.
- Arbitrary value support (e.g. `text-[#abc123]`).
