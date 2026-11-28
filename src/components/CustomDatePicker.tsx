import React, { useEffect, useRef, useState } from 'react';
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight, X } from 'lucide-react';
import { formatShortDate, getMonthGridDates, getTodayKey, MONTH_NAMES, WEEKDAY_SINGLE } from '../utils/date';

interface CustomDatePickerProps {
  value: string; // YYYY-MM-DD or empty
  onChange: (value: string) => void;
  minDate?: string;
  placeholder?: string;
  label?: string;
  accentColor?: string;
  className?: string;
}

export const CustomDatePicker: React.FC<CustomDatePickerProps> = ({
  value,
  onChange,
  minDate,
  placeholder = 'Select date...',
  label,
  accentColor = 'var(--rpg-accent)',
  className = '',
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const today = getTodayKey();
  const initialDate = value ? new Date(value + 'T00:00:00') : new Date();

  const [viewYear, setViewYear] = useState(initialDate.getFullYear());
  const [viewMonth, setViewMonth] = useState(initialDate.getMonth());

  // Keep view aligned with value when opened
  useEffect(() => {
    if (value && isOpen) {
      const d = new Date(value + 'T00:00:00');
      if (!isNaN(d.getTime())) {
        setViewYear(d.getFullYear());
        setViewMonth(d.getMonth());
      }
    }
  }, [value, isOpen]);

  // Click outside listener
  useEffect(() => {
    if (!isOpen) return;
    const handleClickOutside = (e: MouseEvent | TouchEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('touchstart', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('touchstart', handleClickOutside);
    };
  }, [isOpen]);

  const prevMonth = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const nextMonth = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const handleSelectDate = (dateKey: string) => {
    onChange(dateKey);
    setIsOpen(false);
  };

  const handleClear = (e: React.MouseEvent) => {
    e.stopPropagation();
    onChange('');
  };

  const handleSetRelative = (offsetDays: number) => {
    const d = new Date();
    d.setDate(d.getDate() + offsetDays);
    const key = d.toISOString().slice(0, 10);
    onChange(key);
    setIsOpen(false);
  };

  const cells = getMonthGridDates(viewYear, viewMonth);

  const displayLabel = value ? formatShortDate(value) : null;

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      {label && (
        <label className="block text-xs font-display font-bold text-[var(--rpg-muted)] mb-1.5">
          {label}
        </label>
      )}

      {/* Trigger Button */}
      <div
        onClick={() => setIsOpen((prev) => !prev)}
        className={`w-full min-h-[44px] px-3 py-2 rpg-panel-inner flex items-center justify-between gap-2 text-left text-sm cursor-pointer select-none transition-colors ${
          isOpen ? 'border-[var(--rpg-accent)]' : 'border-[var(--rpg-border)]'
        }`}
        style={{ borderColor: isOpen ? accentColor : undefined }}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <CalendarIcon className="w-4 h-4 text-[var(--rpg-muted)] shrink-0" />
          {displayLabel ? (
            <span className="font-semibold text-[var(--rpg-text)] truncate font-mono-num">
              {displayLabel} <span className="text-xs text-[var(--rpg-muted)] font-normal">({value})</span>
            </span>
          ) : (
            <span className="text-[var(--rpg-muted)]">{placeholder}</span>
          )}
        </div>

        {value ? (
          <button
            type="button"
            onClick={handleClear}
            className="min-h-[32px] min-w-[32px] flex items-center justify-center text-[var(--rpg-muted)] hover:text-[var(--rpg-danger)] transition-colors"
            title="Clear date"
            aria-label="Clear date"
          >
            <X className="w-4 h-4" />
          </button>
        ) : (
          <span className="text-xs font-pixel text-[var(--rpg-muted)]">SET</span>
        )}
      </div>

      {/* Date Picker Dropdown Popover */}
      {isOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="absolute z-50 left-0 right-0 sm:left-auto sm:right-0 sm:w-80 mt-1 p-3 bg-[var(--rpg-surface)] border-2 border-[var(--rpg-border-hi)] shadow-[4px_4px_0_var(--rpg-ink)] rounded-sm space-y-3 animate-comic-burst"
        >
          {/* Month & Year Navigation Header */}
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={prevMonth}
              className="min-h-[36px] min-w-[36px] flex items-center justify-center rpg-panel-inner text-[var(--rpg-text)] hover:text-[var(--rpg-accent-hi)]"
              aria-label="Previous month"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <p className="font-display font-extrabold text-sm text-[var(--rpg-text)]">
              {MONTH_NAMES[viewMonth]} {viewYear}
            </p>
            <button
              type="button"
              onClick={nextMonth}
              className="min-h-[36px] min-w-[36px] flex items-center justify-center rpg-panel-inner text-[var(--rpg-text)] hover:text-[var(--rpg-accent-hi)]"
              aria-label="Next month"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {/* Weekday Labels */}
          <div className="grid grid-cols-7 gap-1 text-center font-pixel text-[10px] text-[var(--rpg-muted)]">
            {WEEKDAY_SINGLE.map((d, i) => (
              <span key={i} className="py-0.5">
                {d}
              </span>
            ))}
          </div>

          {/* Calendar Day Cells */}
          <div className="grid grid-cols-7 gap-1">
            {cells.map((dateKey, idx) => {
              if (!dateKey) {
                return <div key={`empty_${idx}`} className="min-h-[36px]" />;
              }

              const dayNumber = Number(dateKey.split('-')[2]);
              const isSelected = value === dateKey;
              const isToday = dateKey === today;
              const isPast = minDate ? dateKey < minDate : false;

              let cellStyle = 'bg-[var(--rpg-panel-inner)] text-[var(--rpg-text)]';
              if (isSelected) {
                cellStyle = 'bg-[var(--rpg-accent)] text-[#08120e] font-extrabold shadow-[2px_2px_0_var(--rpg-ink)]';
              } else if (isToday) {
                cellStyle = 'bg-[var(--rpg-surface)] border border-[var(--rpg-gold)] text-[var(--rpg-gold-hi)] font-bold';
              }

              return (
                <button
                  key={dateKey}
                  type="button"
                  disabled={isPast}
                  onClick={() => handleSelectDate(dateKey)}
                  className={`min-h-[36px] flex items-center justify-center text-xs font-mono-num rounded-xs transition-colors cursor-pointer ${cellStyle} ${
                    isPast ? 'opacity-25 cursor-not-allowed' : 'hover:scale-105 active:scale-95'
                  }`}
                >
                  {dayNumber}
                </button>
              );
            })}
          </div>

          {/* Quick Shortcuts */}
          <div className="pt-2 border-t border-[var(--rpg-border)] flex items-center justify-between gap-1 text-[11px] font-display font-bold">
            <button
              type="button"
              onClick={() => handleSetRelative(0)}
              className="px-2 py-1 rpg-panel-inner hover:text-[var(--rpg-accent-hi)]"
            >
              Today
            </button>
            <button
              type="button"
              onClick={() => handleSetRelative(1)}
              className="px-2 py-1 rpg-panel-inner hover:text-[var(--rpg-accent-hi)]"
            >
              Tomorrow
            </button>
            <button
              type="button"
              onClick={() => handleSetRelative(7)}
              className="px-2 py-1 rpg-panel-inner hover:text-[var(--rpg-accent-hi)]"
            >
              +7 Days
            </button>
            {value && (
              <button
                type="button"
                onClick={handleClear}
                className="px-2 py-1 text-[var(--rpg-danger)] hover:underline"
              >
                Clear
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
