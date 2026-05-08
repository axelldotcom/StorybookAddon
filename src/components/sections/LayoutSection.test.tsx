import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { LayoutSection } from './LayoutSection.js';
import type { TailwindTheme } from '../../types.js';

const theme: TailwindTheme = {
  colors: [],
  typography: [],
  border: [],
  sizing: [],
  layout: [],
  effects: [],
  spacing: [
    { className: 'gap-2', value: '0.5rem' },
    { className: 'gap-4', value: '1rem' },
    { className: 'gap-8', value: '2rem' },
  ],
};

describe('LayoutSection', () => {
  it('renders nothing when element has no flex or grid class', () => {
    const { container } = render(
      <LayoutSection classes="text-sm pt-4" theme={theme} onChange={vi.fn()} />,
    );
    expect(container.firstChild).toBeNull();
  });

  it('renders when flex is present', () => {
    render(<LayoutSection classes="flex text-sm" theme={theme} onChange={vi.fn()} />);
    expect(screen.getByText('Layout')).toBeInTheDocument();
  });

  it('renders when grid is present', () => {
    render(<LayoutSection classes="grid text-sm" theme={theme} onChange={vi.fn()} />);
    expect(screen.getByText('Layout')).toBeInTheDocument();
  });

  it('renders when inline-flex is present', () => {
    render(<LayoutSection classes="inline-flex" theme={theme} onChange={vi.fn()} />);
    expect(screen.getByText('Layout')).toBeInTheDocument();
  });

  it('highlights active direction button', () => {
    render(<LayoutSection classes="flex flex-col" theme={theme} onChange={vi.fn()} />);
    expect(screen.getByTestId('dir-flex-col')).toHaveStyle({ backgroundColor: '#1EA7FD' });
    expect(screen.getByTestId('dir-flex-row')).not.toHaveStyle({ backgroundColor: '#1EA7FD' });
  });

  it('highlights active justify button', () => {
    render(<LayoutSection classes="flex justify-center" theme={theme} onChange={vi.fn()} />);
    expect(screen.getByTestId('justify-justify-center')).toHaveStyle({ backgroundColor: '#1EA7FD' });
  });

  it('highlights active align button', () => {
    render(<LayoutSection classes="flex items-end" theme={theme} onChange={vi.fn()} />);
    expect(screen.getByTestId('align-items-end')).toHaveStyle({ backgroundColor: '#1EA7FD' });
  });

  it('shows current gap in dropdown', () => {
    render(<LayoutSection classes="flex gap-4" theme={theme} onChange={vi.fn()} />);
    const gapSelect = screen.getByTestId('select-gap') as HTMLSelectElement;
    expect(gapSelect.value).toBe('gap-4');
  });

  it('calls onChange with new direction, preserving other classes', () => {
    const onChange = vi.fn();
    render(<LayoutSection classes="flex flex-row text-sm" theme={theme} onChange={onChange} />);
    fireEvent.click(screen.getByTestId('dir-flex-col'));
    expect(onChange).toHaveBeenCalledWith('flex text-sm flex-col');
  });

  it('calls onChange with new justify, preserving other classes', () => {
    const onChange = vi.fn();
    render(<LayoutSection classes="flex justify-start" theme={theme} onChange={onChange} />);
    fireEvent.click(screen.getByTestId('justify-justify-end'));
    expect(onChange).toHaveBeenCalledWith('flex justify-end');
  });

  it('calls onChange with new gap from dropdown', () => {
    const onChange = vi.fn();
    render(<LayoutSection classes="flex gap-4" theme={theme} onChange={onChange} />);
    fireEvent.change(screen.getByTestId('select-gap'), { target: { value: 'gap-8' } });
    expect(onChange).toHaveBeenCalledWith('flex gap-8');
  });
});
