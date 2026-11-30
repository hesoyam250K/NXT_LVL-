export type SoundEffect =
  | 'click'
  | 'complete'
  | 'habit'
  | 'levelUp'
  | 'achievement'
  | 'delete'
  | 'defeat'
  | 'discovery';

let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const AudioContextClass =
      window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioContextClass) return null;
    audioCtx = new AudioContextClass();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(
  ctx: AudioContext,
  freq: number,
  startOffset: number,
  duration: number,
  type: OscillatorType,
  gainPeak: number
) {
  const now = ctx.currentTime + startOffset;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);

  gain.gain.setValueAtTime(0.0005, now);
  gain.gain.linearRampToValueAtTime(Math.max(0.001, gainPeak), now + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0005, now + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.02);
}

export function playSound(effect: SoundEffect, enabled: boolean, volumePercent = 70): void {
  if (!enabled || volumePercent <= 0) return;
  const scale = Math.max(0, Math.min(1, volumePercent / 100));

  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    switch (effect) {
      case 'click':
        playTone(ctx, 520, 0, 0.045, 'square', 0.035 * scale);
        break;
      case 'habit':
        playTone(ctx, 587.33, 0, 0.07, 'square', 0.05 * scale);
        playTone(ctx, 880, 0.065, 0.12, 'square', 0.055 * scale);
        break;
      case 'complete':
        playTone(ctx, 523.25, 0, 0.07, 'square', 0.05 * scale);
        playTone(ctx, 659.25, 0.07, 0.07, 'square', 0.05 * scale);
        playTone(ctx, 783.99, 0.14, 0.15, 'square', 0.06 * scale);
        break;
      case 'achievement':
        playTone(ctx, 659.25, 0, 0.08, 'triangle', 0.08 * scale);
        playTone(ctx, 783.99, 0.08, 0.08, 'triangle', 0.08 * scale);
        playTone(ctx, 1046.5, 0.16, 0.22, 'square', 0.06 * scale);
        break;
      case 'levelUp':
        playTone(ctx, 440, 0, 0.09, 'square', 0.06 * scale);
        playTone(ctx, 554.37, 0.09, 0.09, 'square', 0.06 * scale);
        playTone(ctx, 659.25, 0.18, 0.09, 'square', 0.06 * scale);
        playTone(ctx, 880, 0.27, 0.28, 'square', 0.075 * scale);
        break;
      case 'delete':
        playTone(ctx, 240, 0, 0.08, 'sawtooth', 0.04 * scale);
        playTone(ctx, 160, 0.07, 0.1, 'sawtooth', 0.04 * scale);
        break;
      case 'defeat':
        playTone(ctx, 330, 0, 0.05, 'sawtooth', 0.045 * scale);
        playTone(ctx, 494, 0.045, 0.07, 'square', 0.05 * scale);
        playTone(ctx, 740, 0.105, 0.14, 'square', 0.055 * scale);
        break;
      case 'discovery':
        playTone(ctx, 523.25, 0, 0.07, 'triangle', 0.065 * scale);
        playTone(ctx, 659.25, 0.07, 0.07, 'triangle', 0.065 * scale);
        playTone(ctx, 783.99, 0.14, 0.08, 'triangle', 0.07 * scale);
        playTone(ctx, 1046.5, 0.22, 0.22, 'square', 0.06 * scale);
        break;
    }
  } catch {
    // Ignore restricted audio context errors
  }
}
