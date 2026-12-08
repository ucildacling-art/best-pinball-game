// Procedural WebAudio synthesizer for LUMEN REEF (zero external audio files).

export function createAudioEngine() {
  let ctx = null;
  let muted = false;

  function ensureContext() {
    if (muted || typeof window === 'undefined') return null;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!ctx) {
      try {
        ctx = new AudioCtx();
      } catch {
        return null;
      }
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function playTone(freqStart, freqEnd, duration, type = 'triangle', gainPeak = 0.14, delay = 0) {
    const ac = ensureContext();
    if (!ac) return;
    const now = ac.currentTime + delay;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + duration);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  function playFlipper() {
    playTone(210, 95, 0.06, 'square', 0.09);
  }

  function playBumper() {
    playTone(540, 260, 0.11, 'sine', 0.16);
    playTone(880, 440, 0.08, 'triangle', 0.08);
  }

  function playSlingshot() {
    playTone(390, 620, 0.08, 'sawtooth', 0.09);
  }

  function playTarget() {
    playTone(720, 1080, 0.09, 'triangle', 0.12);
  }

  function playRamp() {
    playTone(440, 880, 0.14, 'sine', 0.12, 0);
    playTone(660, 1320, 0.16, 'triangle', 0.10, 0.06);
  }

  function playLaunch() {
    playTone(160, 520, 0.18, 'sawtooth', 0.12);
  }

  function playMission() {
    playTone(523.25, 523.25, 0.1, 'triangle', 0.13, 0);
    playTone(659.25, 659.25, 0.1, 'triangle', 0.13, 0.08);
    playTone(783.99, 1046.5, 0.22, 'sine', 0.15, 0.16);
  }

  function playMultiball() {
    const notes = [440, 554.37, 659.25, 880, 1108.73];
    notes.forEach((n, idx) => {
      playTone(n, n * 1.03, 0.16, 'sawtooth', 0.11, idx * 0.07);
    });
  }

  function playDrain() {
    playTone(280, 75, 0.34, 'sawtooth', 0.13);
  }

  function playNudge() {
    playTone(125, 65, 0.09, 'triangle', 0.11);
  }

  function toggleMute() {
    muted = !muted;
    return muted;
  }

  function isMuted() {
    return muted;
  }

  return {
    unlock: ensureContext,
    playFlipper,
    playBumper,
    playSlingshot,
    playTarget,
    playRamp,
    playLaunch,
    playMission,
    playMultiball,
    playDrain,
    playNudge,
    toggleMute,
    isMuted,
  };
}
