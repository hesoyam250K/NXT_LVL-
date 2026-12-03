import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  ArrowUpDown,
  Check,
  CheckSquare,
  FileText,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { CodexEntry, CodexList, CodexListItem, CodexNote } from '../types/rpg';
import { formatShortDate } from '../utils/date';
import { HandUnderline } from '../components/ComicAccents';
import { PixelIcon } from '../components/PixelSprites';
import { QuestsHubTabs } from '../components/QuestsHubTabs';

interface CodexViewProps {
  entries: CodexEntry[];
  activeQuestsCount: number;
  onSelectQuests: () => void;
  onSaveEntry: (entry: CodexEntry) => Promise<void> | void;
  onDeleteEntry: (entryId: string, options?: { silent?: boolean }) => Promise<void> | void;
  onNotify?: (message: string) => void;
}

function makeCodexId(prefix: 'note' | 'list' | 'item'): string {
  return `cdx_${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

function AutoSizeTextarea({
  value,
  onChange,
  onKeyDown,
  placeholder,
  className,
  minRows = 1,
  ariaLabel,
  autoFocus,
}: {
  value: string;
  onChange: (val: string) => void;
  onKeyDown?: (e: React.KeyboardEvent<HTMLTextAreaElement>) => void;
  placeholder?: string;
  className?: string;
  minRows?: number;
  ariaLabel?: string;
  autoFocus?: boolean;
}) {
  const ref = useRef<HTMLTextAreaElement | null>(null);

  const syncHeight = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${el.scrollHeight}px`;
  }, []);

  useEffect(() => {
    syncHeight();
  }, [value, syncHeight]);

  return (
    <textarea
      ref={ref}
      rows={minRows}
      value={value}
      autoFocus={autoFocus}
      aria-label={ariaLabel}
      placeholder={placeholder}
      onChange={(e) => onChange(e.target.value)}
      onKeyDown={onKeyDown}
      onInput={syncHeight}
      className={className}
    />
  );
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
  const [filterType, setFilterType] = useState<'all' | 'note' | 'list'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const selectedEntry = useMemo(
    () => (selectedId ? entries.find((e) => e.id === selectedId) ?? null : null),
    [entries, selectedId]
  );

  // If the currently viewed entry is deleted externally (e.g. reset), return to overview cleanly
  useEffect(() => {
    if (selectedId && !selectedEntry) {
      setSelectedId(null);
    }
  }, [selectedId, selectedEntry]);

  const notesCount = useMemo(
    () => entries.filter((e) => e.type === 'note').length,
    [entries]
  );
  const listsCount = useMemo(
    () => entries.filter((e) => e.type === 'list').length,
    [entries]
  );

  const filteredEntries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return entries
      .filter((entry) => {
        if (filterType !== 'all' && entry.type !== filterType) return false;
        if (!q) return true;
        if (entry.title.toLowerCase().includes(q)) return true;
        if (entry.type === 'note') {
          return entry.content.toLowerCase().includes(q);
        }
        return entry.items.some((item) => item.text.toLowerCase().includes(q));
      })
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }, [entries, filterType, searchQuery]);

  const handleCreateNote = async () => {
    const now = new Date().toISOString();
    const created: CodexNote = {
      id: makeCodexId('note'),
      type: 'note',
      title: '',
      content: '',
      createdAt: now,
      updatedAt: now,
    };
    await onSaveEntry(created);
    setConfirmDeleteId(null);
    setSelectedId(created.id);
  };

  const handleCreateList = async () => {
    const now = new Date().toISOString();
    const created: CodexList = {
      id: makeCodexId('list'),
      type: 'list',
      title: '',
      items: [],
      createdAt: now,
      updatedAt: now,
    };
    await onSaveEntry(created);
    setConfirmDeleteId(null);
    setSelectedId(created.id);
  };

  if (selectedEntry?.type === 'note') {
    return (
      <NoteEditor
        note={selectedEntry}
        onSave={onSaveEntry}
        onBack={async (wasCompletelyBlank) => {
          if (wasCompletelyBlank) {
            await onDeleteEntry(selectedEntry.id, { silent: true });
          }
          setSelectedId(null);
        }}
        onDelete={async () => {
          await onDeleteEntry(selectedEntry.id);
          setSelectedId(null);
        }}
      />
    );
  }

  if (selectedEntry?.type === 'list') {
    return (
      <ListEditor
        list={selectedEntry}
        onSave={onSaveEntry}
        onNotify={onNotify}
        onBack={async (wasCompletelyBlank) => {
          if (wasCompletelyBlank) {
            await onDeleteEntry(selectedEntry.id, { silent: true });
          }
          setSelectedId(null);
        }}
        onDelete={async () => {
          await onDeleteEntry(selectedEntry.id);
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
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="min-w-0">
          <h2 className="font-display text-xl font-extrabold text-[var(--rpg-text)]">
            Codex
          </h2>
          <HandUnderline color="var(--rpg-gold)" className="w-20" />
          <p className="text-xs text-[var(--rpg-muted)] mt-0.5 font-mono-num">
            {notesCount} {notesCount === 1 ? 'note' : 'notes'} · {listsCount}{' '}
            {listsCount === 1 ? 'list' : 'lists'}
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => void handleCreateNote()}
            className="rpg-btn rpg-btn-primary"
          >
            <Plus className="w-4 h-4 shrink-0" />
            <span>New Note</span>
          </button>
          <button
            type="button"
            onClick={() => void handleCreateList()}
            className="rpg-btn rpg-btn-gold"
          >
            <Plus className="w-4 h-4 shrink-0" />
            <span>New List</span>
          </button>
        </div>
      </div>

      {/* Search & Type Filter */}
      {entries.length > 0 && (
        <div className="rpg-panel p-2 space-y-2">
          <div className="relative flex items-center">
            <Search className="w-4 h-4 text-[var(--rpg-muted)] absolute left-3 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search notes and lists..."
              aria-label="Search Codex entries"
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

          <div className="grid grid-cols-3 gap-1.5">
            {(
              [
                { id: 'all', label: `All (${entries.length})` },
                { id: 'note', label: `Notes (${notesCount})` },
                { id: 'list', label: `Lists (${listsCount})` },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilterType(tab.id)}
                className={`min-h-[38px] px-2 text-xs font-display font-bold border-2 transition-colors cursor-pointer whitespace-nowrap ${
                  filterType === tab.id
                    ? 'bg-[var(--rpg-surface)] border-[var(--rpg-gold)] text-[var(--rpg-gold-hi)] shadow-[2px_2px_0_var(--rpg-ink)]'
                    : 'bg-[var(--rpg-panel-inner)] border-[var(--rpg-border)] text-[var(--rpg-muted)] hover:text-[var(--rpg-text)]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Entries Grid / Empty States */}
      {entries.length === 0 ? (
        <div className="notebook-entry p-6 text-center space-y-3">
          <div className="flex justify-center">
            <PixelIcon name="scroll" size={32} color="var(--rpg-gold)" />
          </div>
          <div className="space-y-1 max-w-sm mx-auto">
            <h3 className="font-display text-base font-extrabold text-[var(--rpg-text)]">
              Your personal notebook
            </h3>
            <p className="text-xs text-[var(--rpg-muted)] leading-relaxed">
              Keep random thoughts, project ideas, reminders, and quick checklists here—free from XP, quests, or monsters.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
            <button
              type="button"
              onClick={() => void handleCreateNote()}
              className="rpg-btn rpg-btn-primary"
            >
              <Plus className="w-4 h-4" />
              <span>Create Note</span>
            </button>
            <button
              type="button"
              onClick={() => void handleCreateList()}
              className="rpg-btn rpg-btn-gold"
            >
              <Plus className="w-4 h-4" />
              <span>Create List</span>
            </button>
          </div>
        </div>
      ) : filteredEntries.length === 0 ? (
        <div className="notebook-entry p-6 text-center space-y-3">
          <p className="text-sm text-[var(--rpg-muted)]">
            {searchQuery.trim()
              ? `No ${filterType === 'all' ? 'entries' : `${filterType}s`} match "${searchQuery.trim()}".`
              : filterType === 'note'
              ? 'No notes yet.'
              : 'No lists yet.'}
          </p>
          {searchQuery.trim() ? (
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setFilterType('all');
              }}
              className="rpg-btn"
            >
              Clear Filter
            </button>
          ) : (
            <button
              type="button"
              onClick={() => void (filterType === 'list' ? handleCreateList() : handleCreateNote())}
              className="rpg-btn rpg-btn-primary"
            >
              <Plus className="w-4 h-4" />
              <span>{filterType === 'list' ? 'Create List' : 'Create Note'}</span>
            </button>
          )}
        </div>
      ) : (
        <ul className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {filteredEntries.map((entry) => {
            const isNote = entry.type === 'note';
            const isConfirmingDelete = confirmDeleteId === entry.id;
            const dateLabel = formatShortDate(entry.updatedAt.slice(0, 10));

            if (isNote) {
              const previewText = entry.content.trim();
              return (
                <li key={entry.id} className="notebook-entry rpg-interactive p-4 flex flex-col justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setConfirmDeleteId(null);
                      setSelectedId(entry.id);
                    }}
                    className="w-full text-left space-y-1.5 cursor-pointer"
                  >
                    <div className="flex items-center justify-between gap-2 text-[11px] text-[var(--rpg-muted)]">
                      <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--rpg-accent-hi)]">
                        <FileText className="w-3.5 h-3.5 shrink-0" />
                        <span>Note</span>
                      </span>
                      <span className="font-mono-num shrink-0">{dateLabel}</span>
                    </div>

                    <h3 className="font-display text-base font-bold text-[var(--rpg-text)] leading-snug break-words">
                      {entry.title.trim() || 'Untitled Note'}
                    </h3>

                    <p className="text-xs text-[var(--rpg-muted)] leading-relaxed line-clamp-2 whitespace-pre-line break-words">
                      {previewText || 'Empty note'}
                    </p>
                  </button>

                  <div className="pt-2 border-t border-[var(--rpg-border)] flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setConfirmDeleteId(null);
                        setSelectedId(entry.id);
                      }}
                      className="text-xs font-semibold text-[var(--rpg-muted)] hover:text-[var(--rpg-text)] min-h-[36px] inline-flex items-center cursor-pointer"
                    >
                      Open note
                    </button>

                    {isConfirmingDelete ? (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setConfirmDeleteId(null);
                            void onDeleteEntry(entry.id);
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
                        onClick={() => setConfirmDeleteId(entry.id)}
                        aria-label={`Delete note ${entry.title || 'Untitled Note'}`}
                        className="min-h-[36px] min-w-[36px] flex items-center justify-center text-[var(--rpg-muted)] hover:text-[var(--rpg-danger)] cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </li>
              );
            }

            // List card
            const totalItems = entry.items.length;
            const doneItems = entry.items.filter((i) => i.completed).length;
            const previewItems = entry.items.slice(0, 3);
            const remainingCount = Math.max(0, totalItems - previewItems.length);

            return (
              <li key={entry.id} className="notebook-entry rpg-interactive p-4 flex flex-col justify-between gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setConfirmDeleteId(null);
                    setSelectedId(entry.id);
                  }}
                  className="w-full text-left space-y-2 cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-2 text-[11px] text-[var(--rpg-muted)]">
                    <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--rpg-gold-hi)]">
                      <CheckSquare className="w-3.5 h-3.5 shrink-0" />
                      <span>List</span>
                    </span>
                    <span className="font-mono-num shrink-0">
                      {doneItems}/{totalItems} · {dateLabel}
                    </span>
                  </div>

                  <h3 className="font-display text-base font-bold text-[var(--rpg-text)] leading-snug break-words">
                    {entry.title.trim() || 'Untitled List'}
                  </h3>

                  {totalItems === 0 ? (
                    <p className="text-xs text-[var(--rpg-muted)]">No items yet</p>
                  ) : (
                    <ul className="space-y-1">
                      {previewItems.map((item) => (
                        <li key={item.id} className="flex items-center gap-2 text-xs min-w-0">
                          <span
                            className={`w-3.5 h-3.5 shrink-0 border flex items-center justify-center ${
                              item.completed
                                ? 'bg-[var(--rpg-accent)] border-[var(--rpg-ink)] text-[#08120e]'
                                : 'bg-[var(--rpg-bg)] border-[var(--rpg-border-hi)]'
                            }`}
                          >
                            {item.completed && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                          </span>
                          <span
                            className={`truncate ${
                              item.completed
                                ? 'line-through text-[var(--rpg-muted)]'
                                : 'text-[var(--rpg-text)]'
                            }`}
                          >
                            {item.text || 'Untitled item'}
                          </span>
                        </li>
                      ))}
                      {remainingCount > 0 && (
                        <li className="text-[11px] text-[var(--rpg-muted)] pl-5.5 font-mono-num">
                          +{remainingCount} more
                        </li>
                      )}
                    </ul>
                  )}
                </button>

                <div className="pt-2 border-t border-[var(--rpg-border)] flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setConfirmDeleteId(null);
                      setSelectedId(entry.id);
                    }}
                    className="text-xs font-semibold text-[var(--rpg-muted)] hover:text-[var(--rpg-text)] min-h-[36px] inline-flex items-center cursor-pointer"
                  >
                    Open list
                  </button>

                  {isConfirmingDelete ? (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setConfirmDeleteId(null);
                          void onDeleteEntry(entry.id);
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
                      onClick={() => setConfirmDeleteId(entry.id)}
                      aria-label={`Delete list ${entry.title || 'Untitled List'}`}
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
  onSave: (entry: CodexEntry) => Promise<void> | void;
  onBack: (wasCompletelyBlank: boolean) => Promise<void>;
  onDelete: () => Promise<void>;
}

const NoteEditor: React.FC<NoteEditorProps> = ({ note, onSave, onBack, onDelete }) => {
  const [title, setTitle] = useState(note.title);
  const [content, setContent] = useState(note.content);
  const [saveState, setSaveState] = useState<'saved' | 'saving'>('saved');
  const [confirmDelete, setConfirmDelete] = useState(false);

  const noteRef = useRef(note);
  const draftRef = useRef({ title: note.title, content: note.content });
  const dirtyRef = useRef(false);
  const timerRef = useRef<number | null>(null);
  const deletingRef = useRef(false);

  useEffect(() => {
    noteRef.current = note;
  }, [note]);

  const flushSave = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    if (deletingRef.current || !dirtyRef.current) return;
    dirtyRef.current = false;
    const current = noteRef.current;
    const { title: nextTitle, content: nextContent } = draftRef.current;
    void onSave({
      ...current,
      title: nextTitle,
      content: nextContent,
      updatedAt: new Date().toISOString(),
    });
    setSaveState('saved');
  }, [onSave]);

  const scheduleSave = useCallback(
    (nextTitle: string, nextContent: string) => {
      draftRef.current = { title: nextTitle, content: nextContent };
      dirtyRef.current = true;
      setSaveState('saving');
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
      timerRef.current = window.setTimeout(() => {
        flushSave();
      }, 280);
    },
    [flushSave]
  );

  useEffect(() => {
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') {
        flushSave();
      }
    };
    const onPageHide = () => flushSave();
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('pagehide', onPageHide);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('pagehide', onPageHide);
      flushSave();
    };
  }, [flushSave]);

  const handleBackClick = async () => {
    flushSave();
    const blank = !draftRef.current.title.trim() && !draftRef.current.content.trim();
    if (blank) {
      deletingRef.current = true;
    }
    await onBack(blank);
  };

  return (
    <div className="space-y-4">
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

      {/* Plain-Text Writing Area */}
      <div className="notebook-entry p-4 sm:p-5 space-y-3">
        <div className="flex items-center justify-between gap-2 text-[11px] text-[var(--rpg-muted)]">
          <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--rpg-accent-hi)]">
            <FileText className="w-3.5 h-3.5" />
            <span>Note</span>
          </span>
          <span className="font-mono-num">
            Updated {formatShortDate(note.updatedAt.slice(0, 10))}
          </span>
        </div>

        <input
          type="text"
          value={title}
          onChange={(e) => {
            const next = e.target.value;
            setTitle(next);
            scheduleSave(next, content);
          }}
          placeholder="Note title"
          aria-label="Note title"
          maxLength={140}
          className="w-full bg-transparent border-b-2 border-[var(--rpg-border)] focus:border-[var(--rpg-accent)] pb-2 font-display text-lg sm:text-xl font-extrabold text-[var(--rpg-text)] placeholder:text-[var(--rpg-muted)] focus:outline-none"
        />

        <AutoSizeTextarea
          value={content}
          onChange={(next) => {
            setContent(next);
            scheduleSave(title, next);
          }}
          minRows={10}
          autoFocus={!note.title && !note.content}
          placeholder="Write your thoughts, ideas, or reminders here..."
          ariaLabel="Note content"
          className="w-full min-h-[42dvh] bg-transparent text-base leading-relaxed text-[var(--rpg-text)] placeholder:text-[var(--rpg-muted)] focus:outline-none resize-none"
        />
      </div>
    </div>
  );
};

interface ListEditorProps {
  list: CodexList;
  onSave: (entry: CodexEntry) => Promise<void> | void;
  onBack: (wasCompletelyBlank: boolean) => Promise<void>;
  onDelete: () => Promise<void>;
  onNotify?: (message: string) => void;
}

const ListEditor: React.FC<ListEditorProps> = ({
  list,
  onSave,
  onBack,
  onDelete,
  onNotify,
}) => {
  const [title, setTitle] = useState(list.title);
  const [items, setItems] = useState<CodexListItem[]>(list.items);
  const [newItemText, setNewItemText] = useState('');
  const [reorderMode, setReorderMode] = useState(false);
  const [saveState, setSaveState] = useState<'saved' | 'saving'>('saved');
  const [confirmDelete, setConfirmDelete] = useState(false);

  const newItemInputRef = useRef<HTMLInputElement | null>(null);
  const listRef = useRef(list);
  const draftRef = useRef({ title: list.title, items: list.items });
  const dirtyRef = useRef(false);
  const timerRef = useRef<number | null>(null);
  const deletingRef = useRef(false);

  useEffect(() => {
    listRef.current = list;
  }, [list]);

  const commitImmediately = useCallback(
    (nextTitle: string, nextItems: CodexListItem[]) => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }
      draftRef.current = { title: nextTitle, items: nextItems };
      dirtyRef.current = false;
      if (deletingRef.current) return;
      void onSave({
        ...listRef.current,
        title: nextTitle,
        items: nextItems,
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
      ...listRef.current,
      title: draftRef.current.title,
      items: draftRef.current.items,
      updatedAt: new Date().toISOString(),
    });
    setSaveState('saved');
  }, [onSave]);

  const scheduleDebounced = useCallback(
    (nextTitle: string, nextItems: CodexListItem[]) => {
      draftRef.current = { title: nextTitle, items: nextItems };
      dirtyRef.current = true;
      setSaveState('saving');
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
      timerRef.current = window.setTimeout(() => {
        flushDebounced();
      }, 280);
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
    const blank =
      !draftRef.current.title.trim() && draftRef.current.items.length === 0;
    if (blank) {
      deletingRef.current = true;
    }
    await onBack(blank);
  };

  const handleAddItem = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newItemText.trim();
    if (!trimmed) return;
    const createdItem: CodexListItem = {
      id: makeCodexId('item'),
      text: trimmed,
      completed: false,
    };
    const nextItems = [...items, createdItem];
    setItems(nextItems);
    setNewItemText('');
    commitImmediately(title, nextItems);
    newItemInputRef.current?.focus();
  };

  const handleToggleItem = (itemId: string) => {
    const nextItems = items.map((item) =>
      item.id === itemId ? { ...item, completed: !item.completed } : item
    );
    setItems(nextItems);
    commitImmediately(title, nextItems);
  };

  const handleEditItemText = (itemId: string, text: string) => {
    const nextItems = items.map((item) =>
      item.id === itemId ? { ...item, text } : item
    );
    setItems(nextItems);
    scheduleDebounced(title, nextItems);
  };

  const handleDeleteItem = (itemId: string) => {
    const nextItems = items.filter((item) => item.id !== itemId);
    setItems(nextItems);
    commitImmediately(title, nextItems);
    if (nextItems.length <= 1) {
      setReorderMode(false);
    }
  };

  const handleMoveItem = (index: number, direction: -1 | 1) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= items.length) return;
    const nextItems = [...items];
    const [moved] = nextItems.splice(index, 1);
    nextItems.splice(targetIndex, 0, moved);
    setItems(nextItems);
    commitImmediately(title, nextItems);
  };

  const handleClearCompleted = () => {
    const doneCount = items.filter((i) => i.completed).length;
    if (doneCount === 0) return;
    const nextItems = items.filter((i) => !i.completed);
    setItems(nextItems);
    commitImmediately(title, nextItems);
    onNotify?.(`Cleared ${doneCount} completed ${doneCount === 1 ? 'item' : 'items'}`);
  };

  const doneCount = items.filter((i) => i.completed).length;

  return (
    <div className="space-y-4">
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
                Delete List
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
              aria-label="Delete list"
              className="min-h-[44px] min-w-[44px] rpg-panel flex items-center justify-center text-[var(--rpg-muted)] hover:text-[var(--rpg-danger)] cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Checklist Panel */}
      <div className="notebook-entry p-4 sm:p-5 space-y-4">
        <div className="flex items-center justify-between gap-2 text-[11px] text-[var(--rpg-muted)]">
          <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--rpg-gold-hi)]">
            <CheckSquare className="w-3.5 h-3.5" />
            <span>List</span>
          </span>
          <span className="font-mono-num">
            {doneCount}/{items.length} checked · Updated{' '}
            {formatShortDate(list.updatedAt.slice(0, 10))}
          </span>
        </div>

        <input
          type="text"
          value={title}
          onChange={(e) => {
            const next = e.target.value;
            setTitle(next);
            scheduleDebounced(next, items);
          }}
          placeholder="List title"
          aria-label="List title"
          maxLength={120}
          autoFocus={!list.title && list.items.length === 0}
          className="w-full bg-transparent border-b-2 border-[var(--rpg-border)] focus:border-[var(--rpg-gold)] pb-2 font-display text-lg sm:text-xl font-extrabold text-[var(--rpg-text)] placeholder:text-[var(--rpg-muted)] focus:outline-none"
        />

        {/* Quick-add Item Bar */}
        <form onSubmit={handleAddItem} className="flex items-center gap-2">
          <input
            ref={newItemInputRef}
            type="text"
            value={newItemText}
            onChange={(e) => setNewItemText(e.target.value)}
            placeholder="Add an item..."
            aria-label="Add a checklist item"
            className="flex-1 min-w-0 min-h-[44px] bg-[var(--rpg-panel-inner)] border-2 border-[var(--rpg-border)] focus:border-[var(--rpg-gold)] px-3 text-base sm:text-sm text-[var(--rpg-text)] placeholder:text-[var(--rpg-muted)] focus:outline-none"
          />
          <button
            type="submit"
            disabled={!newItemText.trim()}
            className="rpg-btn rpg-btn-primary shrink-0"
          >
            <Plus className="w-4 h-4 shrink-0" />
            <span>Add</span>
          </button>
        </form>

        {/* Secondary List Actions (only when useful) */}
        {(items.length > 1 || doneCount > 0) && (
          <div className="flex flex-wrap items-center justify-between gap-2">
            {items.length > 1 ? (
              <button
                type="button"
                onClick={() => setReorderMode((v) => !v)}
                aria-pressed={reorderMode}
                className={`min-h-[38px] px-2.5 inline-flex items-center gap-1.5 text-xs font-semibold border-2 transition-colors cursor-pointer ${
                  reorderMode
                    ? 'bg-[var(--rpg-surface)] border-[var(--rpg-gold)] text-[var(--rpg-gold-hi)]'
                    : 'bg-[var(--rpg-panel-inner)] border-[var(--rpg-border)] text-[var(--rpg-muted)] hover:text-[var(--rpg-text)]'
                }`}
              >
                <ArrowUpDown className="w-3.5 h-3.5" />
                <span>{reorderMode ? 'Done Reordering' : 'Reorder'}</span>
              </button>
            ) : (
              <span />
            )}

            {doneCount > 0 && (
              <button
                type="button"
                onClick={handleClearCompleted}
                className="min-h-[38px] px-2.5 inline-flex items-center gap-1.5 text-xs font-semibold border border-[var(--rpg-border)] bg-[var(--rpg-panel-inner)] text-[var(--rpg-muted)] hover:text-[var(--rpg-text)] cursor-pointer"
              >
                <span>Clear checked ({doneCount})</span>
              </button>
            )}
          </div>
        )}

        {/* Checklist Items */}
        {items.length === 0 ? (
          <div className="rpg-panel-inner p-4 text-center text-xs text-[var(--rpg-muted)]">
            No items yet. Type above and tap Add to build your list.
          </div>
        ) : (
          <ul className="space-y-2">
            {items.map((item, idx) => (
              <li
                key={item.id}
                className={`rpg-panel-inner px-2.5 py-1.5 flex items-start gap-2 transition-opacity ${
                  item.completed ? 'opacity-75' : ''
                }`}
              >
                <button
                  type="button"
                  onClick={() => handleToggleItem(item.id)}
                  aria-label={item.completed ? 'Mark item incomplete' : 'Mark item complete'}
                  className="min-h-[44px] min-w-[44px] -ml-1 flex items-center justify-center shrink-0 cursor-pointer"
                >
                  <span
                    className={`w-6 h-6 border-2 flex items-center justify-center transition-colors ${
                      item.completed
                        ? 'bg-[var(--rpg-accent)] border-[var(--rpg-ink)] text-[#08120e]'
                        : 'bg-[var(--rpg-bg)] border-[var(--rpg-border-hi)] hover:border-[var(--rpg-gold)]'
                    }`}
                  >
                    {item.completed && <Check className="w-4 h-4 stroke-[3]" />}
                  </span>
                </button>

                <div className="flex-1 min-w-0 py-2.5">
                  <AutoSizeTextarea
                    value={item.text}
                    onChange={(nextText) => handleEditItemText(item.id, nextText)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.shiftKey) {
                        e.preventDefault();
                        e.currentTarget.blur();
                      }
                    }}
                    placeholder="Item text..."
                    ariaLabel="Checklist item text"
                    className={`w-full bg-transparent text-base sm:text-sm leading-snug focus:outline-none resize-none ${
                      item.completed
                        ? 'line-through text-[var(--rpg-muted)]'
                        : 'text-[var(--rpg-text)]'
                    }`}
                  />
                </div>

                <div className="flex items-center gap-0.5 shrink-0 pt-0.5">
                  {reorderMode && (
                    <>
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => handleMoveItem(idx, -1)}
                        aria-label="Move item up"
                        className="min-h-[40px] min-w-[36px] flex items-center justify-center text-[var(--rpg-muted)] hover:text-[var(--rpg-gold-hi)] disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
                      >
                        <ArrowUp className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === items.length - 1}
                        onClick={() => handleMoveItem(idx, 1)}
                        aria-label="Move item down"
                        className="min-h-[40px] min-w-[36px] flex items-center justify-center text-[var(--rpg-muted)] hover:text-[var(--rpg-gold-hi)] disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
                      >
                        <ArrowDown className="w-4 h-4" />
                      </button>
                    </>
                  )}

                  <button
                    type="button"
                    onClick={() => handleDeleteItem(item.id)}
                    aria-label="Delete item"
                    className="min-h-[40px] min-w-[36px] flex items-center justify-center text-[var(--rpg-muted)] hover:text-[var(--rpg-danger)] cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
};
