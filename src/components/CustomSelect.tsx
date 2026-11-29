import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronDown } from 'lucide-react';

export interface SelectOption {
  value: string;
  label: string;
  description?: string;
  color?: string;
}

interface CustomSelectProps {
  value: string;
  onChange: (value: string) => void;
  options: SelectOption[];
  placeholder?: string;
  label?: string;
  accentColor?: string;
  disabled?: boolean;
  className?: string;
}

interface MenuCoords {
  left: number;
  width: number;
  top?: number;
  bottom?: number;
  maxHeight: number;
  openUpward: boolean;
}

export const CustomSelect: React.FC<CustomSelectProps> = ({
  value,
  onChange,
  options,
  placeholder = 'Select option...',
  label,
  accentColor = 'var(--rpg-accent)',
  disabled = false,
  className = '',
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [coords, setCoords] = useState<MenuCoords | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const listboxRef = useRef<HTMLDivElement | null>(null);

  const selectedOption = options.find((opt) => opt.value === value);

  const updatePosition = useCallback(() => {
    const el = triggerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const margin = 10;
    const gap = 4;

    const spaceBelow = vh - rect.bottom - margin - gap;
    const spaceAbove = rect.top - margin - gap;
    const openUpward = spaceBelow < 180 && spaceAbove > spaceBelow;
    const availableSpace = openUpward ? spaceAbove : spaceBelow;
    const maxHeight = Math.max(140, Math.min(260, availableSpace));

    const width = Math.min(rect.width, vw - margin * 2);
    const left = Math.max(margin, Math.min(rect.left, vw - width - margin));

    setCoords({
      left,
      width,
      top: openUpward ? undefined : rect.bottom + gap,
      bottom: openUpward ? vh - rect.top + gap : undefined,
      maxHeight,
      openUpward,
    });
  }, []);

  useLayoutEffect(() => {
    if (!isOpen) return;
    updatePosition();
  }, [isOpen, updatePosition]);

  useEffect(() => {
    if (!isOpen) return;
    const handleReposition = () => updatePosition();
    window.addEventListener('resize', handleReposition);
    window.addEventListener('scroll', handleReposition, true);
    return () => {
      window.removeEventListener('resize', handleReposition);
      window.removeEventListener('scroll', handleReposition, true);
    };
  }, [isOpen, updatePosition]);

  // Close on Escape in capture phase so parent modal stays open
  useEffect(() => {
    if (!isOpen) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        setIsOpen(false);
        triggerRef.current?.focus();
      }
    };
    window.addEventListener('keydown', handleEsc, true);
    return () => window.removeEventListener('keydown', handleEsc, true);
  }, [isOpen]);

  // Keyboard navigation on trigger
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (disabled) return;
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      setIsOpen((prev) => !prev);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      setIsOpen(false);
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (!isOpen) {
        setIsOpen(true);
      } else {
        const currentIndex = options.findIndex((opt) => opt.value === value);
        if (currentIndex < options.length - 1) {
          onChange(options[currentIndex + 1].value);
        }
      }
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (!isOpen) {
        setIsOpen(true);
      } else {
        const currentIndex = options.findIndex((opt) => opt.value === value);
        if (currentIndex > 0) {
          onChange(options[currentIndex - 1].value);
        }
      }
    }
  };

  const handleSelect = (optValue: string) => {
    onChange(optValue);
    setIsOpen(false);
    triggerRef.current?.focus();
  };

  return (
    <div className={`relative ${className}`}>
      {label && (
        <label className="block text-xs font-display font-bold text-[var(--rpg-muted)] mb-1.5">
          {label}
        </label>
      )}

      {/* Trigger Button */}
      <button
        ref={triggerRef}
        type="button"
        disabled={disabled}
        onClick={() => setIsOpen((prev) => !prev)}
        onKeyDown={handleKeyDown}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        className={`w-full min-h-[44px] px-3 py-2 rpg-panel-inner flex items-center justify-between gap-2 text-left text-sm transition-colors cursor-pointer select-none ${
          disabled ? 'opacity-50 cursor-not-allowed' : ''
        } ${isOpen ? 'border-[var(--rpg-accent)]' : 'border-[var(--rpg-border)]'}`}
        style={{
          borderColor: isOpen ? accentColor : undefined,
        }}
      >
        <span className="truncate">
          {selectedOption ? (
            <span className="flex items-center gap-2">
              {selectedOption.color && (
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0 border border-[var(--rpg-ink)]"
                  style={{ backgroundColor: selectedOption.color }}
                />
              )}
              <span className="font-semibold text-[var(--rpg-text)]">
                {selectedOption.label}
              </span>
            </span>
          ) : (
            <span className="text-[var(--rpg-muted)]">{placeholder}</span>
          )}
        </span>
        <ChevronDown
          className={`w-4 h-4 text-[var(--rpg-muted)] transition-transform duration-150 shrink-0 ${
            isOpen ? 'rotate-180' : ''
          }`}
        />
      </button>

      {/* Portaled Dropdown Menu (never clipped inside modals/scroll containers) */}
      {isOpen &&
        coords &&
        createPortal(
          <div
            data-no-swipe="true"
            className="fixed inset-0 z-[70]"
            onClick={(e) => {
              e.stopPropagation();
              setIsOpen(false);
            }}
            onTouchStart={(e) => {
              if (e.target === e.currentTarget) {
                e.stopPropagation();
              }
            }}
          >
            <div
              ref={listboxRef}
              role="listbox"
              tabIndex={-1}
              data-no-sheet-drag="true"
              onClick={(e) => e.stopPropagation()}
              style={{
                position: 'fixed',
                left: `${coords.left}px`,
                width: `${coords.width}px`,
                top: coords.top !== undefined ? `${coords.top}px` : undefined,
                bottom: coords.bottom !== undefined ? `${coords.bottom}px` : undefined,
                maxHeight: `${coords.maxHeight}px`,
              }}
              className="overflow-y-auto overscroll-contain touch-scroll bg-[var(--rpg-surface)] border-2 border-[var(--rpg-border-hi)] shadow-[4px_4px_0_var(--rpg-ink)] rounded-sm p-1 space-y-0.5 animate-fade-in"
            >
              {options.map((opt) => {
                const isSelected = opt.value === value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    onClick={() => handleSelect(opt.value)}
                    className={`w-full text-left min-h-[42px] px-2.5 py-2 rounded-xs flex items-center justify-between gap-2 text-xs sm:text-sm cursor-pointer transition-colors ${
                      isSelected
                        ? 'bg-[var(--rpg-panel)] font-bold text-[var(--rpg-accent-hi)]'
                        : 'text-[var(--rpg-text)] hover:bg-[var(--rpg-panel-inner)]'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      {opt.color && (
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0 border border-[var(--rpg-ink)]"
                          style={{ backgroundColor: opt.color }}
                        />
                      )}
                      <div className="min-w-0">
                        <p className="truncate font-medium">{opt.label}</p>
                        {opt.description && (
                          <p className="text-[11px] text-[var(--rpg-muted)] truncate">
                            {opt.description}
                          </p>
                        )}
                      </div>
                    </div>
                    {isSelected && (
                      <Check className="w-4 h-4 text-[var(--rpg-accent-hi)] shrink-0" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};
