import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { TypographySection } from './TypographySection.js';
import type { TailwindTheme } from '../../types.js';

const theme: TailwindTheme = {
  colors: [
    { className: 'text-red-500', value: '#ef4444' },
    { className: 'text-blue-500', value: '#3b82f6' },
    { className: 'bg-red-500', value: '#ef4444' },
    { className: 'border-red-500', value: '#ef4444' },
  ],
  typography: [
    { className: 'text-sm', value: '0.875rem' },
    { className: 'text-lg', value: '1.125rem' },
    { className: 'font-sans', value: 'ui-sans-serif, system-ui' },
    { className: 'font-mono', value: 'ui-monospace' },
    { className: 'font-bold', value: '700' },
    { className: 'font-normal', value: '400' },
    { className: 'leading-tight', value: '1.25' },
    { className: 'leading-normal', value: '1.5' },
    { className: 'tracking-tight', value: '-0.025em' },
    { className: 'tracking-wide', value: '0.025em' },
  ],
  spacing: [],
  border: [],
  sizing: [],
  layout: [],
  effects: [],
};

describe('TypographySection', () => {
  it('renders the Typography section header', () => {
    render(<TypographySection classes="" theme={theme} onChange={vi.fn()} />);
    expect(screen.getByText('Typography')).toBeInTheDocument();
  });

  it('shows current font-size in the Size dropdown', () => {
    render(<TypographySection classes="text-sm flex" theme={theme} onChange={vi.fn()} />);
    const sizeSelect = screen.getByTestId('select-fontSize') as HTMLSelectElement;
    expect(sizeSelect.value).toBe('text-sm');
  });

  it('shows current text-color in the Color dropdown', () => {
    render(<TypographySection classes="text-red-500 flex" theme={theme} onChange={vi.fn()} />);
    const colorSelect = screen.getByTestId('select-textColor') as HTMLSelectElement;
    expect(colorSelect.value).toBe('text-red-500');
  });

  it('shows current font-weight in the Weight dropdown', () => {
    render(<TypographySection classes="font-bold flex" theme={theme} onChange={vi.fn()} />);
    const weightSelect = screen.getByTestId('select-fontWeight') as HTMLSelectElement;
    expect(weightSelect.value).toBe('font-bold');
  });

  it('shows current font-family in the Font dropdown', () => {
    render(<TypographySection classes="font-sans flex" theme={theme} onChange={vi.fn()} />);
    const familySelect = screen.getByTestId('select-fontFamily') as HTMLSelectElement;
    expect(familySelect.value).toBe('font-sans');
  });

  it('highlights active text-align button', () => {
    render(<TypographySection classes="text-center flex" theme={theme} onChange={vi.fn()} />);
    const centerBtn = screen.getByTestId('align-text-center');
    expect(centerBtn).toHaveStyle({ backgroundColor: '#1EA7FD' });
  });

  it('calls onChange with new font-size when dropdown changes', () => {
    const onChange = vi.fn();
    render(<TypographySection classes="text-sm font-bold flex" theme={theme} onChange={onChange} />);
    fireEvent.change(screen.getByTestId('select-fontSize'), { target: { value: 'text-lg' } });
    expect(onChange).toHaveBeenCalledWith('font-bold flex text-lg');
  });

  it('calls onChange preserving other classes when text-color changes', () => {
    const onChange = vi.fn();
    render(<TypographySection classes="text-sm text-red-500 flex" theme={theme} onChange={onChange} />);
    fireEvent.change(screen.getByTestId('select-textColor'), { target: { value: 'text-blue-500' } });
    expect(onChange).toHaveBeenCalledWith('text-sm flex text-blue-500');
  });

  it('calls onChange with text-align class when align button clicked', () => {
    const onChange = vi.fn();
    render(<TypographySection classes="text-sm" theme={theme} onChange={onChange} />);
    fireEvent.click(screen.getByTestId('align-text-right'));
    expect(onChange).toHaveBeenCalledWith('text-sm text-right');
  });

  it('calls onChange replacing old align when new align button clicked', () => {
    const onChange = vi.fn();
    render(<TypographySection classes="text-sm text-left" theme={theme} onChange={onChange} />);
    fireEvent.click(screen.getByTestId('align-text-center'));
    expect(onChange).toHaveBeenCalledWith('text-sm text-center');
  });

  it('does not remove font-weight when font-family changes', () => {
    const onChange = vi.fn();
    render(<TypographySection classes="font-sans font-bold" theme={theme} onChange={onChange} />);
    fireEvent.change(screen.getByTestId('select-fontFamily'), { target: { value: 'font-mono' } });
    expect(onChange).toHaveBeenCalledWith('font-bold font-mono');
  });

  it('does not remove font-family when font-weight changes', () => {
    const onChange = vi.fn();
    render(<TypographySection classes="font-sans font-bold" theme={theme} onChange={onChange} />);
    fireEvent.change(screen.getByTestId('select-fontWeight'), { target: { value: 'font-normal' } });
    expect(onChange).toHaveBeenCalledWith('font-sans font-normal');
  });
});
