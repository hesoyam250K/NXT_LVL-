import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';

interface BottomSheetModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string | React.ReactNode;
  titleAccentColor?: string;
  children: React.ReactNode;
  maxWidthClass?: string; // 'max-w-sm' | 'max-w-lg' | 'max-w-xl'
  headerAction?: React.ReactNode;
}

const MAX_WIDTH_MAP: Record<string, string> = {
  'max-w-sm': 'sm:max-w-sm',
  'max-w-md': 'sm:max-w-md',
  'max-w-lg': 'sm:max-w-lg',
  'max-w-xl': 'sm:max-w-xl',
};

export const BottomSheetModal: React.FC<BottomSheetModalProps> = ({
  isOpen,
  onClose,
  title,
  titleAccentColor = 'var(--rpg-accent-hi)',
  children,
  maxWidthClass = 'max-w-lg',
  headerAction,
}) => {
  const [dragY, setDragY] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const gestureRef = useRef<{
    active: boolean;
    engaged: boolean;
    startX: number;
    startY: number;
    lastDy: number;
  }>({
    active: false,
    engaged: false,
    startX: 0,
    startY: 0,
    lastDy: 0,
  });
  const sheetRef = useRef<HTMLDivElement | null>(null);
  const contentRef = useRef<HTMLDivElement | null>(null);

  // Background body scroll locking with preserved scroll position
  useEffect(() => {
    if (!isOpen) return;

    const scrollY = window.scrollY;
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      document.body.style.overflow = originalOverflow;
      window.scrollTo(0, scrollY);
    };
  }, [isOpen]);

  // Reset drag state when opened/closed
  useEffect(() => {
    if (!isOpen) {
      setDragY(0);
      setIsDragging(false);
      gestureRef.current.active = false;
      gestureRef.current.engaged = false;
    }
  }, [isOpen]);

  // Handle Escape key (only if not already handled by an open child popover)
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !e.defaultPrevented) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const handleTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length !== 1) return;

    const target = e.target as HTMLElement | null;
    if (
      target?.closest(
        'input, textarea, select, option, [role="slider"], [data-no-sheet-drag="true"]'
      )
    ) {
      return;
    }

    // Check if touching inside a nested scrollable container that isn't at its top
    let cursor = target;
    while (cursor && cursor !== sheetRef.current) {
      if (cursor.scrollHeight > cursor.clientHeight + 2 && cursor.scrollTop > 2) {
        const overflowY = window.getComputedStyle(cursor).overflowY;
        if (overflowY === 'auto' || overflowY === 'scroll') {
          return;
        }
      }
      cursor = cursor.parentElement;
    }

    const contentEl = contentRef.current;
    if (contentEl && contentEl.scrollTop > 5) {
      return;
    }

    const touch = e.touches[0];
    gestureRef.current = {
      active: true,
      engaged: false,
      startX: touch.clientX,
      startY: touch.clientY,
      lastDy: 0,
    };
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    const g = gestureRef.current;
    if (!g.active || e.touches.length !== 1) return;

    const touch = e.touches[0];
    const dx = touch.clientX - g.startX;
    const dy = touch.clientY - g.startY;

    if (!g.engaged) {
      if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
      // Abort drag if scrolling up or swiping sideways
      if (dy <= 0 || Math.abs(dx) * 1.15 >= dy) {
        g.active = false;
        return;
      }
      // Double check internal content didn't scroll
      if (contentRef.current && contentRef.current.scrollTop > 2) {
        g.active = false;
        return;
      }
      g.engaged = true;
      setIsDragging(true);
    }

    if (g.engaged) {
      const clampedDy = Math.max(0, dy);
      g.lastDy = clampedDy;
      setDragY(clampedDy);
    }
  };

  const handleTouchEnd = () => {
    const g = gestureRef.current;
    if (!g.active) return;

    const wasEngaged = g.engaged;
    const deltaY = g.lastDy;
    g.active = false;
    g.engaged = false;
    setIsDragging(false);

    if (!wasEngaged) return;

    if (deltaY > 75) {
      setDragY(220);
      window.setTimeout(() => {
        setDragY(0);
        onClose();
      }, 110);
    } else {
      setDragY(0);
    }
  };

  if (!isOpen) return null;

  const smWidthClass = MAX_WIDTH_MAP[maxWidthClass] || 'sm:max-w-lg';

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/80 p-0 sm:p-4 backdrop-blur-[2px] animate-fade-in"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        ref={sheetRef}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onTouchCancel={handleTouchEnd}
        style={{
          transform: dragY > 0 ? `translate3d(0, ${dragY}px, 0)` : undefined,
          transition: isDragging ? 'none' : 'transform 180ms cubic-bezier(0.16, 1, 0.3, 1)',
        }}
        className={`rpg-panel w-full ${smWidthClass} max-h-[92dvh] sm:max-h-[88dvh] flex flex-col rounded-t-2xl sm:rounded-sm border-2 border-[var(--rpg-border-hi)] shadow-[6px_6px_0_var(--rpg-ink)] overflow-hidden`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Mobile Drag Handle Bar */}
        <div className="sm:hidden pt-2.5 pb-1 flex justify-center bg-[var(--rpg-surface)] cursor-grab active:cursor-grabbing select-none shrink-0">
          <div className="w-12 h-1.5 rounded-full bg-[var(--rpg-border-hi)] opacity-80" />
        </div>

        {/* Modal Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b-2 border-[var(--rpg-ink)] bg-[var(--rpg-surface)] shrink-0 select-none">
          <div className="flex items-center gap-2 min-w-0">
            {typeof title === 'string' ? (
              <h2
                className="font-display text-base sm:text-lg font-extrabold truncate"
                style={{ color: titleAccentColor }}
              >
                {title}
              </h2>
            ) : (
              title
            )}
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {headerAction}
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] min-w-[44px] flex items-center justify-center text-[var(--rpg-muted)] hover:text-[var(--rpg-text)] active:scale-95 transition-transform cursor-pointer"
              aria-label="Close modal"
              title="Close (Esc)"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Scrollable Modal Content */}
        <div
          ref={contentRef}
          className="flex-1 min-h-0 overflow-y-auto overscroll-contain touch-scroll p-4 pb-[calc(1.5rem+env(safe-area-inset-bottom,0px))] sm:pb-5"
        >
          {children}
        </div>
      </div>
    </div>,
    document.body
  );
};
