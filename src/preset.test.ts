// @vitest-environment node
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { mkdirSync, writeFileSync, rmSync } from 'fs';
import { join } from 'path';
import { tmpdir } from 'os';
import { findTailwindCssFile, readTailwindDefaultVars } from './preset.js';

describe('findTailwindCssFile', () => {
  let tmpDir: string;

  beforeEach(() => {
    tmpDir = join(tmpdir(), `tw-inspector-test-${Date.now()}`);
    mkdirSync(tmpDir, { recursive: true });
  });

  afterEach(() => {
    rmSync(tmpDir, { recursive: true, force: true });
  });

  it('returns explicit path when tailwindCssPath is provided', () => {
    const result = findTailwindCssFile(tmpDir, 'custom/styles.css');
    expect(result).toBe(join(tmpDir, 'custom/styles.css'));
  });

  it('auto-detects src/styles/global.css containing @theme', () => {
    const cssDir = join(tmpDir, 'src', 'styles');
    mkdirSync(cssDir, { recursive: true });
    writeFileSync(join(cssDir, 'global.css'), '@theme { --color-primary: red; }');
    const result = findTailwindCssFile(tmpDir);
    expect(result).toBe(join(tmpDir, 'src', 'styles', 'global.css'));
  });

  it('auto-detects file containing @import "tailwindcss"', () => {
    const cssDir = join(tmpDir, 'src');
    mkdirSync(cssDir, { recursive: true });
    writeFileSync(join(cssDir, 'index.css'), '@import "tailwindcss";\n@theme { }');
    const result = findTailwindCssFile(tmpDir);
    expect(result).toBe(join(tmpDir, 'src', 'index.css'));
  });

  it('returns null when no Tailwind CSS file is found', () => {
    const result = findTailwindCssFile(tmpDir);
    expect(result).toBeNull();
  });

  it('skips files that do not contain @theme or @import "tailwindcss"', () => {
    const cssDir = join(tmpDir, 'src', 'styles');
    mkdirSync(cssDir, { recursive: true });
    writeFileSync(join(cssDir, 'global.css'), 'body { color: red; }');
    const result = findTailwindCssFile(tmpDir);
    expect(result).toBeNull();
  });
});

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
    mkdirSync(join(tmpDir, 'node_modules', 'tailwindcss'), { recursive: true });
    const vars = readTailwindDefaultVars(tmpDir);
    expect(vars).toEqual({});
  });

  it('returns empty object when node_modules/tailwindcss does not exist', () => {
    const vars = readTailwindDefaultVars(tmpDir);
    expect(vars).toEqual({});
  });

  it('user vars override tailwind defaults when keys conflict', () => {
    const tailwindDir = join(tmpDir, 'node_modules', 'tailwindcss');
    mkdirSync(tailwindDir, { recursive: true });
    writeFileSync(join(tailwindDir, 'theme.css'), '@theme { --spacing: 0.25rem; }');

    const defaults = readTailwindDefaultVars(tmpDir);
    expect(defaults['--spacing']).toBe('0.25rem');

    // Simulate user override: user defines same key with different value
    const userVars = { '--spacing': '0.5rem' };
    const merged = { ...defaults, ...userVars };
    expect(merged['--spacing']).toBe('0.5rem');
  });
});
