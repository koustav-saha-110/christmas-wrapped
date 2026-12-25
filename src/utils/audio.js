/**
 * Extract a YouTube video ID from common YouTube link formats.
 */
export function parseYouTubeId(url) {
  if (!url) return null;
  const trimmed = url.trim();
  const patterns = [
    /youtu\.be\/([a-zA-Z0-9_-]{11})/,
    /youtube\.com\/watch\?.*v=([a-zA-Z0-9_-]{11})/,
    /youtube\.com\/embed\/([a-zA-Z0-9_-]{11})/,
    /youtube\.com\/shorts\/([a-zA-Z0-9_-]{11})/,
    /music\.youtube\.com\/watch\?.*v=([a-zA-Z0-9_-]{11})/,
  ];
  for (const re of patterns) {
    const m = trimmed.match(re);
    if (m) return m[1];
  }
  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) return trimmed;
  return null;
}

/**
 * Gentle built-in Web Audio music-box synthesizer playing "Jingle Bells".
 * Zero external MP3 files required — works offline and never breaks!
 */
const NOTES = {
  REST: 0,
  G4: 392.0,
  A4: 440.0,
  B4: 493.88,
  C5: 523.25,
  D5: 587.33,
  E5: 659.25,
  F5: 698.46,
  G5: 783.99,
};

// [note, duration in beats]
const JINGLE_BELLS_MELODY = [
  ['E5', 1], ['E5', 1], ['E5', 2],
  ['E5', 1], ['E5', 1], ['E5', 2],
  ['E5', 1], ['G5', 1], ['C5', 1.5], ['D5', 0.5], ['E5', 4],
  ['F5', 1], ['F5', 1], ['F5', 1.5], ['F5', 0.5],
  ['F5', 1], ['E5', 1], ['E5', 1], ['E5', 0.5], ['E5', 0.5],
  ['E5', 1], ['D5', 1], ['D5', 1], ['E5', 1], ['D5', 2], ['G5', 2],

  ['E5', 1], ['E5', 1], ['E5', 2],
  ['E5', 1], ['E5', 1], ['E5', 2],
  ['E5', 1], ['G5', 1], ['C5', 1.5], ['D5', 0.5], ['E5', 4],
  ['F5', 1], ['F5', 1], ['F5', 1.5], ['F5', 0.5],
  ['F5', 1], ['E5', 1], ['E5', 1], ['E5', 0.5], ['E5', 0.5],
  ['G5', 1], ['G5', 1], ['F5', 1], ['D5', 1], ['C5', 4],
];

const BASS_NOTES = [
  ['C4', 130.81],
  ['F4', 174.61],
  ['G4', 196.0],
];

class MusicBox {
  constructor() {
    this.ctx = null;
    this.isPlaying = false;
    this.timer = null;
    this.step = 0;
  }

  ensureContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  playTone(freq, durationSec, volume = 0.08, type = 'sine') {
    const ctx = this.ctx;
    if (!ctx || !freq) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const oscHarm = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    // Subtle music-box chime overtone
    oscHarm.type = 'triangle';
    oscHarm.frequency.setValueAtTime(freq * 2, now);

    const harmGain = ctx.createGain();
    harmGain.gain.setValueAtTime(0.18, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(volume * 0.45, now + 0.14);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + Math.max(0.22, durationSec * 1.15));

    osc.connect(gain);
    oscHarm.connect(harmGain);
    harmGain.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    oscHarm.start(now);
    osc.stop(now + Math.max(0.25, durationSec * 1.2));
    oscHarm.stop(now + Math.max(0.25, durationSec * 1.2));
  }

  tick() {
    if (!this.isPlaying) return;
    // Wait quietly until the AudioContext is actually running (browser autoplay unlock)
    if (this.ctx && this.ctx.state !== 'running') {
      this.timer = window.setTimeout(() => this.tick(), 180);
      return;
    }
    const [noteName, beats] = JINGLE_BELLS_MELODY[this.step % JINGLE_BELLS_MELODY.length];
    const beatMs = 310;
    const durSec = (beats * beatMs) / 1000;
    const freq = NOTES[noteName] || 0;

    if (freq) {
      this.playTone(freq, durSec, 0.085, 'sine');
      // Soft root warmth every 4 notes
      if (this.step % 4 === 0) {
        const bass = BASS_NOTES[Math.floor(this.step / 8) % BASS_NOTES.length][1];
        this.playTone(bass, durSec * 1.8, 0.028, 'triangle');
      }
    }

    this.step += 1;
    this.timer = window.setTimeout(() => this.tick(), beats * beatMs);
  }

  isRunning() {
    return Boolean(this.isPlaying && this.ctx && this.ctx.state === 'running');
  }

  start() {
    const ctx = this.ensureContext();
    if (!ctx) return false;
    if (!this.isPlaying) {
      this.isPlaying = true;
      this.tick();
    } else if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx.state === 'running';
  }

  stop() {
    this.isPlaying = false;
    if (this.timer) {
      window.clearTimeout(this.timer);
      this.timer = null;
    }
  }
}

export const musicBox = new MusicBox();
