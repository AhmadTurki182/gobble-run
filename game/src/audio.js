// Synthesised sound effects, made with the Web Audio API only — no audio files,
// no network. Created lazily on the first user gesture, so browsers allow it.

export function createAudio() {
  let context = null;
  let muted = false;

  function ensure() {
    if (context === null) {
      const AudioContext = window.AudioContext ?? window.webkitAudioContext;
      if (!AudioContext) return null;
      context = new AudioContext();
    }
    if (context.state === 'suspended') void context.resume();
    return context;
  }

  /** A short oscillator blip from `from` Hz to `to` Hz over `seconds`. */
  function blip(from, to, seconds, type, volume, when = 0) {
    const ctx = ensure();
    if (ctx === null || muted) return;
    const start = ctx.currentTime + when;
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(from, start);
    oscillator.frequency.exponentialRampToValueAtTime(Math.max(1, to), start + seconds);
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + seconds);
    oscillator.connect(gain);
    gain.connect(ctx.destination);
    oscillator.start(start);
    oscillator.stop(start + seconds + 0.02);
  }

  /** A burst of filtered noise, for thuds and crashes. */
  function noise(seconds, volume, frequency) {
    const ctx = ensure();
    if (ctx === null || muted) return;
    const start = ctx.currentTime;
    const length = Math.max(1, Math.floor(ctx.sampleRate * seconds));
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = frequency;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + seconds);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    source.start(start);
  }

  return {
    unlock() {
      ensure();
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    get muted() {
      return muted;
    },
    jump() {
      blip(280, 620, 0.16, 'sine', 0.16);
    },
    pickup(combo) {
      const base = 660 + Math.min(combo, 8) * 60;
      blip(base, base * 1.5, 0.12, 'triangle', 0.18);
    },
    golden() {
      blip(880, 1320, 0.12, 'triangle', 0.2);
      blip(1320, 1760, 0.16, 'triangle', 0.18, 0.1);
    },
    hit() {
      noise(0.22, 0.3, 500);
      blip(160, 60, 0.25, 'sawtooth', 0.2);
    },
    gobble() {
      blip(420, 300, 0.09, 'square', 0.1);
      blip(380, 260, 0.09, 'square', 0.1, 0.11);
      blip(460, 320, 0.12, 'square', 0.1, 0.22);
    },
    warned() {
      blip(520, 520, 0.09, 'square', 0.12);
      blip(520, 520, 0.09, 'square', 0.12, 0.13);
    },
    escaped() {
      [523, 659, 784, 1047].forEach((note, i) => blip(note, note, 0.22, 'triangle', 0.2, i * 0.14));
    },
    caught() {
      [392, 330, 262, 196].forEach((note, i) => blip(note, note * 0.9, 0.25, 'sawtooth', 0.16, i * 0.16));
    },
  };
}
