import { describe, it, expect } from 'vitest';
import {
  findByPrefix,
  replaceByPrefix,
  removeClass,
  extractUnmapped,
  parseSide,
} from './classUtils.js';

describe('findByPrefix', () => {
  it('returns first class matching first prefix', () => {
    expect(findByPrefix(['pt-4', 'p-2', 'text-sm'], ['pt-', 'p-'])).toBe('pt-4');
  });

  it('falls back to second prefix when first has no match', () => {
    expect(findByPrefix(['p-2', 'text-sm'], ['pt-', 'p-'])).toBe('p-2');
  });

  it('returns undefined when no prefix matches', () => {
    expect(findByPrefix(['text-sm', 'font-bold'], ['pt-', 'p-'])).toBeUndefined();
  });

  it('returns undefined for empty class list', () => {
    expect(findByPrefix([], ['pt-'])).toBeUndefined();
  });
});

describe('replaceByPrefix', () => {
  it('replaces existing class matching prefix', () => {
    expect(replaceByPrefix('text-sm font-bold', ['text-'], 'text-lg')).toBe('font-bold text-lg');
  });

  it('appends new class when no existing match', () => {
    expect(replaceByPrefix('font-bold', ['text-'], 'text-lg')).toBe('font-bold text-lg');
  });

  it('replaces only the matching class, leaves others', () => {
    expect(replaceByPrefix('pt-4 pr-2 pb-4 pl-2', ['pt-'], 'pt-6')).toBe('pr-2 pb-4 pl-2 pt-6');
  });

  it('handles multiple prefixes — removes all matches', () => {
    expect(replaceByPrefix('p-4 pt-2', ['pt-', 'p-'], 'pt-6')).toBe('pt-6');
  });

  it('handles empty class string', () => {
    expect(replaceByPrefix('', ['text-'], 'text-lg')).toBe('text-lg');
  });
});

describe('removeClass', () => {
  it('removes the specified class', () => {
    expect(removeClass('text-sm font-bold text-red-500', 'text-sm')).toBe('font-bold text-red-500');
  });

  it('returns unchanged string when class not found', () => {
    expect(removeClass('font-bold', 'text-sm')).toBe('font-bold');
  });

  it('handles removing the only class', () => {
    expect(removeClass('text-sm', 'text-sm')).toBe('');
  });

  it('does not remove partial matches', () => {
    expect(removeClass('text-sm text-sm-extra', 'text-sm')).toBe('text-sm-extra');
  });
});

describe('extractUnmapped', () => {
  const OWNED = ['font-', 'text-', 'leading-', 'tracking-', 'flex', 'flex-', 'grid', 'grid-', 'justify-', 'items-', 'gap-', 'p-', 'pt-', 'pr-', 'pb-', 'pl-', 'm-', 'mt-', 'mr-', 'mb-', 'ml-', 'opacity-', 'bg-', 'border', 'border-', 'rounded', 'rounded-'];

  it('returns classes not matching any owned prefix', () => {
    expect(extractUnmapped('text-sm hover:text-lg sr-only', OWNED)).toEqual(['hover:text-lg', 'sr-only']);
  });

  it('returns empty array when all classes are owned', () => {
    expect(extractUnmapped('text-sm font-bold p-4', OWNED)).toEqual([]);
  });

  it('returns all classes when none are owned', () => {
    expect(extractUnmapped('sr-only truncate', OWNED)).toEqual(['sr-only', 'truncate']);
  });

  it('handles empty string', () => {
    expect(extractUnmapped('', OWNED)).toEqual([]);
  });

  it('exact-match prefix "flex" owns the class "flex" itself', () => {
    expect(extractUnmapped('flex', OWNED)).toEqual([]);
  });

  it('exact-match prefix "flex" does not own "flex-wrap" (covered by flex- prefix)', () => {
    expect(extractUnmapped('flex-wrap', OWNED)).toEqual([]);
  });

  it('exact-match prefix "border" owns "border" itself', () => {
    expect(extractUnmapped('border', OWNED)).toEqual([]);
  });
});

describe('parseSide', () => {
  it('returns explicit side class when present', () => {
    expect(parseSide(['pt-4', 'pr-2', 'pb-4', 'pl-2'], 'pt-', 'p-')).toBe('pt-4');
  });

  it('derives explicit side from shorthand when no explicit present', () => {
    expect(parseSide(['p-4', 'text-sm'], 'pt-', 'p-')).toBe('pt-4');
  });

  it('prefers explicit side over shorthand', () => {
    expect(parseSide(['p-4', 'pt-6'], 'pt-', 'p-')).toBe('pt-6');
  });

  it('returns undefined when neither present', () => {
    expect(parseSide(['text-sm', 'font-bold'], 'pt-', 'p-')).toBeUndefined();
  });

  it('derives border-radius corner from shorthand', () => {
    expect(parseSide(['rounded-md'], 'rounded-tl-', 'rounded-')).toBe('rounded-tl-md');
  });
});
