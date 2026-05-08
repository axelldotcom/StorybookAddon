import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { SpacingSection } from './SpacingSection.js';
import type { TailwindTheme } from '../../types.js';

const theme: TailwindTheme = {
  colors: [],
  typography: [],
  border: [],
  sizing: [],
  layout: [],
  effects: [],
  spacing: [
    { className: 'p-4', value: '1rem' },
    { className: 'pt-4', value: '1rem' },
    { className: 'pr-4', value: '1rem' },
    { className: 'pb-4', value: '1rem' },
    { className: 'pl-4', value: '1rem' },
    { className: 'pt-8', value: '2rem' },
    { className: 'pr-8', value: '2rem' },
    { className: 'pb-8', value: '2rem' },
    { className: 'pl-8', value: '2rem' },
    { className: 'mt-4', value: '1rem' },
    { className: 'mr-4', value: '1rem' },
    { className: 'mb-4', value: '1rem' },
    { className: 'ml-4', value: '1rem' },
    { className: 'mt-8', value: '2rem' },
    { className: 'mr-8', value: '2rem' },
    { className: 'mb-8', value: '2rem' },
    { className: 'ml-8', value: '2rem' },
  ],
};

describe('SpacingSection', () => {
  it('renders Padding and Margin section headers', () => {
    render(<SpacingSection classes="" theme={theme} onChange={vi.fn()} />);
    expect(screen.getByText('Padding')).toBeInTheDocument();
    expect(screen.getByText('Margin')).toBeInTheDocument();
  });

  it('shows current padding-top from explicit class', () => {
    render(<SpacingSection classes="pt-4 text-sm" theme={theme} onChange={vi.fn()} />);
    const select = screen.getByTestId('select-pt') as HTMLSelectElement;
    expect(select.value).toBe('pt-4');
  });

  it('shows padding-top derived from shorthand p-4', () => {
    render(<SpacingSection classes="p-4 text-sm" theme={theme} onChange={vi.fn()} />);
    const select = screen.getByTestId('select-pt') as HTMLSelectElement;
    expect(select.value).toBe('pt-4');
  });

  it('shows current margin-top from explicit class', () => {
    render(<SpacingSection classes="mt-8" theme={theme} onChange={vi.fn()} />);
    const select = screen.getByTestId('select-mt') as HTMLSelectElement;
    expect(select.value).toBe('mt-8');
  });

  it('calls onChange with explicit sides when padding-top changes from explicit', () => {
    const onChange = vi.fn();
    render(<SpacingSection classes="pt-4 pr-4 pb-4 pl-4 flex" theme={theme} onChange={onChange} />);
    fireEvent.change(screen.getByTestId('select-pt'), { target: { value: 'pt-8' } });
    const result = onChange.mock.calls[0][0] as string;
    expect(result).toContain('pt-8');
    expect(result).toContain('pr-4');
    expect(result).toContain('pb-4');
    expect(result).toContain('pl-4');
    expect(result).toContain('flex');
    expect(result).not.toContain('p-4');
  });

  it('decomposes shorthand p-4 when one side changes', () => {
    const onChange = vi.fn();
    render(<SpacingSection classes="p-4 flex" theme={theme} onChange={onChange} />);
    fireEvent.change(screen.getByTestId('select-pt'), { target: { value: 'pt-8' } });
    const result = onChange.mock.calls[0][0] as string;
    expect(result).toContain('pt-8');
    expect(result).toContain('pr-4');
    expect(result).toContain('pb-4');
    expect(result).toContain('pl-4');
    expect(result).not.toContain('p-4');
    expect(result).toContain('flex');
  });

  it('calls onChange with new margin-top, preserving other classes', () => {
    const onChange = vi.fn();
    render(<SpacingSection classes="mt-4 text-sm" theme={theme} onChange={onChange} />);
    fireEvent.change(screen.getByTestId('select-mt'), { target: { value: 'mt-8' } });
    const result = onChange.mock.calls[0][0] as string;
    expect(result).toContain('mt-8');
    expect(result).toContain('text-sm');
    expect(result).not.toContain('mt-4');
  });
});
