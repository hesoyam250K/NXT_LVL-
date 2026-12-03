import React, {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  AlignLeft,
  ArrowLeft,
  Check,
  CheckSquare,
  FileText,
  List,
  ListOrdered,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { CodexBlock, CodexBlockKind, CodexNote } from '../types/rpg';
import { formatShortDate } from '../utils/date';
import { HandUnderline } from '../components/ComicAccents';
import { PixelIcon } from '../components/PixelSprites';
import { QuestsHubTabs } from '../components/QuestsHubTabs';

interface CodexViewProps {
  entries: CodexNote[];
  activeQuestsCount: number;
  onSelectQuests: () => void;
  onSaveEntry: (entry: CodexNote) => Promise<void> | void;
  onDeleteEntry: (entryId: string, options?: { silent?: boolean }) => Promise<void> | void;
  onNotify?: (message: string) => void;
}

function makeId(prefix: 'note' | 'blk'): string {
  return `cdx_${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

function createEmptyBlock(kind: CodexBlockKind = 'paragraph', text = ''): CodexBlock {
  return {
    id: makeId('blk'),
    kind,
    text,
    ...(kind === 'check' ? { completed: false } : {}),
  };
}

function getNumberedLabel(blocks: CodexBlock[], index: number): number {
  let n = 1;
  for (let i = index - 1; i >= 0; i--) {
    if (blocks[i].kind === 'number') {
      n++;
    } else {
      break;
    }
  }
  return n;
}

function isNoteBlank(title: string, blocks: CodexBlock[]): boolean {
  if (title.trim().length > 0) return false;
  return blocks.every((b) => b.kind === 'paragraph' && b.text.trim().length === 0);
}

export const CodexView: React.FC<CodexViewProps> = ({
  entries,
  activeQuestsCount,
  onSelectQuests,
  onSaveEntry,
  onDeleteEntry,
  onNotify,
}) => {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const selectedNote = useMemo(
    () => (selectedId ? entries.find((e) => e.id === selectedId) ?? null : null),
    [entries, selectedId]
  );

  useEffect(() => {
    if (selectedId && !selectedNote) {
      setSelectedId(null);
    }
  }, [selectedId, selectedNote]);

  const filteredNotes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return entries
      .filter((note) => {
        if (!q) return true;
        if (note.title.toLowerCase().includes(q)) return true;
        return note.blocks.some((b) => b.text.toLowerCase().includes(q));
      })
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }, [entries, searchQuery]);

  const handleCreateNote = async () => {
    const now = new Date().toISOString();
    const created: CodexNote = {
      id: makeId('note'),
      title: '',
      blocks: [createEmptyBlock('paragraph', '')],
      createdAt: now,
      updatedAt: now,
    };
    await onSaveEntry(created);
    setConfirmDeleteId(null);
    setSelectedId(created.id);
  };

  if (selectedNote) {
    return (
      <NoteEditor
        note={selectedNote}
        onSave={onSaveEntry}
        onNotify={onNotify}
        onBack={async (wasCompletelyBlank) => {
          if (wasCompletelyBlank) {
            await onDeleteEntry(selectedNote.id, { silent: true });
          }
          setSelectedId(null);
        }}
        onDelete={async () => {
          await onDeleteEntry(selectedNote.id);
          setSelectedId(null);
        }}
      />
    );
  }

  return (
    <div className="space-y-4">
      <QuestsHubTabs
        activeTab="codex"
        questsCount={activeQuestsCount}
        codexCount={entries.length}
        onSelectQuests={onSelectQuests}
        onSelectCodex={() => {}}
      />

      {/* Header */}
      <div className="flex items-center justify-between gap-2.5">
        <div className="min-w-0">
          <h2 className="font-display text-xl font-extrabold text-[var(--rpg-text)]">
            Codex
          </h2>
          <HandUnderline color="var(--rpg-gold)" className="w-20" />
          <p className="text-xs text-[var(--rpg-muted)] mt-0.5 font-mono-num">
            {entries.length} {entries.length === 1 ? 'note' : 'notes'}
          </p>
        </div>

        <button
          type="button"
          onClick={() => void handleCreateNote()}
          className="rpg-btn rpg-btn-primary shrink-0"
        >
          <Plus className="w-4 h-4 shrink-0" />
          <span>New Note</span>
        </button>
      </div>

      {/* Search */}
      {entries.length > 0 && (
        <div className="rpg-panel p-2">
          <div className="relative flex items-center">
            <Search className="w-4 h-4 text-[var(--rpg-muted)] absolute left-3 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search notes..."
              aria-label="Search Codex notes"
              className="w-full min-h-[42px] bg-[var(--rpg-panel-inner)] border-2 border-[var(--rpg-border)] focus:border-[var(--rpg-gold)] pl-9 pr-9 text-base sm:text-sm text-[var(--rpg-text)] placeholder:text-[var(--rpg-muted)] focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                className="min-h-[38px] min-w-[38px] absolute right-0.5 flex items-center justify-center text-[var(--rpg-muted)] hover:text-[var(--rpg-text)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      )}

      {/* Notes Grid / Empty States */}
      {entries.length === 0 ? (
        <div className="notebook-entry p-6 text-center space-y-3">
          <div className="flex justify-center">
            <PixelIcon name="scroll" size={32} color="var(--rpg-gold)" />
          </div>
          <div className="space-y-1 max-w-xs mx-auto">
            <h3 className="font-display text-base font-extrabold text-[var(--rpg-text)]">
              No notes yet
            </h3>
            <p className="text-xs text-[var(--rpg-muted)] leading-relaxed">
              Write notes, ideas, and checklists here. No XP or monsters.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void handleCreateNote()}
            className="rpg-btn rpg-btn-primary"
          >
            <Plus className="w-4 h-4" />
            <span>New Note</span>
          </button>
        </div>
      ) : filteredNotes.length === 0 ? (
        <div className="notebook-entry p-6 text-center space-y-3">
          <p className="text-sm text-[var(--rpg-muted)]">
            No notes match &ldquo;{searchQuery.trim()}&rdquo;.
          </p>
          <button
            type="button"
            onClick={() => setSearchQuery('')}
            className="rpg-btn"
          >
            Clear Search
          </button>
        </div>
      ) : (
        <ul className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {filteredNotes.map((note) => {
            const isConfirmingDelete = confirmDeleteId === note.id;
            const dateLabel = formatShortDate(note.updatedAt.slice(0, 10));
            const checkBlocks = note.blocks.filter((b) => b.kind === 'check');
            const doneChecks = checkBlocks.filter((b) => b.completed).length;

            const nonEmptyBlocks = note.blocks.filter(
              (b) => b.text.trim().length > 0 || b.kind === 'check'
            );
            const previewBlocks = nonEmptyBlocks.slice(0, 3);
            const remainingCount = Math.max(0, nonEmptyBlocks.length - previewBlocks.length);

            return (
              <li
                key={note.id}
                className="notebook-entry rpg-interactive p-4 flex flex-col justify-between gap-3"
              >
                <button
                  type="button"
                  onClick={() => {
                    setConfirmDeleteId(null);
                    setSelectedId(note.id);
                  }}
                  className="w-full text-left space-y-2 cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-2 text-[11px] text-[var(--rpg-muted)]">
                    <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--rpg-gold-hi)]">
                      <FileText className="w-3.5 h-3.5 shrink-0" />
                      <span>Note</span>
                    </span>
                    <span className="font-mono-num shrink-0">
                      {checkBlocks.length > 0 ? `${doneChecks}/${checkBlocks.length} done · ` : ''}
                      {dateLabel}
                    </span>
                  </div>

                  <h3 className="font-display text-base font-bold text-[var(--rpg-text)] leading-snug break-words">
                    {note.title.trim() || 'Untitled Note'}
                  </h3>

                  {previewBlocks.length === 0 ? (
                    <p className="text-xs text-[var(--rpg-muted)]">Empty note</p>
                  ) : (
                    <div className="space-y-1">
                      {previewBlocks.map((block) => {
                        const blockIdx = note.blocks.indexOf(block);
                        if (block.kind === 'check') {
                          return (
                            <div key={block.id} className="flex items-center gap-2 text-xs min-w-0">
                              <span
                                className={`w-3.5 h-3.5 shrink-0 border flex items-center justify-center ${
                                  block.completed
                                    ? 'bg-[var(--rpg-accent)] border-[var(--rpg-ink)] text-[#08120e]'
                                    : 'bg-[var(--rpg-bg)] border-[var(--rpg-border-hi)]'
                                }`}
                              >
                                {block.completed && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                              </span>
                              <span
                                className={`truncate ${
                                  block.completed
                                    ? 'line-through text-[var(--rpg-muted)]'
                                    : 'text-[var(--rpg-muted)]'
                                }`}
                              >
                                {block.text || 'Untitled item'}
                              </span>
                            </div>
                          );
                        }

                        if (block.kind === 'bullet') {
                          return (
                            <p key={block.id} className="text-xs text-[var(--rpg-muted)] truncate">
                              <span className="text-[var(--rpg-gold-hi)] mr-1.5">•</span>
                              {block.text}
                            </p>
                          );
                        }

                        if (block.kind === 'number') {
                          const num = getNumberedLabel(note.blocks, blockIdx);
                          return (
                            <p key={block.id} className="text-xs text-[var(--rpg-muted)] truncate">
                              <span className="font-mono-num text-[var(--rpg-accent-hi)] mr-1.5">
                                {num}.
                              </span>
                              {block.text}
                            </p>
                          );
                        }

                        return (
                          <p key={block.id} className="text-xs text-[var(--rpg-muted)] line-clamp-2 break-words">
                            {block.text}
                          </p>
                        );
                      })}
                      {remainingCount > 0 && (
                        <p className="text-[11px] text-[var(--rpg-muted)] font-mono-num">
                          +{remainingCount} more
                        </p>
                      )}
                    </div>
                  )}
                </button>

                <div className="pt-2 border-t border-[var(--rpg-border)] flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setConfirmDeleteId(null);
                      setSelectedId(note.id);
                    }}
                    className="text-xs font-semibold text-[var(--rpg-muted)] hover:text-[var(--rpg-text)] min-h-[36px] inline-flex items-center cursor-pointer"
                  >
                    Open
                  </button>

                  {isConfirmingDelete ? (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setConfirmDeleteId(null);
                          void onDeleteEntry(note.id);
                        }}
                        className="min-h-[36px] px-2.5 text-xs bg-[var(--rpg-danger)] text-white font-bold border-2 border-[var(--rpg-ink)] cursor-pointer"
                      >
                        Delete
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="min-h-[36px] px-2.5 text-xs bg-[var(--rpg-panel-inner)] text-[var(--rpg-muted)] border border-[var(--rpg-border)] cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(note.id)}
                      aria-label={`Delete note ${note.title || 'Untitled Note'}`}
                      className="min-h-[36px] min-w-[36px] flex items-center justify-center text-[var(--rpg-muted)] hover:text-[var(--rpg-danger)] cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
};

interface NoteEditorProps {
  note: CodexNote;
  onSave: (entry: CodexNote) => Promise<void> | void;
  onBack: (wasCompletelyBlank: boolean) => Promise<void>;
  onDelete: () => Promise<void>;
  onNotify?: (message: string) => void;
}

const NoteEditor: React.FC<NoteEditorProps> = ({
  note,
  onSave,
  onBack,
  onDelete,
  onNotify,
}) => {
  const initialBlocks = useMemo(
    () => (note.blocks.length > 0 ? note.blocks : [createEmptyBlock('paragraph', '')]),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [note.id]
  );
  const [title, setTitle] = useState(note.title);
  const [blocks, setBlocks] = useState<CodexBlock[]>(initialBlocks);
  const [activeBlockId, setActiveBlockId] = useState<string>(initialBlocks[0]?.id ?? '');
  const [saveState, setSaveState] = useState<'saved' | 'saving'>('saved');
  const [confirmDelete, setConfirmDelete] = useState(false);

  const noteRef = useRef(note);
  const draftRef = useRef({ title: note.title, blocks: initialBlocks });
  const dirtyRef = useRef(false);
  const timerRef = useRef<number | null>(null);
  const deletingRef = useRef(false);

  const blockTextareaRefs = useRef<Map<string, HTMLTextAreaElement>>(new Map());
  const pendingFocusRef = useRef<{ id: string; cursor: number } | null>(null);

  useEffect(() => {
    noteRef.current = note;
  }, [note]);

  const syncAllHeights = useCallback(() => {
    blockTextareaRefs.current.forEach((el) => {
      el.style.height = 'auto';
      el.style.height = `${el.scrollHeight}px`;
    });
  }, []);

  useLayoutEffect(() => {
    syncAllHeights();
    const pending = pendingFocusRef.current;
    if (pending) {
      pendingFocusRef.current = null;
      const targetEl = blockTextareaRefs.current.get(pending.id);
      if (targetEl) {
        targetEl.focus();
        const clamped = Math.max(0, Math.min(pending.cursor, targetEl.value.length));
        try {
          targetEl.setSelectionRange(clamped, clamped);
        } catch {
          // ignore selection issues on unsupported inputs
        }
      }
    }
  }, [blocks, syncAllHeights]);

  // Auto-focus first line when opening a brand new empty note
  useEffect(() => {
    if (isNoteBlank(note.title, note.blocks) && note.blocks[0]) {
      const el = blockTextareaRefs.current.get(note.blocks[0].id);
      if (el) {
        el.focus();
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const commitImmediately = useCallback(
    (nextTitle: string, nextBlocks: CodexBlock[]) => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }
      draftRef.current = { title: nextTitle, blocks: nextBlocks };
      dirtyRef.current = false;
      if (deletingRef.current) return;
      void onSave({
        ...noteRef.current,
        title: nextTitle,
        blocks: nextBlocks,
        updatedAt: new Date().toISOString(),
      });
      setSaveState('saved');
    },
    [onSave]
  );

  const flushDebounced = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    if (deletingRef.current || !dirtyRef.current) return;
    dirtyRef.current = false;
    void onSave({
      ...noteRef.current,
      title: draftRef.current.title,
      blocks: draftRef.current.blocks,
      updatedAt: new Date().toISOString(),
    });
    setSaveState('saved');
  }, [onSave]);

  const scheduleDebounced = useCallback(
    (nextTitle: string, nextBlocks: CodexBlock[]) => {
      draftRef.current = { title: nextTitle, blocks: nextBlocks };
      dirtyRef.current = true;
      setSaveState('saving');
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
      timerRef.current = window.setTimeout(() => {
        flushDebounced();
      }, 260);
    },
    [flushDebounced]
  );

  useEffect(() => {
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') {
        flushDebounced();
      }
    };
    const onPageHide = () => flushDebounced();
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('pagehide', onPageHide);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('pagehide', onPageHide);
      flushDebounced();
    };
  }, [flushDebounced]);

  const handleBackClick = async () => {
    flushDebounced();
    const blank = isNoteBlank(draftRef.current.title, draftRef.current.blocks);
    if (blank) {
      deletingRef.current = true;
    }
    await onBack(blank);
  };

  const applyBlockKind = (targetKind: CodexBlockKind) => {
    const targetIdx = blocks.findIndex((b) => b.id === activeBlockId);
    const resolvedIdx = targetIdx !== -1 ? targetIdx : blocks.length - 1;
    const current = blocks[resolvedIdx];

    if (!current) {
      const created = createEmptyBlock(targetKind, '');
      const nextBlocks = [created];
      setBlocks(nextBlocks);
      setActiveBlockId(created.id);
      pendingFocusRef.current = { id: created.id, cursor: 0 };
      commitImmediately(title, nextBlocks);
      return;
    }

    const nextKind: CodexBlockKind =
      targetKind === 'paragraph'
        ? 'paragraph'
        : current.kind === targetKind
        ? 'paragraph'
        : targetKind;

    const nextBlocks = blocks.map((b, i) =>
      i === resolvedIdx
        ? {
            id: b.id,
            kind: nextKind,
            text: b.text,
            ...(nextKind === 'check' ? { completed: Boolean(b.completed) } : {}),
          }
        : b
    );
    setBlocks(nextBlocks);
    setActiveBlockId(current.id);
    const el = blockTextareaRefs.current.get(current.id);
    pendingFocusRef.current = {
      id: current.id,
      cursor: el ? el.selectionStart ?? current.text.length : current.text.length,
    };
    commitImmediately(title, nextBlocks);
  };

  const handleBlockChange = (index: number, rawValue: string) => {
    const block = blocks[index];
    if (!block) return;

    // Handle Enter/newlines emitted directly through mobile virtual keyboards (e.g. Android Gboard)
    if (/[\r\n]/.test(rawValue)) {
      const parts = rawValue.split(/\r?\n/);
      if (parts.length === 2 && block.kind !== 'paragraph' && parts[0].trim() === '' && parts[1] === '') {
        const nextBlocks = blocks.map((b, i) =>
          i === index ? { id: b.id, kind: 'paragraph' as const, text: '' } : b
        );
        setBlocks(nextBlocks);
        pendingFocusRef.current = { id: block.id, cursor: 0 };
        commitImmediately(title, nextBlocks);
        return;
      }

      const inserted = parts.map((line, lineIdx) =>
        lineIdx === 0 ? { ...block, text: line } : createEmptyBlock(block.kind, line)
      );
      const nextBlocks = [
        ...blocks.slice(0, index),
        ...inserted,
        ...blocks.slice(index + 1),
      ];
      const target = inserted[inserted.length - 1];
      setBlocks(nextBlocks);
      setActiveBlockId(target.id);
      pendingFocusRef.current = { id: target.id, cursor: 0 };
      commitImmediately(title, nextBlocks);
      return;
    }

    // Natural auto-shortcuts at start of paragraph line (Samsung Notes style)
    let nextKind = block.kind;
    let nextText = rawValue;
    let nextCompleted = block.completed;
    let shortcutApplied = false;

    if (block.kind === 'paragraph') {
      if (rawValue.startsWith('- ') || rawValue.startsWith('* ')) {
        nextKind = 'bullet';
        nextText = rawValue.slice(2);
        shortcutApplied = true;
      } else if (rawValue.startsWith('1. ')) {
        nextKind = 'number';
        nextText = rawValue.slice(3);
        shortcutApplied = true;
      } else if (rawValue.startsWith('[] ') || rawValue.startsWith('[ ] ')) {
        nextKind = 'check';
        nextText = rawValue.startsWith('[ ] ') ? rawValue.slice(4) : rawValue.slice(3);
        nextCompleted = false;
        shortcutApplied = true;
      }
    }

    const nextBlocks = blocks.map((b, i) =>
      i === index
        ? {
            id: b.id,
            kind: nextKind,
            text: nextText,
            ...(nextKind === 'check' ? { completed: Boolean(nextCompleted) } : {}),
          }
        : b
    );
    setBlocks(nextBlocks);
    if (shortcutApplied) {
      pendingFocusRef.current = { id: block.id, cursor: nextText.length };
      commitImmediately(title, nextBlocks);
    } else {
      scheduleDebounced(title, nextBlocks);
    }
  };

  const handleToggleCheck = (index: number) => {
    const target = blocks[index];
    if (!target || target.kind !== 'check') return;
    const nextBlocks = blocks.map((b, i) =>
      i === index ? { ...b, completed: !b.completed } : b
    );
    setBlocks(nextBlocks);
    commitImmediately(title, nextBlocks);
  };

  const handleBlockKeyDown = (
    index: number,
    e: React.KeyboardEvent<HTMLTextAreaElement>
  ) => {
    const block = blocks[index];
    if (!block) return;
    const el = e.currentTarget;
    const selStart = el.selectionStart ?? 0;
    const selEnd = el.selectionEnd ?? 0;

    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();

      // Pressing Enter on an empty list/check line exits back to normal paragraph
      if (block.kind !== 'paragraph' && block.text.trim() === '') {
        const nextBlocks = blocks.map((b, i) =>
          i === index ? { id: b.id, kind: 'paragraph' as const, text: '' } : b
        );
        setBlocks(nextBlocks);
        pendingFocusRef.current = { id: block.id, cursor: 0 };
        commitImmediately(title, nextBlocks);
        return;
      }

      const before = block.text.slice(0, selStart);
      const after = block.text.slice(selEnd);
      const newBlock = createEmptyBlock(block.kind, after);

      const nextBlocks = [
        ...blocks.slice(0, index),
        { ...block, text: before },
        newBlock,
        ...blocks.slice(index + 1),
      ];
      setBlocks(nextBlocks);
      setActiveBlockId(newBlock.id);
      pendingFocusRef.current = { id: newBlock.id, cursor: 0 };
      commitImmediately(title, nextBlocks);
      return;
    }

    if (e.key === 'Backspace' && selStart === 0 && selEnd === 0) {
      if (block.kind !== 'paragraph') {
        e.preventDefault();
        const nextBlocks = blocks.map((b, i) =>
          i === index ? { id: b.id, kind: 'paragraph' as const, text: b.text } : b
        );
        setBlocks(nextBlocks);
        pendingFocusRef.current = { id: block.id, cursor: 0 };
        commitImmediately(title, nextBlocks);
        return;
      }

      if (index > 0) {
        e.preventDefault();
        const prev = blocks[index - 1];
        const joinCursor = prev.text.length;
        const merged: CodexBlock = {
          ...prev,
          text: prev.text + block.text,
        };
        const nextBlocks = [
          ...blocks.slice(0, index - 1),
          merged,
          ...blocks.slice(index + 1),
        ];
        setBlocks(nextBlocks);
        setActiveBlockId(prev.id);
        pendingFocusRef.current = { id: prev.id, cursor: joinCursor };
        commitImmediately(title, nextBlocks);
        return;
      }
    }

    if (e.key === 'ArrowUp' && selStart === 0 && selEnd === 0 && index > 0) {
      e.preventDefault();
      const prev = blocks[index - 1];
      setActiveBlockId(prev.id);
      pendingFocusRef.current = { id: prev.id, cursor: prev.text.length };
      const prevEl = blockTextareaRefs.current.get(prev.id);
      if (prevEl) {
        prevEl.focus();
        prevEl.setSelectionRange(prev.text.length, prev.text.length);
      }
      return;
    }

    if (
      e.key === 'ArrowDown' &&
      selStart === block.text.length &&
      selEnd === block.text.length &&
      index < blocks.length - 1
    ) {
      e.preventDefault();
      const next = blocks[index + 1];
      setActiveBlockId(next.id);
      const nextEl = blockTextareaRefs.current.get(next.id);
      if (nextEl) {
        nextEl.focus();
        nextEl.setSelectionRange(0, 0);
      }
    }
  };

  const handleBlockPaste = (
    index: number,
    e: React.ClipboardEvent<HTMLTextAreaElement>
  ) => {
    const pasted = e.clipboardData.getData('text/plain');
    if (!pasted || !/[\r\n]/.test(pasted)) return;

    e.preventDefault();
    const block = blocks[index];
    if (!block) return;

    const el = e.currentTarget;
    const selStart = el.selectionStart ?? 0;
    const selEnd = el.selectionEnd ?? 0;
    const before = block.text.slice(0, selStart);
    const after = block.text.slice(selEnd);

    const lines = pasted.split(/\r?\n/);
    const inserted: CodexBlock[] = [];
    lines.forEach((rawLine, lineIdx) => {
      const isFirst = lineIdx === 0;
      const isLast = lineIdx === lines.length - 1;
      const textPart = `${isFirst ? before : ''}${rawLine}${isLast ? after : ''}`;
      if (isFirst) {
        inserted.push({ ...block, text: textPart });
      } else {
        inserted.push(createEmptyBlock(block.kind, textPart));
      }
    });

    const nextBlocks = [
      ...blocks.slice(0, index),
      ...inserted,
      ...blocks.slice(index + 1),
    ];
    const lastInserted = inserted[inserted.length - 1];
    setBlocks(nextBlocks);
    setActiveBlockId(lastInserted.id);
    pendingFocusRef.current = {
      id: lastInserted.id,
      cursor: Math.max(0, lastInserted.text.length - after.length),
    };
    commitImmediately(title, nextBlocks);
  };

  const handleRemoveBlock = (index: number) => {
    if (blocks.length <= 1) {
      const resetBlock = createEmptyBlock('paragraph', '');
      const nextBlocks = [resetBlock];
      setBlocks(nextBlocks);
      setActiveBlockId(resetBlock.id);
      pendingFocusRef.current = { id: resetBlock.id, cursor: 0 };
      commitImmediately(title, nextBlocks);
      return;
    }
    const targetPrev = blocks[Math.max(0, index - 1)];
    const nextBlocks = [...blocks.slice(0, index), ...blocks.slice(index + 1)];
    setBlocks(nextBlocks);
    if (targetPrev) {
      setActiveBlockId(targetPrev.id);
    }
    commitImmediately(title, nextBlocks);
  };

  const handleClearChecked = () => {
    const checkedCount = blocks.filter((b) => b.kind === 'check' && b.completed).length;
    if (checkedCount === 0) return;
    const remaining = blocks.filter((b) => !(b.kind === 'check' && b.completed));
    const nextBlocks =
      remaining.length > 0 ? remaining : [createEmptyBlock('paragraph', '')];
    setBlocks(nextBlocks);
    if (!nextBlocks.some((b) => b.id === activeBlockId)) {
      setActiveBlockId(nextBlocks[0].id);
    }
    commitImmediately(title, nextBlocks);
    onNotify?.(`Cleared ${checkedCount} checked ${checkedCount === 1 ? 'item' : 'items'}`);
  };

  const handleCanvasBottomTap = () => {
    const last = blocks[blocks.length - 1];
    if (!last) return;
    setActiveBlockId(last.id);
    const el = blockTextareaRefs.current.get(last.id);
    if (el) {
      el.focus();
      const len = el.value.length;
      el.setSelectionRange(len, len);
    }
  };

  const activeBlock = blocks.find((b) => b.id === activeBlockId) || blocks[blocks.length - 1];
  const activeKind: CodexBlockKind = activeBlock?.kind ?? 'paragraph';
  const checkedCount = blocks.filter((b) => b.kind === 'check' && b.completed).length;

  return (
    <div className="space-y-3">
      {/* Editor Header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => void handleBackClick()}
          className="rpg-btn min-h-[44px]"
        >
          <ArrowLeft className="w-4 h-4 shrink-0" />
          <span>Codex</span>
        </button>

        <div className="flex items-center gap-2">
          <span className="text-xs text-[var(--rpg-muted)] px-1">
            {saveState === 'saving' ? 'Saving...' : 'Saved'}
          </span>

          {confirmDelete ? (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  deletingRef.current = true;
                  if (timerRef.current !== null) {
                    window.clearTimeout(timerRef.current);
                    timerRef.current = null;
                  }
                  void onDelete();
                }}
                className="rpg-btn rpg-btn-danger min-h-[40px] px-3 text-xs"
              >
                Delete Note
              </button>
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                className="rpg-btn min-h-[40px] px-3 text-xs"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              aria-label="Delete note"
              className="min-h-[44px] min-w-[44px] rpg-panel flex items-center justify-center text-[var(--rpg-muted)] hover:text-[var(--rpg-danger)] cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Simple Block-Type Toolbar (keeps keyboard open on tap) */}
      <div className="rpg-panel p-1.5 sticky top-[calc(3rem+env(safe-area-inset-top,0px)+0.25rem)] z-20">
        <div className="grid grid-cols-4 gap-1.5">
          {(
            [
              { kind: 'paragraph' as const, label: 'Text', Icon: AlignLeft },
              { kind: 'bullet' as const, label: 'Bullet', Icon: List },
              { kind: 'number' as const, label: 'Number', Icon: ListOrdered },
              { kind: 'check' as const, label: 'Checklist', Icon: CheckSquare },
            ] as const
          ).map(({ kind, label, Icon }) => {
            const active = activeKind === kind;
            return (
              <button
                key={kind}
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => applyBlockKind(kind)}
                aria-pressed={active}
                className={`min-h-[40px] px-1.5 flex items-center justify-center gap-1.5 text-xs font-display font-bold border-2 transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? kind === 'check'
                      ? 'bg-[var(--rpg-surface)] border-[var(--rpg-accent)] text-[var(--rpg-accent-hi)] shadow-[2px_2px_0_var(--rpg-ink)]'
                      : 'bg-[var(--rpg-surface)] border-[var(--rpg-gold)] text-[var(--rpg-gold-hi)] shadow-[2px_2px_0_var(--rpg-ink)]'
                    : 'bg-[var(--rpg-panel-inner)] border-[var(--rpg-border)] text-[var(--rpg-muted)] hover:text-[var(--rpg-text)]'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span>{label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Note Writing Surface */}
      <div className="notebook-entry p-4 sm:p-5 space-y-3">
        <div className="flex items-center justify-between gap-2 text-[11px] text-[var(--rpg-muted)]">
          <span className="font-mono-num">
            Updated {formatShortDate(note.updatedAt.slice(0, 10))}
          </span>
          {checkedCount > 0 && (
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={handleClearChecked}
              className="text-[11px] font-semibold text-[var(--rpg-muted)] hover:text-[var(--rpg-text)] underline underline-offset-2 cursor-pointer"
            >
              Clear checked ({checkedCount})
            </button>
          )}
        </div>

        <input
          type="text"
          value={title}
          onChange={(e) => {
            const next = e.target.value;
            setTitle(next);
            scheduleDebounced(next, blocks);
          }}
          placeholder="Title"
          aria-label="Note title"
          maxLength={140}
          className="w-full bg-transparent border-b-2 border-[var(--rpg-border)] focus:border-[var(--rpg-gold)] pb-2 font-display text-lg sm:text-xl font-extrabold text-[var(--rpg-text)] placeholder:text-[var(--rpg-muted)] focus:outline-none"
        />

        {/* Mixed Content Blocks */}
        <div className="space-y-1">
          {blocks.map((block, index) => {
            const isCheck = block.kind === 'check';
            const isBullet = block.kind === 'bullet';
            const isNumber = block.kind === 'number';
            const numberLabel = isNumber ? getNumberedLabel(blocks, index) : 0;
            const isFocused = activeBlockId === block.id;

            return (
              <div
                key={block.id}
                className={`flex items-start gap-2 rounded-sm transition-colors ${
                  isCheck ? 'py-0.5' : ''
                }`}
              >
                {isCheck && (
                  <button
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => handleToggleCheck(index)}
                    aria-label={
                      block.completed ? 'Mark item incomplete' : 'Mark item complete'
                    }
                    className="min-h-[40px] min-w-[38px] -ml-1 flex items-center justify-center shrink-0 cursor-pointer"
                  >
                    <span
                      className={`w-5 h-5 border-2 flex items-center justify-center transition-colors ${
                        block.completed
                          ? 'bg-[var(--rpg-accent)] border-[var(--rpg-ink)] text-[#08120e]'
                          : 'bg-[var(--rpg-bg)] border-[var(--rpg-border-hi)] hover:border-[var(--rpg-gold)]'
                      }`}
                    >
                      {block.completed && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                    </span>
                  </button>
                )}

                {isBullet && (
                  <span
                    aria-hidden="true"
                    className="w-6 pt-1.5 text-center font-bold text-base leading-relaxed text-[var(--rpg-gold-hi)] shrink-0 select-none"
                  >
                    •
                  </span>
                )}

                {isNumber && (
                  <span
                    aria-hidden="true"
                    className="w-6 pt-1.5 text-right pr-0.5 font-mono-num text-sm font-bold leading-relaxed text-[var(--rpg-accent-hi)] shrink-0 select-none"
                  >
                    {numberLabel}.
                  </span>
                )}

                <textarea
                  ref={(el) => {
                    if (el) {
                      blockTextareaRefs.current.set(block.id, el);
                    } else {
                      blockTextareaRefs.current.delete(block.id);
                    }
                  }}
                  rows={1}
                  value={block.text}
                  onFocus={() => setActiveBlockId(block.id)}
                  onChange={(e) => handleBlockChange(index, e.target.value)}
                  onKeyDown={(e) => handleBlockKeyDown(index, e)}
                  onPaste={(e) => handleBlockPaste(index, e)}
                  placeholder={
                    block.kind === 'check'
                      ? 'To-do item'
                      : block.kind === 'bullet' || block.kind === 'number'
                      ? 'List item'
                      : index === 0 && blocks.length === 1
                      ? 'Start writing...'
                      : ''
                  }
                  aria-label={
                    block.kind === 'check'
                      ? 'Checklist item'
                      : block.kind === 'bullet'
                      ? 'Bulleted item'
                      : block.kind === 'number'
                      ? 'Numbered item'
                      : 'Note paragraph'
                  }
                  className={`flex-1 min-w-0 bg-transparent py-1.5 text-base leading-relaxed focus:outline-none resize-none overflow-hidden placeholder:text-[var(--rpg-muted)] ${
                    isCheck && block.completed
                      ? 'line-through text-[var(--rpg-muted)]'
                      : 'text-[var(--rpg-text)]'
                  }`}
                />

                {(isCheck || isBullet || isNumber) && isFocused && (
                  <button
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => handleRemoveBlock(index)}
                    aria-label="Remove item"
                    className="min-h-[38px] min-w-[34px] flex items-center justify-center text-[var(--rpg-muted)] hover:text-[var(--rpg-danger)] shrink-0 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            );
          })}
        </div>

        {/* Generous tap-to-write bottom space (Samsung Notes style) */}
        <div
          onClick={handleCanvasBottomTap}
          className="min-h-[26dvh] cursor-text"
          aria-hidden="true"
        />
      </div>
    </div>
  );
};
