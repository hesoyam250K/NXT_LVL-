import React from 'react';
import { NotebookPen, ScrollText } from 'lucide-react';

interface QuestsHubTabsProps {
  activeTab: 'quests' | 'codex';
  questsCount?: number;
  codexCount?: number;
  onSelectQuests: () => void;
  onSelectCodex: () => void;
}

export const QuestsHubTabs: React.FC<QuestsHubTabsProps> = ({
  activeTab,
  questsCount,
  codexCount,
  onSelectQuests,
  onSelectCodex,
}) => {
  return (
    <div
      className="rpg-panel p-1.5 grid grid-cols-2 gap-1.5"
      role="tablist"
      aria-label="Quests hub sections"
    >
      <button
        type="button"
        role="tab"
        aria-selected={activeTab === 'quests'}
        onClick={onSelectQuests}
        className={`min-h-[42px] px-3 flex items-center justify-center gap-2 text-xs sm:text-sm font-display font-bold border-2 transition-colors cursor-pointer whitespace-nowrap ${
          activeTab === 'quests'
            ? 'bg-[var(--rpg-surface)] border-[var(--rpg-accent)] text-[var(--rpg-accent-hi)] shadow-[2px_2px_0_var(--rpg-ink)]'
            : 'bg-[var(--rpg-panel-inner)] border-[var(--rpg-border)] text-[var(--rpg-muted)] hover:text-[var(--rpg-text)]'
        }`}
      >
        <ScrollText className="w-4 h-4 shrink-0" />
        <span>Quests</span>
        {typeof questsCount === 'number' && (
          <span className="font-mono-num text-[11px] opacity-80">({questsCount})</span>
        )}
      </button>

      <button
        type="button"
        role="tab"
        aria-selected={activeTab === 'codex'}
        onClick={onSelectCodex}
        className={`min-h-[42px] px-3 flex items-center justify-center gap-2 text-xs sm:text-sm font-display font-bold border-2 transition-colors cursor-pointer whitespace-nowrap ${
          activeTab === 'codex'
            ? 'bg-[var(--rpg-surface)] border-[var(--rpg-gold)] text-[var(--rpg-gold-hi)] shadow-[2px_2px_0_var(--rpg-ink)]'
            : 'bg-[var(--rpg-panel-inner)] border-[var(--rpg-border)] text-[var(--rpg-muted)] hover:text-[var(--rpg-text)]'
        }`}
      >
        <NotebookPen className="w-4 h-4 shrink-0" />
        <span>Codex</span>
        {typeof codexCount === 'number' && (
          <span className="font-mono-num text-[11px] opacity-80">({codexCount})</span>
        )}
      </button>
    </div>
  );
};
