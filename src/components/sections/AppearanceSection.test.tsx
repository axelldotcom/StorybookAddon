import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { AppearanceSection } from './AppearanceSection.js';
import type { TailwindTheme } from '../../types.js';

const theme: TailwindTheme = {
  typography: [],
  spacing: [],
  sizing: [],
  layout: [],
  colors: [
    { className: 'bg-red-500', value: '#ef4444' },
    { className: 'bg-blue-500', value: '#3b82f6' },
    { className: 'border-red-500', value: '#ef4444' },
    { className: 'border-blue-500', value: '#3b82f6' },
    { className: 'text-red-500', value: '#ef4444' },
  ],
  effects: [
    { className: 'opacity-0', value: '0' },
    { className: 'opacity-50', value: '0.5' },
    { className: 'opacity-100', value: '1' },
  ],
  border: [
    { className: 'rounded-sm', value: '0.125rem' },
    { className: 'rounded-md', value: '0.375rem' },
    { className: 'rounded-lg', value: '0.5rem' },
    { className: 'border-0', value: '0px' },
    { className: 'border-2', value: '2px' },
    { className: 'border-4', value: '4px' },
  ],
};

describe('AppearanceSection', () => {
  it('renders Appearance section headers', () => {
    render(<AppearanceSection classes="" theme={theme} onChange={vi.fn()} />);
    expect(screen.getByText('Appearance')).toBeInTheDocument();
  });

  it('shows current opacity in dropdown', () => {
    render(<AppearanceSection classes="opacity-50 flex" theme={theme} onChange={vi.fn()} />);
    const select = screen.getByTestId('select-opacity') as HTMLSelectElement;
    expect(select.value).toBe('opacity-50');
  });

  it('shows current bg-color in dropdown', () => {
    render(<AppearanceSection classes="bg-red-500 flex" theme={theme} onChange={vi.fn()} />);
    const select = screen.getByTestId('select-bgColor') as HTMLSelectElement;
    expect(select.value).toBe('bg-red-500');
  });

  it('shows current border-color in dropdown', () => {
    render(<AppearanceSection classes="border-red-500 flex" theme={theme} onChange={vi.fn()} />);
    const select = screen.getByTestId('select-borderColor') as HTMLSelectElement;
    expect(select.value).toBe('border-red-500');
  });

  it('shows current border-top width from explicit class', () => {
    render(<AppearanceSection classes="border-t-2 flex" theme={theme} onChange={vi.fn()} />);
    const select = screen.getByTestId('select-border-t') as HTMLSelectElement;
    expect(select.value).toBe('border-t-2');
  });

  it('shows border-top width derived from shorthand border-2', () => {
    render(<AppearanceSection classes="border-2 flex" theme={theme} onChange={vi.fn()} />);
    const select = screen.getByTestId('select-border-t') as HTMLSelectElement;
    expect(select.value).toBe('border-t-2');
  });

  it('shows current rounded-tl from explicit class', () => {
    render(<AppearanceSection classes="rounded-tl-md flex" theme={theme} onChange={vi.fn()} />);
    const select = screen.getByTestId('select-rounded-tl') as HTMLSelectElement;
    expect(select.value).toBe('rounded-tl-md');
  });

  it('shows rounded-tl derived from shorthand rounded-md', () => {
    render(<AppearanceSection classes="rounded-md flex" theme={theme} onChange={vi.fn()} />);
    const select = screen.getByTestId('select-rounded-tl') as HTMLSelectElement;
    expect(select.value).toBe('rounded-tl-md');
  });

  it('calls onChange with new opacity', () => {
    const onChange = vi.fn();
    render(<AppearanceSection classes="opacity-50 flex" theme={theme} onChange={onChange} />);
    fireEvent.change(screen.getByTestId('select-opacity'), { target: { value: 'opacity-100' } });
    expect(onChange).toHaveBeenCalledWith('flex opacity-100');
  });

  it('calls onChange with new bg-color, preserving other classes', () => {
    const onChange = vi.fn();
    render(<AppearanceSection classes="bg-red-500 opacity-50 flex" theme={theme} onChange={onChange} />);
    fireEvent.change(screen.getByTestId('select-bgColor'), { target: { value: 'bg-blue-500' } });
    expect(onChange).toHaveBeenCalledWith('opacity-50 flex bg-blue-500');
  });

  it('decomposes border shorthand when one border-side changes', () => {
    const onChange = vi.fn();
    render(<AppearanceSection classes="border-2 flex" theme={theme} onChange={onChange} />);
    fireEvent.change(screen.getByTestId('select-border-t'), { target: { value: 'border-t-4' } });
    const result = onChange.mock.calls[0][0] as string;
    expect(result).toContain('border-t-4');
    expect(result).toContain('border-r-2');
    expect(result).toContain('border-b-2');
    expect(result).toContain('border-l-2');
    expect(result).not.toContain('border-2');
  });

  it('decomposes rounded shorthand when one corner changes', () => {
    const onChange = vi.fn();
    render(<AppearanceSection classes="rounded-md flex" theme={theme} onChange={onChange} />);
    fireEvent.change(screen.getByTestId('select-rounded-tl'), { target: { value: 'rounded-tl-lg' } });
    const result = onChange.mock.calls[0][0] as string;
    expect(result).toContain('rounded-tl-lg');
    expect(result).toContain('rounded-tr-md');
    expect(result).toContain('rounded-br-md');
    expect(result).toContain('rounded-bl-md');
    expect(result).not.toContain('rounded-md');
  });
});
