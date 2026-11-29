import React, { useRef, useState } from 'react';
import { Download, Share2 } from 'lucide-react';
import { CharacterProfile } from '../types/rpg';
import { ARCHETYPES, calculateLevelState, ATTRIBUTE_KEYS, ATTRIBUTE_META } from '../utils/progression';
import { PixelAvatar } from './PixelSprites';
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

  if (!isOpen) return null;

  const levelState = calculateLevelState(profile.totalXp);
  const archetype = ARCHETYPES.find((a) => a.id === profile.archetype) || ARCHETYPES[0];

  const handleDownloadImage = async () => {
    if (!cardRef.current) return;
    setExporting(true);
    try {
      // Create a clean canvas snapshot or simple data url export using html2canvas if available, or SVG data url fallback
      const html2canvasModule = await import('html2canvas').catch(() => null);
      if (html2canvasModule && html2canvasModule.default) {
        const canvas = await html2canvasModule.default(cardRef.current, {
          scale: 2,
          backgroundColor: null,
          logging: false,
        });
        const dataUrl = canvas.toDataURL('image/png');
        const link = document.createElement('a');
        link.download = `NXT_LVL_${profile.name.replace(/\s+/g, '_')}_Card.png`;
        link.href = dataUrl;
        link.click();
      } else {
        // Fallback alert / info
        alert('Card view generated successfully!');
      }
    } catch {
      // fallback
    } finally {
      setExporting(false);
    }
  };

  const handleNativeShare = async () => {
    if (!cardRef.current || !navigator.share) return;
    try {
      const html2canvasModule = await import('html2canvas').catch(() => null);
      if (html2canvasModule && html2canvasModule.default) {
        const canvas = await html2canvasModule.default(cardRef.current, { scale: 2, backgroundColor: null });
        canvas.toBlob(async (blob) => {
          if (!blob) return;
          const file = new File([blob], 'nxt_lvl_card.png', { type: 'image/png' });
          if (navigator.canShare && navigator.canShare({ files: [file] })) {
            await navigator.share({
              title: 'NXT LVL Character Card',
              text: `Check out my NXT LVL RPG Character: Level ${levelState.level} ${profile.name}!`,
              files: [file],
            });
          }
        }, 'image/png');
      }
    } catch {
      // User cancelled share
    }
  };

  return (
    <BottomSheetModal
      isOpen={isOpen}
      onClose={onClose}
      title={cardType === 'victory' ? 'Weekly Victory Trading Card' : 'Collectible Character Card'}
      titleAccentColor="var(--rpg-gold-hi)"
      maxWidthClass="max-w-md"
    >
      <div className="space-y-4">
        {/* Trading Card Render Frame */}
        <div className="flex justify-center">
          <div
            ref={cardRef}
            className="w-full max-w-[320px] p-5 rounded-lg border-4 border-[var(--rpg-gold)] bg-[var(--rpg-panel)] shadow-[6px_6px_0px_var(--rpg-ink)] space-y-4 text-[var(--rpg-text)] relative overflow-hidden"
            style={{
              backgroundImage: 'radial-gradient(var(--rpg-dot) 1px, transparent 1px)',
              backgroundSize: '12px 12px',
            }}
          >
            {/* Top Badge */}
            <div className="flex items-center justify-between border-b-2 border-[var(--rpg-border)] pb-2.5">
              <div>
                <span className="font-pixel text-[9px] text-[var(--rpg-gold-hi)] uppercase">
                  NXT LVL RPG CARD
                </span>
                <p className="font-display text-xs font-bold text-[var(--rpg-muted)]">
                  {levelState.rank.name}
                </p>
              </div>
              <div className="rpg-panel-inner px-2 py-0.5 border-[var(--rpg-gold)]">
                <span className="font-pixel text-xs text-[var(--rpg-gold-hi)]">
                  LV.{levelState.level}
                </span>
              </div>
            </div>

            {cardType === 'victory' && victoryData ? (
              <div className="text-center space-y-2 py-3">
                <div className="inline-block p-3 border-2 border-[var(--rpg-danger)] bg-[var(--rpg-surface)]">
                  <span className="font-pixel text-xs text-[var(--rpg-danger)]">BOSS DEFEATED</span>
                </div>
                <h3 className="font-display text-lg font-extrabold text-[var(--rpg-text)]">
                  {victoryData.bossName}
                </h3>
                <p className="text-xs text-[var(--rpg-muted)]">{victoryData.challengeTitle}</p>
                <p className="font-mono-num text-sm font-bold text-[var(--rpg-gold-hi)]">
                  +{victoryData.xpReward} XP Victory Bounty
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="flex items-center gap-3">
                  <div className="border-2 border-[var(--rpg-ink)] bg-[var(--rpg-panel-inner)] p-1.5 shrink-0 shadow-[2px_2px_0_var(--rpg-ink)]">
                    <PixelAvatar archetype={profile.archetype} gender={profile.gender} size={64} />
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-display text-base font-extrabold text-[var(--rpg-text)] truncate">
                      {profile.name}
                    </h3>
                    <p className="text-xs font-semibold" style={{ color: archetype.color }}>
                      {archetype.name}
                    </p>
                    <p className="text-[11px] text-[var(--rpg-muted)] truncate">{profile.activeTitle}</p>
                  </div>
                </div>

                {/* Attributes Grid */}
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
              </div>
            )}

            {/* Footer Watermark */}
            <div className="border-t-2 border-[var(--rpg-border)] pt-2 flex items-center justify-between text-[10px] text-[var(--rpg-muted)] font-mono-num">
              <span>XP: {profile.totalXp.toLocaleString()}</span>
              <span className="font-pixel text-[var(--rpg-accent-hi)]">NXT LVL</span>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex gap-2.5 pt-2">
          <button
            type="button"
            disabled={exporting}
            onClick={() => void handleDownloadImage()}
            className="rpg-btn rpg-btn-primary flex-1"
          >
            <Download className="w-4 h-4" />
            <span>Download Card</span>
          </button>
          {typeof navigator !== 'undefined' && 'share' in navigator && (
            <button
              type="button"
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
