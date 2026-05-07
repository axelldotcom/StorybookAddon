import React, { useState, useRef, useEffect, useCallback } from 'react';
import type { ResolvedClass } from '../types.js';

interface ComboboxProps {
  value: string;
  candidates: ResolvedClass[];
  isColorGroup: boolean;
  onConfirm: (className: string) => void;
  onCancel: () => void;
  autoFocus?: boolean;
  allowFreeText?: boolean;
}

function isDirectColor(value: string): boolean {
  return /^(#|rgb|hsl|oklch|color\()/.test(value.trim());
}

export const Combobox: React.FC<ComboboxProps> = ({
  value,
  candidates,
  isColorGroup,
  onConfirm,
  onCancel,
  autoFocus = true,
  allowFreeText = false,
}) => {
  const [input, setInput] = useState(value);
  const [highlighted, setHighlighted] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const filtered = candidates
    .filter(c => c.className.includes(input))
    .slice(0, 8);

  useEffect(() => {
    if (autoFocus) inputRef.current?.focus();
  }, [autoFocus]);

  useEffect(() => {
    setHighlighted(0);
  }, [input]);

  const confirm = useCallback((className: string) => {
    if (className.trim()) onConfirm(className.trim());
  }, [onConfirm]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlighted(h => Math.min(h + 1, filtered.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlighted(h => Math.max(h - 1, 0));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const target = filtered[highlighted];
      if (target) {
        confirm(target.className);
      } else if (allowFreeText && input.trim()) {
        confirm(input);
      }
    } else if (e.key === 'Escape') {
      e.preventDefault();
      onCancel();
    }
  };

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        onCancel();
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [onCancel]);

  return (
    <div ref={containerRef} style={{ position: 'relative', display: 'inline-block' }}>
      <input
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={filtered.length > 0}
        ref={inputRef}
        value={input}
        onChange={e => setInput(e.target.value)}
        onKeyDown={handleKeyDown}
        style={{
          border: '1px solid #1EA7FD',
          borderRadius: 4,
          padding: '2px 8px',
          fontFamily: 'monospace',
          fontSize: 11,
          width: 160,
          outline: 'none',
        }}
      />
      {filtered.length > 0 && (
        <ul
          style={{
            position: 'absolute',
            top: '100%',
            left: 0,
            zIndex: 100,
            background: '#fff',
            border: '1px solid #ddd',
            borderRadius: 4,
            margin: 0,
            padding: 0,
            listStyle: 'none',
            maxHeight: 200,
            overflowY: 'auto',
            minWidth: 220,
            boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
          }}
        >
          {filtered.map((c, i) => (
            <li
              key={c.className}
              onMouseDown={e => { e.preventDefault(); confirm(c.className); }}
              onMouseEnter={() => setHighlighted(i)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                padding: '4px 8px',
                cursor: 'pointer',
                backgroundColor: i === highlighted ? 'rgba(30, 167, 253, 0.1)' : 'transparent',
                fontFamily: 'monospace',
                fontSize: 11,
              }}
            >
              {isColorGroup && isDirectColor(c.value) && (
                <span
                  data-testid={`color-swatch-${c.className}`}
                  style={{
                    display: 'inline-block',
                    width: 16,
                    height: 16,
                    borderRadius: 2,
                    border: '1px solid #ddd',
                    backgroundColor: c.value,
                    flexShrink: 0,
                  }}
                />
              )}
              <span style={{ color: '#333' }}>{c.className}</span>
              {c.value && (
                <span style={{ color: '#999', marginLeft: 'auto', fontSize: 10 }}>{c.value}</span>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};
