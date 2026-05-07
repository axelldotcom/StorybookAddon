import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Combobox } from './Combobox';

const candidates = [
  { className: 'text-primary', value: 'var(--primary)' },
  { className: 'text-secondary', value: '#6B7280' },
  { className: 'text-destructive', value: 'var(--destructive)' },
  { className: 'text-sm', value: '0.875rem' },
];

describe('Combobox', () => {
  it('renders input with initial value', () => {
    render(
      <Combobox
        value="text-primary"
        candidates={candidates}
        isColorGroup={false}
        onConfirm={vi.fn()}
        onCancel={vi.fn()}
      />
    );
    expect(screen.getByRole('combobox')).toHaveValue('text-primary');
  });

  it('filters candidates by typed substring', async () => {
    render(
      <Combobox
        value=""
        candidates={candidates}
        isColorGroup={false}
        onConfirm={vi.fn()}
        onCancel={vi.fn()}
      />
    );
    await userEvent.type(screen.getByRole('combobox'), 'sec');
    expect(screen.getByText('text-secondary')).toBeInTheDocument();
    expect(screen.queryByText('text-primary')).not.toBeInTheDocument();
  });

  it('calls onConfirm with selected candidate on Enter', async () => {
    const onConfirm = vi.fn();
    render(
      <Combobox
        value=""
        candidates={candidates}
        isColorGroup={false}
        onConfirm={onConfirm}
        onCancel={vi.fn()}
      />
    );
    await userEvent.type(screen.getByRole('combobox'), 'primary');
    await userEvent.keyboard('{ArrowDown}{Enter}');
    expect(onConfirm).toHaveBeenCalledWith('text-primary');
  });

  it('calls onCancel on Escape', async () => {
    const onCancel = vi.fn();
    render(
      <Combobox
        value="text-primary"
        candidates={candidates}
        isColorGroup={false}
        onConfirm={vi.fn()}
        onCancel={onCancel}
      />
    );
    await userEvent.keyboard('{Escape}');
    expect(onCancel).toHaveBeenCalled();
  });

  it('shows resolved value alongside class name', async () => {
    render(
      <Combobox
        value=""
        candidates={candidates}
        isColorGroup={false}
        onConfirm={vi.fn()}
        onCancel={vi.fn()}
      />
    );
    await userEvent.type(screen.getByRole('combobox'), 'sm');
    expect(screen.getByText('0.875rem')).toBeInTheDocument();
  });

  it('shows color swatch for direct color values when isColorGroup', async () => {
    render(
      <Combobox
        value=""
        candidates={candidates}
        isColorGroup={true}
        onConfirm={vi.fn()}
        onCancel={vi.fn()}
      />
    );
    await userEvent.type(screen.getByRole('combobox'), 'secondary');
    const swatch = screen.getByTestId('color-swatch-text-secondary');
    expect(swatch).toHaveStyle({ backgroundColor: '#6B7280' });
  });

  it('does not show swatch for var() color values', async () => {
    render(
      <Combobox
        value=""
        candidates={candidates}
        isColorGroup={true}
        onConfirm={vi.fn()}
        onCancel={vi.fn()}
      />
    );
    await userEvent.type(screen.getByRole('combobox'), 'primary');
    expect(screen.queryByTestId('color-swatch-text-primary')).not.toBeInTheDocument();
  });
});
