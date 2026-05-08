function tokenize(classStr: string): string[] {
  return classStr.trim().split(/\s+/).filter(Boolean);
}

function matchesOwned(cls: string, ownedPrefixes: string[]): boolean {
  return ownedPrefixes.some(p => cls === p || cls.startsWith(p));
}

export function findByPrefix(classes: string[], prefixes: string[]): string | undefined {
  for (const prefix of prefixes) {
    const found = classes.find(c => c.startsWith(prefix));
    if (found) return found;
  }
  return undefined;
}

export function replaceByPrefix(classStr: string, prefixes: string[], newClass: string): string {
  const tokens = tokenize(classStr);
  const filtered = tokens.filter(c => !prefixes.some(p => c.startsWith(p)));
  return [...filtered, newClass].join(' ');
}

export function removeClass(classStr: string, cls: string): string {
  return tokenize(classStr)
    .filter(c => c !== cls)
    .join(' ');
}

export function extractUnmapped(classStr: string, ownedPrefixes: string[]): string[] {
  return tokenize(classStr).filter(c => !matchesOwned(c, ownedPrefixes));
}

export function parseSide(classes: string[], sidePrefix: string, shorthandPrefix: string): string | undefined {
  const explicit = classes.find(c => c.startsWith(sidePrefix));
  if (explicit) return explicit;
  return classes.find(c => c.startsWith(shorthandPrefix));
}
