import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { PropertyPanel } from './PropertyPanel.js';
import type { TailwindTheme } from '../types.js';

const theme: TailwindTheme = {
  colors: [
    { className: 'text-red-500', value: '#ef4444' },
    { className: 'bg-blue-500', value: '#3b82f6' },
    { className: 'border-red-500', value: '#ef4444' },
  ],
  typography: [
    { className: 'text-sm', value: '0.875rem' },
    { className: 'font-bold', value: '700' },
    { className: 'leading-tight', value: '1.25' },
    { className: 'tracking-wide', value: '0.025em' },
  ],
  spacing: [
    { className: 'pt-4', value: '1rem' },
    { className: 'pr-4', value: '1rem' },
    { className: 'pb-4', value: '1rem' },
    { className: 'pl-4', value: '1rem' },
    { className: 'gap-4', value: '1rem' },
  ],
  border: [
    { className: 'rounded-md', value: '0.375rem' },
    { className: 'border-2', value: '2px' },
  ],
  sizing: [],
  layout: [
    { className: 'flex', value: '' },
  ],
  effects: [
    { className: 'opacity-50', value: '0.5' },
    { className: 'opacity-100', value: '1' },
  ],
};

describe('PropertyPanel', () => {
  it('renders all four section headers when theme provided', () => {
    render(<PropertyPanel classes="flex text-sm pt-4 opacity-50" theme={theme} onChange={vi.fn()} />);
    expect(screen.getByText('Typography')).toBeInTheDocument();
    expect(screen.getByText('Layout')).toBeInTheDocument();
    expect(screen.getByText('Padding')).toBeInTheDocument();
    expect(screen.getByText('Appearance')).toBeInTheDocument();
  });

  it('renders unrecognized classes in UnmappedChips', () => {
    render(
      <PropertyPanel classes="flex text-sm hover:bg-red-500 md:pt-4" theme={theme} onChange={vi.fn()} />,
    );
    expect(screen.getByText('hover:bg-red-500')).toBeInTheDocument();
    expect(screen.getByText('md:pt-4')).toBeInTheDocument();
  });

  it('does not render recognized classes in UnmappedChips', () => {
    render(
      <PropertyPanel classes="flex text-sm hover:bg-red-500" theme={theme} onChange={vi.fn()} />,
    );
    expect(screen.queryByText('flex')).not.toBeInTheDocument();
    expect(screen.queryByText('text-sm')).not.toBeInTheDocument();
  });

  it('removes unmapped chip and calls onChange', () => {
    const onChange = vi.fn();
    render(
      <PropertyPanel classes="flex hover:bg-red-500" theme={theme} onChange={onChange} />,
    );
    fireEvent.click(screen.getByTestId('remove-unmapped-hover:bg-red-500'));
    expect(onChange).toHaveBeenCalledWith('flex');
  });

  it('renders flat chip list for all classes when theme is null', () => {
    render(<PropertyPanel classes="flex text-sm hover:bg-red-500" theme={null} onChange={vi.fn()} />);
    expect(screen.getByText('flex')).toBeInTheDocument();
    expect(screen.getByText('text-sm')).toBeInTheDocument();
    expect(screen.getByText('hover:bg-red-500')).toBeInTheDocument();
    expect(screen.queryByText('Typography')).not.toBeInTheDocument();
  });

  it('does not render LayoutSection when no flex/grid class', () => {
    render(<PropertyPanel classes="text-sm pt-4" theme={theme} onChange={vi.fn()} />);
    expect(screen.queryByText('Layout')).not.toBeInTheDocument();
  });

  it('propagates onChange from a section correctly', () => {
    const onChange = vi.fn();
    render(<PropertyPanel classes="flex opacity-50 text-sm" theme={theme} onChange={onChange} />);
    fireEvent.change(screen.getByTestId('select-opacity'), { target: { value: 'opacity-100' } });
    const result = onChange.mock.calls[0][0] as string;
    expect(result).toContain('opacity-100');
    expect(result).toContain('flex');
    expect(result).toContain('text-sm');
    expect(result).not.toContain('opacity-50');
  });
});
