import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Check, Download, Share2 } from 'lucide-react';
import { CharacterProfile } from '../types/rpg';
import { ACHIEVEMENTS, calculateLevelState } from '../utils/progression';
import { CARD_HEIGHT, CARD_WIDTH, renderCharacterCardCanvas } from '../utils/cardRenderer';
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
  const renderedCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [rendering, setRendering] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [showAttributes, setShowAttributes] = useState(true);
  const [selectedBadges, setSelectedBadges] = useState<string[]>([]);

  const unlockedList = useMemo(
    () => ACHIEVEMENTS.filter((a) => Boolean(profile.unlockedAchievements[a.id])),
    [profile.unlockedAchievements]
  );

  const featuredBadgeIds = useMemo(() => {
    if (selectedBadges.length > 0) {
      return unlockedList
        .filter((a) => selectedBadges.includes(a.id))
        .slice(0, 2)
        .map((a) => a.id);
    }
    return unlockedList.slice(0, 2).map((a) => a.id);
  }, [selectedBadges, unlockedList]);

  const buildCardCanvas = useCallback(async () => {
    return renderCharacterCardCanvas({
      profile,
      cardType,
      showAttributes,
      featuredBadgeIds,
      victoryData,
    });
  }, [profile, cardType, showAttributes, featuredBadgeIds, victoryData]);

  useEffect(() => {
    if (!isOpen) return;
    let active = true;
    setRendering(true);
    setFeedback(null);

    buildCardCanvas()
      .then((canvas) => {
        if (!active) return;
        renderedCanvasRef.current = canvas;
        setPreviewUrl(canvas.toDataURL('image/png'));
      })
      .catch(() => {
        if (!active) return;
        setFeedback('Unable to render card preview.');
      })
      .finally(() => {
        if (active) setRendering(false);
      });

    return () => {
      active = false;
    };
  }, [isOpen, buildCardCanvas]);

  if (!isOpen) return null;

  const levelState = calculateLevelState(profile.totalXp);

  const toggleBadge = (id: string) => {
    setSelectedBadges((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 2) return [...prev.slice(1), id];
      return [...prev, id];
    });
  };

  const getFreshCanvas = async (): Promise<HTMLCanvasElement> => {
    if (renderedCanvasRef.current) return renderedCanvasRef.current;
    const canvas = await buildCardCanvas();
    renderedCanvasRef.current = canvas;
    return canvas;
  };

  const handleDownloadImage = async () => {
    setExporting(true);
    setFeedback(null);
    try {
      const canvas = await getFreshCanvas();
      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob((b) => resolve(b), 'image/png')
      );

      const safeName = profile.name.trim().replace(/\s+/g, '_') || 'Adventurer';
      const filename =
        cardType === 'victory'
          ? `NXT_LVL_Victory_${safeName}.png`
          : `NXT_LVL_${safeName}_Card.png`;

      if (blob) {
        const objectUrl = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.download = filename;
        link.href = objectUrl;
        document.body.appendChild(link);
        link.click();
        link.remove();
        window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1500);
      } else {
        const dataUrl = canvas.toDataURL('image/png');
        const link = document.createElement('a');
        link.download = filename;
        link.href = dataUrl;
        document.body.appendChild(link);
        link.click();
        link.remove();
      }
      setFeedback(`Saved high-res card (${CARD_WIDTH}×${CARD_HEIGHT} PNG).`);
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
      const canvas = await getFreshCanvas();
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
      title={cardType === 'victory' ? 'Victory Card' : 'Export Character Card'}
      titleAccentColor="var(--rpg-gold-hi)"
      maxWidthClass="max-w-md"
    >
      <div className="space-y-4">
        {/* Exact Preview of the Exported High-Res PNG */}
        <div className="flex justify-center">
          <div className="w-full max-w-[320px] aspect-[4/5] bg-[var(--rpg-panel-inner)] border-2 border-[var(--rpg-border-hi)] shadow-[4px_4px_0px_var(--rpg-ink)] flex items-center justify-center overflow-hidden">
            {previewUrl ? (
              <img
                src={previewUrl}
                alt={`${profile.name} NXT LVL Character Card`}
                className={`w-full h-full object-contain transition-opacity duration-150 ${
                  rendering ? 'opacity-65' : 'opacity-100'
                }`}
              />
            ) : (
              <span className="font-pixel text-[11px] text-[var(--rpg-muted)]">
                Generating card...
              </span>
            )}
          </div>
        </div>

        {/* Simple Customisation */}
        {cardType === 'character' && (
          <div className="space-y-2.5 pt-1">
            <div className="flex items-center justify-between text-xs">
              <span className="text-[var(--rpg-muted)]">Include 6 attributes</span>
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
                  Featured honors (up to 2):
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {unlockedList.map((ach) => {
                    const active = featuredBadgeIds.includes(ach.id);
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
            disabled={exporting || rendering}
            onClick={() => void handleDownloadImage()}
            className="rpg-btn rpg-btn-primary flex-1"
          >
            <Download className="w-4 h-4" />
            <span>{exporting ? 'Saving...' : 'Download PNG'}</span>
          </button>
          {typeof navigator !== 'undefined' && 'share' in navigator && (
            <button
              type="button"
              disabled={exporting || rendering}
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
