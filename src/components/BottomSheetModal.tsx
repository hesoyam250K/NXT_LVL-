import React, { useEffect, useRef, useState, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';

interface BottomSheetModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string | React.ReactNode;
  titleAccentColor?: string;
  children: React.ReactNode;
  maxWidthClass?: string; // e.g. 'max-w-lg', 'max-w-xl'
  isDirty?: boolean;
  headerAction?: React.ReactNode;
}

export const BottomSheetModal: React.FC<BottomSheetModalProps> = ({
  isOpen,
  onClose,
  title,
  titleAccentColor = 'var(--rpg-accent-hi)',
  children,
  maxWidthClass = 'max-w-lg',
  isDirty = false,
  headerAction,
}) => {
  const [dragY, setDragY] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const touchStartYRef = useRef(0);
  const touchCurrentYRef = useRef(0);
  const sheetRef = useRef<HTMLDivElement | null>(null);
  const contentRef = useRef<HTMLDivElement | null>(null);

  // Background body scroll locking
  useEffect(() => {
    if (!isOpen) return;

    const scrollY = window.scrollY;
    const originalOverflow = document.body.style.overflow;
    const originalPosition = document.body.style.position;
    const originalTop = document.body.style.top;
    const originalWidth = document.body.style.width;

    document.body.style.overflow = 'hidden';

    return () => {
      document.body.style.overflow = originalOverflow;
      document.body.style.position = originalPosition;
      document.body.style.top = originalTop;
      document.body.style.width = originalWidth;
      window.scrollTo(0, scrollY);
    };
  }, [isOpen]);

  // Handle escape key
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        attemptClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isDirty]);

  const attemptClose = useCallback(() => {
    if (isDirty) {
      const confirmDiscard = window.confirm('Discard unsaved changes?');
      if (!confirmDiscard) return;
    }
    onClose();
  }, [isDirty, onClose]);

  // Touch drag-to-dismiss handlers (for mobile bottom sheet)
  const handleTouchStart = (e: React.TouchEvent) => {
    // Only allow drag-to-dismiss if touched on header/handle OR if content is at top (scrollTop <= 0)
    const contentEl = contentRef.current;
    if (contentEl && contentEl.scrollTop > 5) {
      return;
    }

    touchStartYRef.current = e.touches[0].clientY;
    touchCurrentYRef.current = e.touches[0].clientY;
    setIsDragging(true);
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (!isDragging) return;

    const currentY = e.touches[0].clientY;
    const deltaY = currentY - touchStartYRef.current;

    // Only allow dragging downwards
    if (deltaY > 0) {
      touchCurrentYRef.current = currentY;
      setDragY(deltaY);
    } else {
      setDragY(0);
    }
  };

  const handleTouchEnd = () => {
    if (!isDragging) return;
    setIsDragging(false);

    const deltaY = touchCurrentYRef.current - touchStartYRef.current;
    // If dragged down by more than 75px, trigger close
    if (deltaY > 75) {
      setDragY(200); // Visual slide-down
      setTimeout(() => {
        setDragY(0);
        attemptClose();
      }, 100);
    } else {
      // Snap back to 0
      setDragY(0);
    }
  };

  if (!isOpen) return null;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/80 p-0 sm:p-4 backdrop-blur-[2px] animate-fade-in"
      onClick={(e) => {
        // Backdrop dismissal: close if click was directly on the outer backdrop container
        if (e.target === e.currentTarget) {
          attemptClose();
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
        className={`rpg-panel w-full sm:${maxWidthClass} max-h-[92dvh] sm:max-h-[88dvh] flex flex-col rounded-t-2xl sm:rounded-sm border-2 border-[var(--rpg-border-hi)] shadow-[6px_6px_0_var(--rpg-ink)] overflow-hidden`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Mobile Drag Handle Bar */}
        <div className="sm:hidden pt-2.5 pb-1 flex justify-center bg-[var(--rpg-surface)] cursor-grab active:cursor-grabbing select-none">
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
              onClick={attemptClose}
              className="min-h-[44px] min-w-[44px] flex items-center justify-center text-[var(--rpg-muted)] hover:text-[var(--rpg-text)] active:scale-95 transition-transform"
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
          className="flex-1 overflow-y-auto overscroll-contain touch-scroll p-4 pb-[calc(1.5rem+env(safe-area-inset-bottom,0px))] sm:pb-5"
          style={{ WebkitOverflowScrolling: 'touch' }}
        >
          {children}
        </div>
      </div>
    </div>,
    document.body
  );
};
