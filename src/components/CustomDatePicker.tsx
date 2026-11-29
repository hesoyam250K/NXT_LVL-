import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight, X } from 'lucide-react';
import {
  addDays,
  formatShortDate,
  getMonthGridDates,
  getTodayKey,
  MONTH_NAMES,
  parseDateKey,
  WEEKDAY_SINGLE,
} from '../utils/date';

interface CustomDatePickerProps {
  value: string; // YYYY-MM-DD or empty
  onChange: (value: string) => void;
  minDate?: string;
  placeholder?: string;
  label?: string;
  accentColor?: string;
  className?: string;
}

interface PopoverCoords {
  isMobile: boolean;
  left: number;
  top?: number;
  bottom?: number;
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
  const [coords, setCoords] = useState<PopoverCoords | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);

  const today = getTodayKey();
  const initialDate = value ? parseDateKey(value) : new Date();

  const [viewYear, setViewYear] = useState(initialDate.getFullYear());
  const [viewMonth, setViewMonth] = useState(initialDate.getMonth());

  // Keep view aligned with selected value when opened
  useEffect(() => {
    if (isOpen) {
      const d = value ? parseDateKey(value) : new Date();
      if (!isNaN(d.getTime())) {
        setViewYear(d.getFullYear());
        setViewMonth(d.getMonth());
      }
    }
  }, [value, isOpen]);

  const updatePosition = useCallback(() => {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const isMobile = vw < 640;

    if (isMobile) {
      setCoords({ isMobile: true, left: 0 });
      return;
    }

    const el = triggerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const popW = 320;
    const popH = 360;
    const margin = 12;
    const gap = 6;

    const spaceBelow = vh - rect.bottom - margin - gap;
    const spaceAbove = rect.top - margin - gap;
    const openUpward = spaceBelow < popH && spaceAbove > spaceBelow;

    const left = Math.max(margin, Math.min(rect.right - popW, vw - popW - margin));

    setCoords({
      isMobile: false,
      left,
      top: openUpward ? undefined : Math.min(rect.bottom + gap, vh - popH - margin),
      bottom: openUpward ? Math.max(margin, vh - rect.top + gap) : undefined,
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

  // Capture Escape so parent BottomSheetModal does not close simultaneously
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
    triggerRef.current?.focus();
  };

  const handleClear = (e: React.MouseEvent) => {
    e.stopPropagation();
    onChange('');
    setIsOpen(false);
  };

  const handleSetRelative = (offsetDays: number) => {
    onChange(addDays(today, offsetDays));
    setIsOpen(false);
    triggerRef.current?.focus();
  };

  const cells = getMonthGridDates(viewYear, viewMonth);
  const displayLabel = value ? formatShortDate(value) : null;

  return (
    <div className={`relative ${className}`}>
      {label && (
        <label className="block text-xs font-display font-bold text-[var(--rpg-muted)] mb-1.5">
          {label}
        </label>
      )}

      {/* Trigger Row */}
      <div className="flex items-stretch gap-1.5">
        <button
          ref={triggerRef}
          type="button"
          onClick={() => setIsOpen((prev) => !prev)}
          aria-haspopup="dialog"
          aria-expanded={isOpen}
          className={`flex-1 min-w-0 min-h-[44px] px-3 py-2 rpg-panel-inner flex items-center justify-between gap-2 text-left text-sm cursor-pointer select-none transition-colors ${
            isOpen ? 'border-[var(--rpg-accent)]' : 'border-[var(--rpg-border)]'
          }`}
          style={{ borderColor: isOpen ? accentColor : undefined }}
        >
          <div className="flex items-center gap-2 min-w-0">
            <CalendarIcon className="w-4 h-4 text-[var(--rpg-muted)] shrink-0" />
            {displayLabel ? (
              <span className="font-semibold text-[var(--rpg-text)] truncate font-mono-num">
                {displayLabel}{' '}
                <span className="text-xs text-[var(--rpg-muted)] font-normal">({value})</span>
              </span>
            ) : (
              <span className="text-[var(--rpg-muted)] truncate">{placeholder}</span>
            )}
          </div>
          {!value && (
            <span className="text-[10px] font-pixel text-[var(--rpg-muted)] shrink-0">SET</span>
          )}
        </button>

        {value && (
          <button
            type="button"
            onClick={handleClear}
            className="min-h-[44px] min-w-[44px] rpg-panel-inner flex items-center justify-center text-[var(--rpg-muted)] hover:text-[var(--rpg-danger)] transition-colors cursor-pointer shrink-0"
            title="Clear date"
            aria-label="Clear date"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Portaled Calendar Popover */}
      {isOpen &&
        coords &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Choose date"
            data-no-swipe="true"
            onClick={(e) => {
              e.stopPropagation();
              if (e.target === e.currentTarget) {
                setIsOpen(false);
              }
            }}
            onTouchStart={(e) => {
              if (e.target === e.currentTarget) {
                e.stopPropagation();
              }
            }}
            className={`fixed inset-0 z-[70] ${
              coords.isMobile ? 'bg-black/60 flex items-center justify-center p-4 animate-fade-in' : ''
            }`}
          >
            <div
              data-no-sheet-drag="true"
              onClick={(e) => e.stopPropagation()}
              style={
                coords.isMobile
                  ? undefined
                  : {
                      position: 'fixed',
                      left: `${coords.left}px`,
                      width: '320px',
                      top: coords.top !== undefined ? `${coords.top}px` : undefined,
                      bottom: coords.bottom !== undefined ? `${coords.bottom}px` : undefined,
                    }
              }
              className={`w-full max-w-xs sm:max-w-none bg-[var(--rpg-surface)] border-2 border-[var(--rpg-border-hi)] shadow-[6px_6px_0_var(--rpg-ink)] rounded-sm p-3.5 space-y-3 animate-comic-burst`}
            >
              {/* Header with Month & Year + Close */}
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={prevMonth}
                  className="min-h-[40px] min-w-[40px] flex items-center justify-center rpg-panel-inner text-[var(--rpg-text)] hover:text-[var(--rpg-accent-hi)] cursor-pointer"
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
                  className="min-h-[40px] min-w-[40px] flex items-center justify-center rpg-panel-inner text-[var(--rpg-text)] hover:text-[var(--rpg-accent-hi)] cursor-pointer"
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

              {/* Calendar Grid */}
              <div className="grid grid-cols-7 gap-1">
                {cells.map((dateKey, idx) => {
                  if (!dateKey) {
                    return <div key={`empty_${idx}`} className="min-h-[38px]" />;
                  }

                  const dayNumber = Number(dateKey.split('-')[2]);
                  const isSelected = value === dateKey;
                  const isToday = dateKey === today;
                  const isPast = minDate ? dateKey < minDate : false;

                  let cellStyle = 'bg-[var(--rpg-panel-inner)] text-[var(--rpg-text)] border border-transparent';
                  if (isSelected) {
                    cellStyle =
                      'bg-[var(--rpg-accent)] border border-[var(--rpg-ink)] text-[#08120e] font-extrabold shadow-[2px_2px_0_var(--rpg-ink)]';
                  } else if (isToday) {
                    cellStyle =
                      'bg-[var(--rpg-panel)] border border-[var(--rpg-gold)] text-[var(--rpg-gold-hi)] font-bold';
                  }

                  return (
                    <button
                      key={dateKey}
                      type="button"
                      disabled={isPast}
                      onClick={() => handleSelectDate(dateKey)}
                      className={`min-h-[38px] flex items-center justify-center text-xs font-mono-num rounded-xs transition-transform cursor-pointer ${cellStyle} ${
                        isPast ? 'opacity-25 cursor-not-allowed' : 'active:scale-95'
                      }`}
                    >
                      {dayNumber}
                    </button>
                  );
                })}
              </div>

              {/* Quick Shortcuts + Cancel */}
              <div className="pt-2 border-t border-[var(--rpg-border)] flex flex-wrap items-center justify-between gap-1.5 text-[11px] font-display font-bold">
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => handleSetRelative(0)}
                    className="min-h-[34px] px-2.5 rpg-panel-inner hover:text-[var(--rpg-accent-hi)] cursor-pointer"
                  >
                    Today
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSetRelative(1)}
                    className="min-h-[34px] px-2.5 rpg-panel-inner hover:text-[var(--rpg-accent-hi)] cursor-pointer"
                  >
                    Tomorrow
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSetRelative(7)}
                    className="min-h-[34px] px-2.5 rpg-panel-inner hover:text-[var(--rpg-accent-hi)] cursor-pointer"
                  >
                    +7d
                  </button>
                </div>

                <div className="flex items-center gap-1.5">
                  {value && (
                    <button
                      type="button"
                      onClick={handleClear}
                      className="min-h-[34px] px-2 text-[var(--rpg-danger)] hover:underline cursor-pointer"
                    >
                      Clear
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setIsOpen(false)}
                    className="min-h-[34px] px-2.5 rpg-panel-inner text-[var(--rpg-muted)] hover:text-[var(--rpg-text)] cursor-pointer"
                  >
                    Close
                  </button>
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};
