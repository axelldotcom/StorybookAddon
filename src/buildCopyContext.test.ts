import { describe, it, expect } from 'vitest';
import { buildCopyContext } from './buildCopyContext';

describe('buildCopyContext', () => {
  const base = {
    storyId: 'ui-button--default',
    fileName: '/src/components/ui/Button.stories.tsx',
    selectedTag: 'button',
    originalClasses: 'px-4 py-2 bg-primary text-white',
    editedClasses: 'px-6 py-2 bg-primary text-white rounded-lg',
    args: { variant: 'default', size: 'default' },
  };

  it('includes diff lines for added and removed classes', () => {
    const output = buildCopyContext(base);
    expect(output).toContain('- removed: px-4');
    expect(output).toContain('+ added:   px-6');
    expect(output).toContain('+ added:   rounded-lg');
    expect(output).not.toContain('- removed: py-2');
  });

  it('includes cross-axis propagation hints for each arg', () => {
    const output = buildCopyContext(base);
    expect(output).toContain('Cross-axis propagation hints');
    expect(output).toContain('variant="default"');
    expect(output).toContain('size="default"');
  });

  it('excludes event handler args (starting with "on")', () => {
    const output = buildCopyContext({ ...base, args: { onClick: () => {}, size: 'lg' } });
    expect(output).not.toContain('onClick');
    expect(output).toContain('size="lg"');
  });

  it('shows (no changes) when classes are identical', () => {
    const output = buildCopyContext({ ...base, editedClasses: base.originalClasses });
    expect(output).toContain('(no changes)');
  });

  it('omits propagation hints when no args', () => {
    const output = buildCopyContext({ ...base, args: {} });
    expect(output).not.toContain('Cross-axis propagation hints');
  });
});
