// @vitest-environment node
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { mkdirSync, writeFileSync, rmSync } from 'fs';
import { join } from 'path';
import { tmpdir } from 'os';
import { findTailwindCssFile } from './preset.js';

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
