let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) audioCtx = new Ctx();
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function vibrate(pattern: number | number[]) {
  if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
    try {
      navigator.vibrate(pattern);
    } catch {
      // Ignora em browsers sem suporte
    }
  }
}

export function playTone(freq: number, startOffset: number, duration: number, type: OscillatorType = 'triangle', gainVal = 0.14) {
  const ctx = getAudioContext();
  if (!ctx) return;

  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, ctx.currentTime + startOffset);

  gain.gain.setValueAtTime(0.001, ctx.currentTime + startOffset);
  gain.gain.exponentialRampToValueAtTime(gainVal, ctx.currentTime + startOffset + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + startOffset + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(ctx.currentTime + startOffset);
  osc.stop(ctx.currentTime + startOffset + duration);
}

export function playVictorySound() {
  playTone(523.25, 0, 0.14, 'triangle', 0.15); // C5
  playTone(659.25, 0.1, 0.14, 'triangle', 0.15); // E5
  playTone(783.99, 0.2, 0.16, 'triangle', 0.16); // G5
  playTone(1046.5, 0.32, 0.35, 'triangle', 0.18); // C6
}

export function playTimerDoneSound() {
  playTone(880, 0, 0.16, 'sine', 0.18);
  playTone(880, 0.22, 0.16, 'sine', 0.18);
  playTone(1174.66, 0.44, 0.32, 'sine', 0.2);
}

export function playLikeSound() {
  playTone(640, 0, 0.08, 'sine', 0.08);
  playTone(860, 0.06, 0.1, 'sine', 0.08);
}
