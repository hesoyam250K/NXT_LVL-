import { AchievementDef, CharacterProfile } from '../types/rpg';
import { BRAND_LOGO_SRC } from '../components/BrandLogo';
import { getCharacterById } from './characters';
import {
  ACHIEVEMENTS,
  ATTRIBUTE_KEYS,
  ATTRIBUTE_META,
  calculateLevelState,
  getAttributeLevelState,
} from './progression';

export const CARD_WIDTH = 1080;
export const CARD_HEIGHT = 1350;

export interface CardRenderOptions {
  profile: CharacterProfile;
  cardType: 'character' | 'victory';
  showAttributes: boolean;
  featuredBadgeIds: string[];
  victoryData?: {
    bossName: string;
    challengeTitle: string;
    xpReward: number;
  };
}

interface Palette {
  bg: string;
  surface: string;
  panel: string;
  panelInner: string;
  border: string;
  borderHi: string;
  ink: string;
  text: string;
  muted: string;
  accent: string;
  accentHi: string;
  secondary: string;
  gold: string;
  goldHi: string;
  danger: string;
  isLight: boolean;
}

function readThemePalette(): Palette {
  const styles = getComputedStyle(document.documentElement);
  const pick = (name: string, fallback: string) =>
    styles.getPropertyValue(name).trim() || fallback;

  const themeAttr = document.documentElement.getAttribute('data-theme');
  const isLight = themeAttr === 'stone-light' || themeAttr === 'ancient-scroll';

  return {
    bg: pick('--rpg-bg', '#0d0e12'),
    surface: pick('--rpg-surface', '#14161e'),
    panel: pick('--rpg-panel', '#1b1e28'),
    panelInner: pick('--rpg-panel-inner', '#12141b'),
    border: pick('--rpg-border', '#2f3545'),
    borderHi: pick('--rpg-border-hi', '#474f66'),
    ink: pick('--rpg-ink', '#06070a'),
    text: pick('--rpg-text', '#efeae0'),
    muted: pick('--rpg-muted', '#989fb2'),
    accent: pick('--rpg-accent', '#10b981'),
    accentHi: pick('--rpg-accent-hi', '#34d399'),
    secondary: pick('--rpg-secondary', '#8b5cf6'),
    gold: pick('--rpg-gold', '#d4a64a'),
    goldHi: pick('--rpg-gold-hi', '#f3c969'),
    danger: pick('--rpg-danger', '#e05252'),
    isLight,
  };
}

async function ensureFontsReady(): Promise<void> {
  if (typeof document === 'undefined' || !('fonts' in document)) return;
  try {
    await Promise.race([
      Promise.all([
        document.fonts.load('800 48px "Bricolage Grotesque"'),
        document.fonts.load('700 28px "Silkscreen"'),
        document.fonts.load('600 24px "Plus Jakarta Sans"'),
        document.fonts.ready,
      ]),
      new Promise((resolve) => setTimeout(resolve, 1600)),
    ]);
  } catch {
    // Fallback fonts handle offline environments gracefully
  }
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function truncateToWidth(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string {
  if (ctx.measureText(text).width <= maxWidth) return text;
  const ellipsis = '…';
  let lo = 0;
  let hi = text.length;
  while (lo < hi) {
    const mid = Math.ceil((lo + hi) / 2);
    const candidate = text.slice(0, mid) + ellipsis;
    if (ctx.measureText(candidate).width <= maxWidth) {
      lo = mid;
    } else {
      hi = mid - 1;
    }
  }
  return lo <= 0 ? ellipsis : text.slice(0, lo) + ellipsis;
}

function fitFontSize(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  makeFont: (size: number) => string,
  startSize: number,
  minSize: number
): { font: string; text: string; size: number } {
  for (let size = startSize; size >= minSize; size -= 2) {
    const font = makeFont(size);
    ctx.font = font;
    if (ctx.measureText(text).width <= maxWidth) {
      return { font, text, size };
    }
  }
  const minFont = makeFont(minSize);
  ctx.font = minFont;
  return {
    font: minFont,
    text: truncateToWidth(ctx, text, maxWidth),
    size: minSize,
  };
}

function drawBoxWithShadow(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  fill: string,
  border: string,
  shadowColor: string,
  borderWidth = 3,
  shadowOffset = 6
) {
  ctx.fillStyle = shadowColor;
  ctx.fillRect(x + shadowOffset, y + shadowOffset, w, h);

  ctx.fillStyle = fill;
  ctx.fillRect(x, y, w, h);

  ctx.strokeStyle = border;
  ctx.lineWidth = borderWidth;
  ctx.strokeRect(
    x + borderWidth / 2,
    y + borderWidth / 2,
    w - borderWidth,
    h - borderWidth
  );
}

function drawSegmentedBar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  percent: number,
  fillColor: string,
  trackColor: string,
  inkColor: string,
  segments = 16
) {
  ctx.fillStyle = trackColor;
  ctx.fillRect(x, y, w, h);

  const innerX = x + 3;
  const innerY = y + 3;
  const innerW = w - 6;
  const innerH = h - 6;
  const fillW = Math.max(0, Math.min(innerW, Math.round((innerW * percent) / 100)));

  if (fillW > 0) {
    ctx.fillStyle = fillColor;
    ctx.fillRect(innerX, innerY, fillW, innerH);
  }

  // Crisp retro arcade vertical segment dividers
  ctx.fillStyle = 'rgba(6, 7, 10, 0.36)';
  const step = innerW / segments;
  for (let i = 1; i < segments; i++) {
    const sx = Math.round(innerX + i * step);
    ctx.fillRect(sx, innerY, 3, innerH);
  }

  ctx.strokeStyle = inkColor;
  ctx.lineWidth = 3;
  ctx.strokeRect(x + 1.5, y + 1.5, w - 3, h - 3);
}

function drawCornerOrnament(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  dx: 1 | -1,
  dy: 1 | -1,
  color: string
) {
  ctx.fillStyle = color;
  // Crisp stepped pixel L-bracket
  ctx.fillRect(dx === 1 ? cx : cx - 26, dy === 1 ? cy : cy - 5, 26, 5);
  ctx.fillRect(dx === 1 ? cx : cx - 5, dy === 1 ? cy : cy - 26, 5, 26);
  ctx.fillRect(dx === 1 ? cx + 8 : cx - 14, dy === 1 ? cy + 8 : cy - 14, 6, 6);
}

function drawSectionHeader(
  ctx: CanvasRenderingContext2D,
  title: string,
  x: number,
  y: number,
  w: number,
  palette: Palette
) {
  ctx.font = '700 18px "Silkscreen", monospace';
  const textWidth = ctx.measureText(title).width;
  const gap = 20;
  const lineW = Math.max(24, (w - textWidth - gap * 2) / 2);

  ctx.fillStyle = palette.borderHi;
  ctx.fillRect(x, y - 1, lineW, 2);
  ctx.fillRect(x + w - lineW, y - 1, lineW, 2);

  ctx.fillStyle = palette.goldHi;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, x + w / 2, y);
}

function drawBadgeGlyph(
  ctx: CanvasRenderingContext2D,
  icon: AchievementDef['icon'],
  cx: number,
  cy: number,
  color: string
) {
  ctx.save();
  ctx.fillStyle = color;
  // Crisp geometric pixel-style emblem centered at (cx, cy)
  if (icon === 'crown') {
    ctx.fillRect(cx - 12, cy + 4, 24, 6);
    ctx.fillRect(cx - 12, cy - 6, 5, 10);
    ctx.fillRect(cx - 3, cy - 10, 6, 14);
    ctx.fillRect(cx + 7, cy - 6, 5, 10);
  } else if (icon === 'flame') {
    ctx.fillRect(cx - 4, cy - 12, 8, 6);
    ctx.fillRect(cx - 8, cy - 6, 16, 10);
    ctx.fillRect(cx - 6, cy + 4, 12, 6);
  } else if (icon === 'shield') {
    ctx.fillRect(cx - 10, cy - 10, 20, 12);
    ctx.fillRect(cx - 8, cy + 2, 16, 5);
    ctx.fillRect(cx - 4, cy + 7, 8, 4);
  } else if (icon === 'trophy') {
    ctx.fillRect(cx - 10, cy - 10, 20, 10);
    ctx.fillRect(cx - 4, cy, 8, 6);
    ctx.fillRect(cx - 8, cy + 6, 16, 4);
  } else {
    // Crisp 4-point star / gem
    ctx.fillRect(cx - 3, cy - 12, 6, 24);
    ctx.fillRect(cx - 12, cy - 3, 24, 6);
    ctx.fillRect(cx - 7, cy - 7, 14, 14);
  }
  ctx.restore();
}

export async function renderCharacterCardCanvas(
  options: CardRenderOptions
): Promise<HTMLCanvasElement> {
  const { profile, cardType, showAttributes, featuredBadgeIds, victoryData } = options;

  await ensureFontsReady();

  const palette = readThemePalette();
  const character = getCharacterById(profile.archetype, profile.gender);
  const charAttr = ATTRIBUTE_META[character.attribute];
  const levelState = calculateLevelState(profile.totalXp);
  const [portraitImg, brandLogoImg] = await Promise.all([
    loadImage(character.image),
    loadImage(BRAND_LOGO_SRC),
  ]);

  const canvas = document.createElement('canvas');
  canvas.width = CARD_WIDTH;
  canvas.height = CARD_HEIGHT;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('2D canvas context unavailable');
  }

  // 1. Background Surface + Radial Archetype Glow + Arcade Dot Matrix
  ctx.fillStyle = palette.bg;
  ctx.fillRect(0, 0, CARD_WIDTH, CARD_HEIGHT);

  const glow = ctx.createRadialGradient(280, 380, 40, 280, 380, 620);
  glow.addColorStop(0, `${character.color}33`);
  glow.addColorStop(0.55, `${palette.accent}16`);
  glow.addColorStop(1, 'transparent');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, CARD_WIDTH, CARD_HEIGHT);

  ctx.fillStyle = palette.isLight ? 'rgba(27,29,36,0.08)' : 'rgba(239,234,224,0.06)';
  for (let gx = 16; gx < CARD_WIDTH; gx += 18) {
    for (let gy = 16; gy < CARD_HEIGHT; gy += 18) {
      ctx.fillRect(gx, gy, 2, 2);
    }
  }

  // 2. Collector Card Main Frame
  const frameX = 44;
  const frameY = 44;
  const frameW = CARD_WIDTH - 88;
  const frameH = CARD_HEIGHT - 88;

  drawBoxWithShadow(
    ctx,
    frameX,
    frameY,
    frameW,
    frameH,
    palette.panel,
    palette.gold,
    palette.ink,
    5,
    10
  );

  // Inner subtle frame line
  ctx.strokeStyle = palette.borderHi;
  ctx.lineWidth = 2;
  ctx.strokeRect(frameX + 14, frameY + 14, frameW - 28, frameH - 28);

  // Ornamental pixel corners
  drawCornerOrnament(ctx, frameX + 22, frameY + 22, 1, 1, palette.goldHi);
  drawCornerOrnament(ctx, frameX + frameW - 22, frameY + 22, -1, 1, palette.goldHi);
  drawCornerOrnament(ctx, frameX + 22, frameY + frameH - 22, 1, -1, palette.goldHi);
  drawCornerOrnament(ctx, frameX + frameW - 22, frameY + frameH - 22, -1, -1, palette.goldHi);

  const contentX = 86;
  const contentW = CARD_WIDTH - 172; // 908 px

  // 3. Top Header Band
  const headerY = 92;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';

  const titleOffsetX = brandLogoImg ? 64 : 38;
  if (brandLogoImg) {
    ctx.drawImage(brandLogoImg, contentX, headerY + 2, 50, 50);
  } else {
    // Fallback gold pixel diamond emblem
    ctx.fillStyle = palette.goldHi;
    ctx.save();
    ctx.translate(contentX + 12, headerY + 18);
    ctx.rotate(Math.PI / 4);
    ctx.fillRect(-10, -10, 20, 20);
    ctx.restore();
  }

  ctx.font = '700 32px "Silkscreen", monospace';
  ctx.fillStyle = palette.goldHi;
  ctx.fillText('NXT LVL', contentX + titleOffsetX, headerY + 14);

  ctx.font = '600 14px "Plus Jakarta Sans", sans-serif';
  ctx.fillStyle = palette.muted;
  ctx.fillText(
    cardType === 'victory' ? 'WEEKLY ADVERSARY · VICTORY RECORD' : 'LIFE RPG · IDENTITY CARD',
    contentX + titleOffsetX,
    headerY + 44
  );

  // Top-right Level Plate
  const lvLabel = `LV.${levelState.level}`;
  ctx.font = '700 28px "Silkscreen", monospace';
  const lvTextW = ctx.measureText(lvLabel).width;
  const lvBoxW = Math.max(152, lvTextW + 44);
  const lvBoxX = contentX + contentW - lvBoxW;
  drawBoxWithShadow(
    ctx,
    lvBoxX,
    headerY - 2,
    lvBoxW,
    58,
    palette.panelInner,
    palette.gold,
    palette.ink,
    3,
    4
  );
  ctx.font = '700 28px "Silkscreen", monospace';
  ctx.fillStyle = palette.goldHi;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(lvLabel, lvBoxX + lvBoxW / 2, headerY + 28);

  // Header divider with centered gold pip
  ctx.fillStyle = palette.border;
  ctx.fillRect(contentX, 174, contentW, 2);
  ctx.fillStyle = palette.gold;
  ctx.fillRect(CARD_WIDTH / 2 - 28, 172, 56, 6);

  if (cardType === 'victory' && victoryData) {
    // Victory layout (for future Weekly Adversary reactivation)
    drawBoxWithShadow(
      ctx,
      contentX + 120,
      230,
      contentW - 240,
      62,
      palette.surface,
      palette.danger,
      palette.ink,
      3,
      5
    );
    ctx.font = '700 24px "Silkscreen", monospace';
    ctx.fillStyle = palette.danger;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('WEEKLY BOSS DEFEATED', CARD_WIDTH / 2, 262);

    const bossFit = fitFontSize(
      ctx,
      victoryData.bossName,
      contentW - 40,
      (s) => `800 ${s}px "Bricolage Grotesque", sans-serif`,
      52,
      32
    );
    ctx.font = bossFit.font;
    ctx.fillStyle = palette.text;
    ctx.fillText(bossFit.text, CARD_WIDTH / 2, 360);

    ctx.font = '600 24px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = palette.muted;
    ctx.fillText(truncateToWidth(ctx, victoryData.challengeTitle, contentW - 60), CARD_WIDTH / 2, 415);

    ctx.font = '700 32px "Silkscreen", monospace';
    ctx.fillStyle = palette.goldHi;
    ctx.fillText(`+${victoryData.xpReward} XP EARNED`, CARD_WIDTH / 2, 480);

    const vPortSize = 360;
    const vPortX = CARD_WIDTH / 2 - vPortSize / 2;
    const vPortY = 545;
    drawBoxWithShadow(
      ctx,
      vPortX,
      vPortY,
      vPortSize,
      vPortSize,
      palette.panelInner,
      palette.gold,
      palette.ink,
      5,
      8
    );
    if (portraitImg) {
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(portraitImg, vPortX + 8, vPortY + 8, vPortSize - 16, vPortSize - 16);
      ctx.restore();
    }

    const nameFit = fitFontSize(
      ctx,
      profile.name,
      contentW - 40,
      (s) => `800 ${s}px "Bricolage Grotesque", sans-serif`,
      44,
      28
    );
    ctx.font = nameFit.font;
    ctx.fillStyle = palette.text;
    ctx.fillText(nameFit.text, CARD_WIDTH / 2, 965);

    ctx.font = '700 22px "Silkscreen", monospace';
    ctx.fillStyle = character.color;
    ctx.fillText(`${character.name} · ${levelState.rank.name.toUpperCase()}`, CARD_WIDTH / 2, 1020);
  } else {
    // 4. Hero Showcase Zone (y = 204..574)
    const portraitSize = 348;
    const portraitX = contentX;
    const portraitY = 206;

    // Portrait frame with archetype accent rim
    drawBoxWithShadow(
      ctx,
      portraitX,
      portraitY,
      portraitSize,
      portraitSize,
      palette.panelInner,
      character.color,
      palette.ink,
      5,
      8
    );

    if (portraitImg) {
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(
        portraitImg,
        portraitX + 7,
        portraitY + 7,
        portraitSize - 14,
        portraitSize - 14
      );
      ctx.restore();
    } else {
      ctx.font = '800 92px "Bricolage Grotesque", sans-serif';
      ctx.fillStyle = character.color;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(
        profile.name.slice(0, 2).toUpperCase() || 'LV',
        portraitX + portraitSize / 2,
        portraitY + portraitSize / 2
      );
    }

    // Crisp inner gold hairline inside portrait frame
    ctx.strokeStyle = palette.gold;
    ctx.lineWidth = 2;
    ctx.strokeRect(portraitX + 7, portraitY + 7, portraitSize - 14, portraitSize - 14);

    // Hero Identity Info Column (Right of Portrait)
    const infoX = portraitX + portraitSize + 34; // 468
    const infoW = contentX + contentW - infoX; // 526

    // Active Title Ribbon
    drawBoxWithShadow(
      ctx,
      infoX,
      portraitY,
      infoW,
      40,
      palette.panelInner,
      palette.gold,
      palette.ink,
      2,
      3
    );
    ctx.font = '700 16px "Silkscreen", monospace';
    ctx.fillStyle = palette.goldHi;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    const titleRibbonText = truncateToWidth(
      ctx,
      `« ${profile.activeTitle.toUpperCase()} »`,
      infoW - 28
    );
    ctx.fillText(titleRibbonText, infoX + 14, portraitY + 21);

    // Character Name
    const nameFit = fitFontSize(
      ctx,
      profile.name,
      infoW,
      (s) => `800 ${s}px "Bricolage Grotesque", sans-serif`,
      52,
      30
    );
    ctx.font = nameFit.font;
    ctx.fillStyle = palette.text;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(nameFit.text, infoX, portraitY + 86);

    // Archetype Name
    ctx.font = '700 24px "Silkscreen", monospace';
    ctx.fillStyle = character.color;
    ctx.fillText(truncateToWidth(ctx, character.name, infoW), infoX, portraitY + 136);

    // Gender + Attribute Affinity
    const genderLabel = profile.gender === 'female' ? 'Female' : 'Male';
    ctx.font = '600 20px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = palette.muted;
    const affinityText = `${genderLabel} · Affinity: `;
    ctx.fillText(affinityText, infoX, portraitY + 174);
    const affW = ctx.measureText(affinityText).width;
    ctx.fillStyle = charAttr.color;
    ctx.fillText(
      truncateToWidth(ctx, charAttr.label, Math.max(60, infoW - affW)),
      infoX + affW,
      portraitY + 174
    );

    // Rank Badge + Total XP Plate
    const rankText = `${levelState.rank.badgeText} · ${levelState.rank.name.toUpperCase()}`;
    ctx.font = '700 17px "Silkscreen", monospace';
    const rankW = Math.min(infoW - 190, ctx.measureText(rankText).width + 32);
    drawBoxWithShadow(
      ctx,
      infoX,
      portraitY + 206,
      rankW,
      44,
      palette.surface,
      levelState.rank.color,
      palette.ink,
      2,
      3
    );
    ctx.font = '700 17px "Silkscreen", monospace';
    ctx.fillStyle = levelState.rank.color;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(truncateToWidth(ctx, rankText, rankW - 16), infoX + rankW / 2, portraitY + 229);

    ctx.font = '700 22px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = palette.goldHi;
    ctx.textAlign = 'right';
    ctx.fillText(
      `${profile.totalXp.toLocaleString()} XP`,
      infoX + infoW,
      portraitY + 229
    );

    // Level EXP Progress Bar
    const expY = portraitY + 278;
    ctx.textAlign = 'left';
    ctx.font = '700 15px "Silkscreen", monospace';
    ctx.fillStyle = palette.accentHi;
    ctx.fillText('LEVEL EXP', infoX, expY);

    ctx.textAlign = 'right';
    ctx.font = '600 17px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = palette.muted;
    const expReadout = levelState.isMaxLevel
      ? 'MAX LEVEL (100)'
      : `${levelState.currentLevelXp} / ${levelState.nextLevelRequiredXp} (${levelState.progressPercent}%)`;
    ctx.fillText(truncateToWidth(ctx, expReadout, infoW - 135), infoX + infoW, expY);

    drawSegmentedBar(
      ctx,
      infoX,
      expY + 20,
      infoW,
      30,
      levelState.progressPercent,
      palette.accent,
      palette.panelInner,
      palette.ink,
      14
    );

    // 5. Core Six Attributes Matrix OR Compact Journey Totals
    if (showAttributes) {
      drawSectionHeader(ctx, 'CORE ATTRIBUTES', contentX, 616, contentW, palette);

      const cols = 2;
      const colGap = 24;
      const rowGap = 18;
      const tileW = (contentW - colGap) / cols; // 442
      const tileH = 98;
      const gridStartY = 648;

      ATTRIBUTE_KEYS.forEach((key, idx) => {
        const col = idx % cols;
        const row = Math.floor(idx / cols);
        const tx = contentX + col * (tileW + colGap);
        const ty = gridStartY + row * (tileH + rowGap);

        const meta = ATTRIBUTE_META[key];
        const pts = profile.attributes[key] || 0;
        const attrState = getAttributeLevelState(pts);

        drawBoxWithShadow(
          ctx,
          tx,
          ty,
          tileW,
          tileH,
          palette.panelInner,
          palette.borderHi,
          palette.ink,
          2,
          4
        );

        // Left attribute color bar
        ctx.fillStyle = meta.color;
        ctx.fillRect(tx + 2, ty + 2, 8, tileH - 4);

        // Attribute Name + Level chip
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.font = '700 22px "Bricolage Grotesque", sans-serif';
        ctx.fillStyle = meta.color;
        ctx.fillText(meta.label.toUpperCase(), tx + 24, ty + 30);

        const labelWidth = ctx.measureText(meta.label.toUpperCase()).width;
        const chipX = tx + 34 + labelWidth;
        ctx.fillStyle = palette.surface;
        ctx.fillRect(chipX, ty + 17, 68, 26);
        ctx.strokeStyle = palette.border;
        ctx.lineWidth = 1.5;
        ctx.strokeRect(chipX, ty + 17, 68, 26);

        ctx.font = '700 13px "Silkscreen", monospace';
        ctx.fillStyle = palette.text;
        ctx.textAlign = 'center';
        ctx.fillText(`LV.${attrState.attrLevel}`, chipX + 34, ty + 31);

        // Points on right
        ctx.textAlign = 'right';
        ctx.font = '700 22px "Plus Jakarta Sans", sans-serif';
        ctx.fillStyle = palette.text;
        ctx.fillText(`${pts} pts`, tx + tileW - 20, ty + 30);

        // Segmented mini attribute bar
        drawSegmentedBar(
          ctx,
          tx + 24,
          ty + 58,
          tileW - 44,
          20,
          attrState.percent,
          meta.color,
          palette.surface,
          palette.ink,
          10
        );
      });
    } else {
      // Compact Adventure Milestones grid when Attributes toggled off
      drawSectionHeader(ctx, 'ADVENTURE RECORD', contentX, 646, contentW, palette);
      const summaryStats = [
        { label: 'QUESTS DONE', value: profile.totalMissionsCompleted.toLocaleString(), color: palette.accentHi },
        { label: 'HABITS LOGGED', value: profile.totalHabitsCompleted.toLocaleString(), color: palette.secondary },
        { label: 'GOALS REACHED', value: profile.totalGoalsCompleted.toLocaleString(), color: palette.goldHi },
      ];
      const cardGap = 24;
      const sW = (contentW - cardGap * 2) / 3;
      summaryStats.forEach((item, i) => {
        const sx = contentX + i * (sW + cardGap);
        const sy = 696;
        drawBoxWithShadow(ctx, sx, sy, sW, 180, palette.panelInner, palette.borderHi, palette.ink, 3, 5);
        ctx.fillStyle = item.color;
        ctx.fillRect(sx + 3, sy + 3, sW - 6, 8);

        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = '700 54px "Bricolage Grotesque", sans-serif';
        ctx.fillStyle = item.color;
        ctx.fillText(item.value, sx + sW / 2, sy + 78);

        ctx.font = '700 15px "Silkscreen", monospace';
        ctx.fillStyle = palette.muted;
        ctx.fillText(item.label, sx + sW / 2, sy + 136);
      });
    }

    // 6. Featured Achievements / Milestones Zone (y = 1004..1190)
    const unlockedAchievements = ACHIEVEMENTS.filter((a) =>
      Boolean(profile.unlockedAchievements[a.id])
    );
    const chosenBadges =
      featuredBadgeIds.length > 0
        ? unlockedAchievements.filter((a) => featuredBadgeIds.includes(a.id)).slice(0, 2)
        : unlockedAchievements.slice(0, 2);

    const achSectionY = showAttributes ? 1010 : 940;

    if (chosenBadges.length > 0) {
      drawSectionHeader(ctx, 'FEATURED HONORS', contentX, achSectionY, contentW, palette);

      const badgeCount = chosenBadges.length;
      const bGap = 24;
      const bW = badgeCount === 1 ? contentW : (contentW - bGap) / 2;
      const bH = 110;
      const bY = achSectionY + 34;

      chosenBadges.forEach((badge, i) => {
        const bx = contentX + i * (bW + bGap);
        drawBoxWithShadow(
          ctx,
          bx,
          bY,
          bW,
          bH,
          palette.surface,
          palette.gold,
          palette.ink,
          2.5,
          4
        );

        // Badge Icon Box
        drawBoxWithShadow(
          ctx,
          bx + 18,
          bY + 21,
          68,
          68,
          palette.panelInner,
          badge.accent,
          palette.ink,
          2,
          2
        );
        drawBadgeGlyph(ctx, badge.icon, bx + 52, bY + 55, badge.accent);

        const textX = bx + 104;
        const textMaxW = bW - 122;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';

        ctx.font = '700 24px "Bricolage Grotesque", sans-serif';
        ctx.fillStyle = palette.text;
        ctx.fillText(truncateToWidth(ctx, badge.title, textMaxW), textX, bY + 38);

        ctx.font = '600 17px "Plus Jakarta Sans", sans-serif';
        ctx.fillStyle = badge.rewardTitle ? palette.goldHi : palette.muted;
        const subText = badge.rewardTitle
          ? `Title unlocked: ${badge.rewardTitle}`
          : badge.description;
        ctx.fillText(truncateToWidth(ctx, subText, textMaxW), textX, bY + 74);
      });
    } else {
      drawSectionHeader(ctx, 'MILESTONE LEDGER', contentX, achSectionY, contentW, palette);
      const bY = achSectionY + 34;
      drawBoxWithShadow(
        ctx,
        contentX,
        bY,
        contentW,
        104,
        palette.panelInner,
        palette.borderHi,
        palette.ink,
        2,
        4
      );
      const ledgerItems = [
        { label: 'QUESTS', val: String(profile.totalMissionsCompleted), color: palette.accentHi },
        { label: 'HABITS', val: String(profile.totalHabitsCompleted), color: palette.secondary },
        { label: 'GOALS', val: String(profile.totalGoalsCompleted), color: palette.goldHi },
      ];
      const cellW = contentW / 3;
      ledgerItems.forEach((item, idx) => {
        const cx = contentX + cellW * idx + cellW / 2;
        if (idx > 0) {
          ctx.fillStyle = palette.border;
          ctx.fillRect(contentX + cellW * idx, bY + 18, 2, 68);
        }
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = '700 32px "Bricolage Grotesque", sans-serif';
        ctx.fillStyle = item.color;
        ctx.fillText(item.val, cx, bY + 38);

        ctx.font = '700 14px "Silkscreen", monospace';
        ctx.fillStyle = palette.muted;
        ctx.fillText(item.label, cx, bY + 74);
      });
    }
  }

  // 7. Collector Footer (y = 1208..1276)
  const footerDividerY = 1208;
  ctx.fillStyle = palette.border;
  ctx.fillRect(contentX, footerDividerY, contentW, 2);

  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.font = '700 15px "Silkscreen", monospace';
  ctx.fillStyle = palette.muted;
  ctx.fillText('YOUR LIFE IS YOUR GREATEST GAME', contentX, 1244);

  ctx.textAlign = 'right';
  ctx.font = '700 16px "Silkscreen", monospace';
  ctx.fillStyle = palette.accentHi;
  ctx.fillText(
    `RANK ${levelState.rank.badgeText} · NXT LVL`,
    contentX + contentW,
    1244
  );

  return canvas;
}
