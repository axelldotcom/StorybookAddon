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
