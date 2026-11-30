import React, { useMemo, useRef, useState } from 'react';
import { Check, Download, Share2 } from 'lucide-react';
import { CharacterProfile } from '../types/rpg';
import { getCharacterById } from '../utils/characters';
import {
  ACHIEVEMENTS,
  ATTRIBUTE_KEYS,
  ATTRIBUTE_META,
  calculateLevelState,
} from '../utils/progression';
import { PixelAvatar, PixelIcon } from './PixelSprites';
import { BottomSheetModal } from './BottomSheetModal';

interface CardGeneratorModalProps {
  isOpen: boolean;
  onClose: () => void;
  profile: CharacterProfile;
  cardType?: 'character' | 'victory';
  victoryData?: { bossName: string; challengeTitle: string; xpReward: number };
}

export const CardGeneratorModal: React.FC<CardGeneratorModalProps> = ({
  isOpen,
  onClose,
  profile,
  cardType = 'character',
  victoryData,
}) => {
  const cardRef = useRef<HTMLDivElement | null>(null);
  const [exporting, setExporting] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [showAttributes, setShowAttributes] = useState(true);
  const [selectedBadges, setSelectedBadges] = useState<string[]>([]);

  const unlockedList = useMemo(
    () => ACHIEVEMENTS.filter((a) => Boolean(profile.unlockedAchievements[a.id])),
    [profile.unlockedAchievements]
  );

  const displayedBadges = useMemo(() => {
    if (selectedBadges.length > 0) {
      return unlockedList.filter((a) => selectedBadges.includes(a.id)).slice(0, 3);
    }
    return unlockedList.slice(0, 3);
  }, [selectedBadges, unlockedList]);

  if (!isOpen) return null;

  const levelState = calculateLevelState(profile.totalXp);
  const character = getCharacterById(profile.archetype, profile.gender);
  const characterAttr = ATTRIBUTE_META[character.attribute];

  const toggleBadge = (id: string) => {
    setSelectedBadges((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 3) return [...prev.slice(1), id];
      return [...prev, id];
    });
  };

  const renderCanvas = async (): Promise<HTMLCanvasElement | null> => {
    if (!cardRef.current) return null;
    const html2canvasModule = await import('html2canvas');
    const bgColor =
      getComputedStyle(document.documentElement).getPropertyValue('--rpg-bg').trim() || '#0d0e12';
    return html2canvasModule.default(cardRef.current, {
      scale: 2,
      backgroundColor: bgColor,
      logging: false,
      useCORS: true,
    });
  };

  const handleDownloadImage = async () => {
    setExporting(true);
    setFeedback(null);
    try {
      const canvas = await renderCanvas();
      if (!canvas) {
        setFeedback('Unable to generate card preview.');
        return;
      }
      const dataUrl = canvas.toDataURL('image/png');
      const link = document.createElement('a');
      link.download =
        cardType === 'victory'
          ? `NXT_LVL_Victory_${profile.name.replace(/\s+/g, '_')}.png`
          : `NXT_LVL_${profile.name.replace(/\s+/g, '_')}_Card.png`;
      link.href = dataUrl;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setFeedback('Card image saved as PNG.');
    } catch {
      setFeedback('Could not export card image on this browser.');
    } finally {
      setExporting(false);
    }
  };

  const handleNativeShare = async () => {
    if (!navigator.share) return;
    setExporting(true);
    setFeedback(null);
    try {
      const canvas = await renderCanvas();
      if (!canvas) return;
      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob((b) => resolve(b), 'image/png')
      );
      if (!blob) return;
      const file = new File([blob], 'nxt_lvl_card.png', { type: 'image/png' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          title: 'NXT LVL Card',
          text:
            cardType === 'victory' && victoryData
              ? `Defeated ${victoryData.bossName} in NXT LVL!`
              : `Level ${levelState.level} ${profile.name} (${levelState.rank.name}) in NXT LVL!`,
          files: [file],
        });
      } else {
        await navigator.share({
          title: 'NXT LVL',
          text: `Level ${levelState.level} ${profile.name} (${levelState.rank.name}) · ${profile.totalXp.toLocaleString()} XP`,
        });
      }
    } catch {
      // User dismissed native share sheet
    } finally {
      setExporting(false);
    }
  };

  return (
    <BottomSheetModal
      isOpen={isOpen}
      onClose={onClose}
      title={cardType === 'victory' ? 'Victory Card' : 'Character Card'}
      titleAccentColor="var(--rpg-gold-hi)"
      maxWidthClass="max-w-md"
    >
      <div className="space-y-4">
        {/* Trading Card Render Frame */}
        <div className="flex justify-center">
          <div
            ref={cardRef}
            className="w-full max-w-[320px] p-5 border-4 border-[var(--rpg-gold)] bg-[var(--rpg-panel)] shadow-[6px_6px_0px_var(--rpg-ink)] space-y-4 text-[var(--rpg-text)] relative overflow-hidden"
            style={{
              backgroundImage: 'radial-gradient(var(--rpg-dot) 1px, transparent 1px)',
              backgroundSize: '12px 12px',
            }}
          >
            {/* Top Header */}
            <div className="flex items-center justify-between border-b-2 border-[var(--rpg-border)] pb-2.5">
              <div>
                <span className="font-pixel text-[10px] text-[var(--rpg-gold-hi)]">
                  NXT LVL
                </span>
                <p className="font-display text-xs font-bold text-[var(--rpg-muted)]">
                  {levelState.rank.name}
                </p>
              </div>
              <div className="rpg-panel-inner px-2 py-0.5 border-[var(--rpg-gold)]">
                <span className="font-pixel text-xs text-[var(--rpg-gold-hi)] font-mono-num">
                  LV.{levelState.level}
                </span>
              </div>
            </div>

            {cardType === 'victory' && victoryData ? (
              <div className="text-center space-y-2.5 py-2">
                <div className="inline-flex items-center gap-2 px-3 py-1.5 border-2 border-[var(--rpg-danger)] bg-[var(--rpg-surface)]">
                  <PixelIcon name="trophy" size={16} color="var(--rpg-gold)" />
                  <span className="font-pixel text-[11px] text-[var(--rpg-danger)]">
                    WEEKLY BOSS DEFEATED
                  </span>
                </div>
                <h3 className="font-display text-lg font-extrabold text-[var(--rpg-text)]">
                  {victoryData.bossName}
                </h3>
                <p className="text-xs text-[var(--rpg-muted)]">{victoryData.challengeTitle}</p>
                <p className="font-mono-num text-sm font-bold text-[var(--rpg-gold-hi)]">
                  +{victoryData.xpReward} XP Earned
                </p>
                <div className="pt-2 flex items-center justify-center gap-2.5">
                  <div className="border-2 border-[var(--rpg-ink)] shadow-[2px_2px_0_var(--rpg-ink)] shrink-0">
                    <PixelAvatar archetype={character.id} gender={profile.gender} size={44} />
                  </div>
                  <div className="text-left">
                    <p className="text-xs font-bold text-[var(--rpg-text)]">{profile.name}</p>
                    <p className="text-[10px] font-semibold" style={{ color: character.color }}>
                      {character.name}
                    </p>
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="flex items-center gap-3">
                  <div className="border-2 border-[var(--rpg-ink)] bg-[var(--rpg-panel-inner)] shrink-0 shadow-[2px_2px_0_var(--rpg-ink)]">
                    <PixelAvatar archetype={character.id} gender={profile.gender} size={68} />
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-display text-base font-extrabold text-[var(--rpg-text)] truncate">
                      {profile.name}
                    </h3>
                    <p className="text-xs font-bold" style={{ color: character.color }}>
                      {character.name}
                    </p>
                    <p className="text-[11px] text-[var(--rpg-muted)] capitalize">
                      {profile.gender} ·{' '}
                      <span style={{ color: characterAttr.color }} className="font-semibold">
                        {characterAttr.label}
                      </span>
                    </p>
                    <p className="text-[11px] text-[var(--rpg-muted)] truncate">{profile.activeTitle}</p>
                  </div>
                </div>

                {showAttributes && (
                  <div className="grid grid-cols-2 gap-1.5 pt-1">
                    {ATTRIBUTE_KEYS.map((key) => {
                      const meta = ATTRIBUTE_META[key];
                      const pts = profile.attributes[key] || 0;
                      return (
                        <div
                          key={key}
                          className="rpg-panel-inner px-2 py-1.5 flex items-center justify-between text-xs"
                        >
                          <span className="font-semibold text-[11px]" style={{ color: meta.color }}>
                            {meta.label}
                          </span>
                          <span className="font-mono-num font-bold text-[var(--rpg-text)]">{pts}</span>
                        </div>
                      );
                    })}
                  </div>
                )}

                {displayedBadges.length > 0 && (
                  <div className="pt-1 flex flex-wrap gap-1.5">
                    {displayedBadges.map((badge) => (
                      <span
                        key={badge.id}
                        className="inline-flex items-center gap-1 px-2 py-0.5 bg-[var(--rpg-surface)] border border-[var(--rpg-border)] text-[10px] text-[var(--rpg-text)]"
                      >
                        <PixelIcon name={badge.icon} size={11} color={badge.accent} />
                        <span>{badge.title}</span>
                      </span>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Footer Watermark */}
            <div className="border-t-2 border-[var(--rpg-border)] pt-2 flex items-center justify-between text-[10px] text-[var(--rpg-muted)] font-mono-num">
              <span>{profile.totalXp.toLocaleString()} XP</span>
              <span className="font-pixel text-[var(--rpg-accent-hi)]">NXT LVL</span>
            </div>
          </div>
        </div>

        {/* Simple Customisation */}
        {cardType === 'character' && (
          <div className="space-y-2.5 pt-1">
            <div className="flex items-center justify-between text-xs">
              <span className="text-[var(--rpg-muted)]">Include attributes</span>
              <button
                type="button"
                onClick={() => setShowAttributes((v) => !v)}
                className={`min-h-[34px] px-2.5 font-pixel text-[10px] border-2 cursor-pointer ${
                  showAttributes
                    ? 'bg-[var(--rpg-accent)] border-[var(--rpg-ink)] text-[#08120e]'
                    : 'bg-[var(--rpg-panel-inner)] border-[var(--rpg-border)] text-[var(--rpg-muted)]'
                }`}
              >
                {showAttributes ? 'ON' : 'OFF'}
              </button>
            </div>

            {unlockedList.length > 0 && (
              <div className="space-y-1.5">
                <p className="text-[11px] text-[var(--rpg-muted)]">
                  Featured badges (up to 3):
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {unlockedList.map((ach) => {
                    const active = displayedBadges.some((b) => b.id === ach.id);
                    return (
                      <button
                        key={ach.id}
                        type="button"
                        onClick={() => toggleBadge(ach.id)}
                        className={`min-h-[34px] px-2.5 inline-flex items-center gap-1.5 text-[11px] border-2 cursor-pointer ${
                          active
                            ? 'bg-[var(--rpg-surface)] border-[var(--rpg-gold)] text-[var(--rpg-text)]'
                            : 'bg-[var(--rpg-panel-inner)] border-[var(--rpg-border)] text-[var(--rpg-muted)]'
                        }`}
                      >
                        {active && <Check className="w-3 h-3 text-[var(--rpg-gold)]" />}
                        <span>{ach.title}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}

        {feedback && (
          <p className="text-xs text-center font-medium text-[var(--rpg-accent-hi)]">{feedback}</p>
        )}

        {/* Action Buttons */}
        <div className="flex gap-2.5 pt-1">
          <button
            type="button"
            disabled={exporting}
            onClick={() => void handleDownloadImage()}
            className="rpg-btn rpg-btn-primary flex-1"
          >
            <Download className="w-4 h-4" />
            <span>{exporting ? 'Saving...' : 'Download PNG'}</span>
          </button>
          {typeof navigator !== 'undefined' && 'share' in navigator && (
            <button
              type="button"
              disabled={exporting}
              onClick={() => void handleNativeShare()}
              className="rpg-btn rpg-btn-gold flex-1"
            >
              <Share2 className="w-4 h-4" />
              <span>Share</span>
            </button>
          )}
        </div>
      </div>
    </BottomSheetModal>
  );
};
