import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ClassEditor } from './ClassEditor';
import type { TailwindTheme } from '../types';

const theme: TailwindTheme = {
  colors: [
    { className: 'text-primary', value: 'var(--primary)' },
    { className: 'bg-primary', value: 'var(--primary)' },
    { className: 'text-secondary', value: '#6B7280' },
  ],
  spacing: [
    { className: 'p-4', value: '1rem' },
    { className: 'mx-4', value: '1rem' },
  ],
  border: [{ className: 'rounded-md', value: '0.375rem' }],
  typography: [{ className: 'text-sm', value: '0.875rem' }],
  sizing: [{ className: 'w-4', value: '1rem' }],
  layout: [
    { className: 'flex', value: '' },
    { className: 'items-center', value: '' },
  ],
  effects: [{ className: 'opacity-50', value: '0.5' }],
};

describe('ClassEditor', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('renders classes grouped into sections', () => {
    render(
      <ClassEditor
        classes="text-primary p-4 flex rounded-md"
        theme={theme}
        onChange={vi.fn()}
      />
    );
    expect(screen.getByText('Colors')).toBeInTheDocument();
    expect(screen.getByText('Spacing')).toBeInTheDocument();
    expect(screen.getByText('Border')).toBeInTheDocument();
    expect(screen.getByText('Layout')).toBeInTheDocument();
  });

  it('shows class chips in their correct group', () => {
    render(
      <ClassEditor
        classes="text-primary p-4 flex"
        theme={theme}
        onChange={vi.fn()}
      />
    );
    // text-primary is a color class
    const colorsSection = screen.getByTestId('group-colors');
    expect(colorsSection).toHaveTextContent('text-primary');
    // p-4 is spacing
    const spacingSection = screen.getByTestId('group-spacing');
    expect(spacingSection).toHaveTextContent('p-4');
    // flex is layout
    const layoutSection = screen.getByTestId('group-layout');
    expect(layoutSection).toHaveTextContent('flex');
  });

  it('unrecognized classes go into Other group', () => {
    render(
      <ClassEditor
        classes="hover:scale-105 unknown-class"
        theme={theme}
        onChange={vi.fn()}
      />
    );
    const otherSection = screen.getByTestId('group-other');
    expect(otherSection).toHaveTextContent('hover:scale-105');
    expect(otherSection).toHaveTextContent('unknown-class');
  });

  it('shows badge count with number of active classes per group', () => {
    render(
      <ClassEditor
        classes="text-primary text-secondary p-4"
        theme={theme}
        onChange={vi.fn()}
      />
    );
    // Colors group has 2 active classes
    expect(screen.getByTestId('badge-colors')).toHaveTextContent('2');
    // Spacing group has 1
    expect(screen.getByTestId('badge-spacing')).toHaveTextContent('1');
  });

  it('collapses and expands a group on header click', async () => {
    render(
      <ClassEditor
        classes="text-primary"
        theme={theme}
        onChange={vi.fn()}
      />
    );
    const colorsHeader = screen.getByTestId('header-colors');
    // Initially open — group body visible
    expect(screen.getByTestId('group-colors')).toBeInTheDocument();
    await userEvent.click(colorsHeader);
    // After click — group body hidden
    expect(screen.queryByTestId('group-colors')).not.toBeInTheDocument();
  });

  it('removes a class when × is clicked', async () => {
    const onChange = vi.fn();
    render(
      <ClassEditor
        classes="text-primary p-4"
        theme={theme}
        onChange={onChange}
      />
    );
    await userEvent.click(screen.getByTestId('remove-text-primary'));
    expect(onChange).toHaveBeenCalledWith('p-4');
  });

  it('shows badge 0 for groups with no active classes', () => {
    render(
      <ClassEditor
        classes="text-primary"
        theme={theme}
        onChange={vi.fn()}
      />
    );
    // Spacing has 0 active classes — badge shows 0
    expect(screen.getByTestId('badge-spacing')).toHaveTextContent('0');
  });

  it('renders flat chip list when theme is null', () => {
    render(
      <ClassEditor
        classes="text-primary p-4 flex"
        theme={null}
        onChange={vi.fn()}
      />
    );
    // No group headers
    expect(screen.queryByTestId('header-colors')).not.toBeInTheDocument();
    // All chips visible as flat list
    expect(screen.getByText('text-primary')).toBeInTheDocument();
    expect(screen.getByText('p-4')).toBeInTheDocument();
    expect(screen.getByText('flex')).toBeInTheDocument();
  });

  it('restores collapse state from localStorage on remount', async () => {
    const { unmount } = render(
      <ClassEditor
        classes="text-primary"
        theme={theme}
        onChange={vi.fn()}
      />
    );
    // Collapse the Colors group
    await userEvent.click(screen.getByTestId('header-colors'));
    // Verify collapsed (body gone)
    expect(screen.queryByTestId('group-colors')).not.toBeInTheDocument();
    // Unmount and remount
    unmount();
    render(
      <ClassEditor
        classes="text-primary"
        theme={theme}
        onChange={vi.fn()}
      />
    );
    // Colors group should still be collapsed (localStorage restored)
    expect(screen.queryByTestId('group-colors')).not.toBeInTheDocument();
  });
});
