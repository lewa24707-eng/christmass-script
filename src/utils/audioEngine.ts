/**
 * Original Web Audio API holiday soundscape:
 * - Synthesized celesta & warm pad nocturne (D major, zero copyrighted material)
 * - Soft winter wind ambience
 * - Christmas bells, snow-globe glass chime, gift-opening glissando, and firework crackle
 * Starts strictly after user gesture; safe on iOS Safari & Android Chrome.
 */

type NoteStep = {
  freq: number;
  beat: number;
  dur: number;
  vel: number;
};

const MELODY_BPM = 64;
const BEAT_SEC = 60 / MELODY_BPM;
const LOOP_BEATS = 32;

const BELL_NOTES: NoteStep[] = [
  // Section A — Warm wonder
  { freq: 587.33, beat: 0.0, dur: 1.9, vel: 0.2 },
  { freq: 739.99, beat: 0.5, dur: 1.6, vel: 0.15 },
  { freq: 880.0, beat: 1.0, dur: 2.1, vel: 0.2 },
  { freq: 1108.73, beat: 1.5, dur: 2.2, vel: 0.16 },
  { freq: 987.77, beat: 2.5, dur: 1.6, vel: 0.17 },
  { freq: 880.0, beat: 3.0, dur: 2.0, vel: 0.16 },

  { freq: 783.99, beat: 4.0, dur: 1.9, vel: 0.19 },
  { freq: 987.77, beat: 4.5, dur: 1.5, vel: 0.15 },
  { freq: 1174.66, beat: 5.0, dur: 2.3, vel: 0.2 },
  { freq: 1108.73, beat: 6.0, dur: 1.4, vel: 0.15 },
  { freq: 987.77, beat: 6.5, dur: 1.6, vel: 0.16 },
  { freq: 739.99, beat: 7.0, dur: 2.2, vel: 0.16 },

  { freq: 587.33, beat: 8.0, dur: 1.8, vel: 0.18 },
  { freq: 739.99, beat: 8.5, dur: 1.6, vel: 0.15 },
  { freq: 987.77, beat: 9.0, dur: 2.1, vel: 0.19 },
  { freq: 880.0, beat: 10.0, dur: 1.8, vel: 0.17 },
  { freq: 739.99, beat: 11.0, dur: 2.0, vel: 0.16 },
  { freq: 659.25, beat: 11.5, dur: 1.5, vel: 0.14 },

  { freq: 783.99, beat: 12.0, dur: 1.8, vel: 0.19 },
  { freq: 987.77, beat: 12.5, dur: 1.5, vel: 0.14 },
  { freq: 880.0, beat: 13.0, dur: 1.9, vel: 0.17 },
  { freq: 659.25, beat: 13.5, dur: 1.6, vel: 0.14 },
  { freq: 739.99, beat: 14.0, dur: 2.2, vel: 0.18 },
  { freq: 587.33, beat: 15.0, dur: 2.7, vel: 0.2 },

  // Section B — Festive sparkle rise
  { freq: 1174.66, beat: 16.0, dur: 1.6, vel: 0.2 },
  { freq: 1318.51, beat: 16.5, dur: 1.5, vel: 0.15 },
  { freq: 1479.98, beat: 17.0, dur: 2.2, vel: 0.2 },
  { freq: 1318.51, beat: 18.0, dur: 1.5, vel: 0.16 },
  { freq: 1174.66, beat: 18.5, dur: 1.6, vel: 0.17 },
  { freq: 987.77, beat: 19.0, dur: 2.0, vel: 0.18 },

  { freq: 880.0, beat: 20.0, dur: 1.8, vel: 0.19 },
  { freq: 1108.73, beat: 20.5, dur: 1.6, vel: 0.15 },
  { freq: 1174.66, beat: 21.0, dur: 2.2, vel: 0.2 },
  { freq: 1479.98, beat: 22.0, dur: 1.9, vel: 0.18 },
  { freq: 1318.51, beat: 23.0, dur: 2.0, vel: 0.16 },

  { freq: 987.77, beat: 24.0, dur: 1.8, vel: 0.19 },
  { freq: 1174.66, beat: 24.5, dur: 1.5, vel: 0.16 },
  { freq: 1318.51, beat: 25.0, dur: 1.9, vel: 0.18 },
  { freq: 1108.73, beat: 26.0, dur: 1.8, vel: 0.17 },
  { freq: 880.0, beat: 27.0, dur: 1.9, vel: 0.16 },

  { freq: 783.99, beat: 28.0, dur: 1.8, vel: 0.18 },
  { freq: 880.0, beat: 28.5, dur: 1.5, vel: 0.15 },
  { freq: 739.99, beat: 29.0, dur: 2.0, vel: 0.18 },
  { freq: 659.25, beat: 30.0, dur: 1.8, vel: 0.15 },
  { freq: 587.33, beat: 31.0, dur: 2.9, vel: 0.21 },
];

const PAD_CHORDS: { freqs: number[]; beat: number; dur: number }[] = [
  { freqs: [146.83, 220.0, 293.66, 369.99], beat: 0, dur: 4.15 },
  { freqs: [196.0, 246.94, 293.66, 369.99], beat: 4, dur: 4.15 },
  { freqs: [123.47, 185.0, 293.66, 369.99], beat: 8, dur: 4.15 },
  { freqs: [164.81, 220.0, 277.18, 329.63], beat: 12, dur: 4.25 },
  { freqs: [146.83, 220.0, 293.66, 369.99], beat: 16, dur: 4.15 },
  { freqs: [185.0, 220.0, 293.66, 369.99], beat: 20, dur: 4.15 },
  { freqs: [196.0, 246.94, 293.66, 369.99], beat: 24, dur: 4.15 },
  { freqs: [164.81, 220.0, 277.18, 329.63], beat: 28, dur: 4.25 },
];

class HolidayAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private windGain: GainNode | null = null;
  private windSource: AudioBufferSourceNode | null = null;
  private reverbNode: ConvolverNode | null = null;
  private schedulerTimer: number | null = null;
  private loopStart = 0;
  private loopIndex = 0;
  private musicActive = false;
  private sfxEnabled = true;

  public isSupported(): boolean {
    if (typeof window === 'undefined') return false;
    return Boolean(
      window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext
    );
  }

  private ensureContext(): AudioContext | null {
    if (!this.isSupported()) return null;
    if (!this.ctx) {
      try {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext })
            .webkitAudioContext;
        this.ctx = new AudioCtx();

        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = 0.85;
        this.masterGain.connect(this.ctx.destination);

        this.reverbNode = this.createSoftReverb(this.ctx, 2.5, 2.6);
        const reverbSend = this.ctx.createGain();
        reverbSend.gain.value = 0.36;
        this.reverbNode.connect(reverbSend);
        reverbSend.connect(this.masterGain);

        this.musicGain = this.ctx.createGain();
        this.musicGain.gain.value = 0.0001;
        this.musicGain.connect(this.masterGain);
        this.musicGain.connect(this.reverbNode);

        this.sfxGain = this.ctx.createGain();
        this.sfxGain.gain.value = this.sfxEnabled ? 0.55 : 0.0001;
        this.sfxGain.connect(this.masterGain);
        this.sfxGain.connect(this.reverbNode);

        this.windGain = this.ctx.createGain();
        this.windGain.gain.value = 0.0001;
        this.windGain.connect(this.masterGain);
      } catch {
        return null;
      }
    }

    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }

    return this.ctx;
  }

  private createSoftReverb(
    ctx: AudioContext,
    duration: number,
    decay: number
  ): ConvolverNode {
    const rate = ctx.sampleRate;
    const length = Math.floor(rate * duration);
    const impulse = ctx.createBuffer(2, length, rate);

    for (let ch = 0; ch < 2; ch += 1) {
      const data = impulse.getChannelData(ch);
      for (let i = 0; i < length; i += 1) {
        const envelope = Math.pow(1 - i / length, decay);
        data[i] = (Math.random() * 2 - 1) * envelope * 0.38;
      }
    }

    const convolver = ctx.createConvolver();
    convolver.buffer = impulse;
    return convolver;
  }

  private startWindAmbience(ctx: AudioContext): void {
    if (this.windSource || !this.windGain) return;
    const bufferSize = ctx.sampleRate * 3;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < bufferSize; i += 1) {
      const white = Math.random() * 2 - 1;
      data[i] = (lastOut + 0.02 * white) / 1.02;
      lastOut = data[i];
      data[i] *= 2.8;
    }

    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 420;
    filter.Q.value = 1.4;

    // Gentle LFO breathing on the winter wind cutoff
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.frequency.value = 0.09;
    lfoGain.gain.value = 150;
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);
    lfo.start();

    src.connect(filter);
    filter.connect(this.windGain);
    src.start();
    this.windSource = src;
  }

  private playBellNote(
    ctx: AudioContext,
    target: AudioNode,
    freq: number,
    startTime: number,
    duration: number,
    velocity: number
  ): void {
    const osc = ctx.createOscillator();
    const overtone = ctx.createOscillator();
    const env = ctx.createGain();
    const overGain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, startTime);

    overtone.type = 'triangle';
    overtone.frequency.setValueAtTime(freq * 2, startTime);
    overGain.gain.setValueAtTime(0.14, startTime);

    env.gain.setValueAtTime(0.0001, startTime);
    env.gain.linearRampToValueAtTime(velocity, startTime + 0.022);
    env.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(env);
    overtone.connect(overGain);
    overGain.connect(env);
    env.connect(target);

    osc.start(startTime);
    overtone.start(startTime);
    osc.stop(startTime + duration + 0.05);
    overtone.stop(startTime + duration + 0.05);
  }

  private playPadChord(
    ctx: AudioContext,
    target: AudioNode,
    freqs: number[],
    startTime: number,
    duration: number
  ): void {
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(680, startTime);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, startTime);
    env.gain.linearRampToValueAtTime(0.044, startTime + 0.85);
    env.gain.setValueAtTime(0.038, startTime + duration - 1.15);
    env.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    filter.connect(env);
    env.connect(target);

    for (const freq of freqs) {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, startTime);
      osc.connect(filter);
      osc.start(startTime);
      osc.stop(startTime + duration + 0.1);
    }
  }

  private scheduleLoop(startAt: number): void {
    if (!this.ctx || !this.musicGain || !this.musicActive) return;

    for (const chord of PAD_CHORDS) {
      this.playPadChord(
        this.ctx,
        this.musicGain,
        chord.freqs,
        startAt + chord.beat * BEAT_SEC,
        chord.dur * BEAT_SEC
      );
    }

    for (const note of BELL_NOTES) {
      this.playBellNote(
        this.ctx,
        this.musicGain,
        note.freq,
        startAt + note.beat * BEAT_SEC,
        note.dur * BEAT_SEC,
        note.vel
      );
    }
  }

  public startMusic(): boolean {
    const ctx = this.ensureContext();
    if (!ctx || !this.musicGain) return false;

    this.musicActive = true;
    const now = ctx.currentTime;
    this.musicGain.gain.cancelScheduledValues(now);
    this.musicGain.gain.setValueAtTime(
      Math.max(0.0001, this.musicGain.gain.value),
      now
    );
    this.musicGain.gain.exponentialRampToValueAtTime(0.65, now + 0.7);

    this.startWindAmbience(ctx);
    if (this.windGain) {
      this.windGain.gain.cancelScheduledValues(now);
      this.windGain.gain.setValueAtTime(
        Math.max(0.0001, this.windGain.gain.value),
        now
      );
      this.windGain.gain.exponentialRampToValueAtTime(0.075, now + 1.1);
    }

    if (this.schedulerTimer === null) {
      this.loopStart = now + 0.08;
      this.loopIndex = 0;
      const loopDuration = LOOP_BEATS * BEAT_SEC;
      this.scheduleLoop(this.loopStart);
      this.loopIndex = 1;

      this.schedulerTimer = window.setInterval(() => {
        if (!this.ctx || !this.musicActive) return;
        const nextStart = this.loopStart + this.loopIndex * loopDuration;
        if (this.ctx.currentTime >= nextStart - 1.5) {
          this.scheduleLoop(nextStart);
          this.loopIndex += 1;
        }
      }, 500);
    }

    return true;
  }

  public stopMusic(): void {
    this.musicActive = false;
    if (this.schedulerTimer !== null) {
      window.clearInterval(this.schedulerTimer);
      this.schedulerTimer = null;
    }
    if (this.ctx && this.musicGain) {
      const now = this.ctx.currentTime;
      this.musicGain.gain.cancelScheduledValues(now);
      this.musicGain.gain.setValueAtTime(
        Math.max(0.0001, this.musicGain.gain.value),
        now
      );
      this.musicGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.45);
    }
    if (this.ctx && this.windGain) {
      const now = this.ctx.currentTime;
      this.windGain.gain.cancelScheduledValues(now);
      this.windGain.gain.setValueAtTime(
        Math.max(0.0001, this.windGain.gain.value),
        now
      );
      this.windGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.55);
    }
  }

  public setSfxEnabled(enabled: boolean): void {
    this.sfxEnabled = enabled;
    if (this.ctx && this.sfxGain) {
      const now = this.ctx.currentTime;
      this.sfxGain.gain.cancelScheduledValues(now);
      this.sfxGain.gain.setValueAtTime(enabled ? 0.55 : 0.0001, now);
    }
  }

  public playOrnamentBell(): void {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;

    const notes = [1174.66, 1479.98, 1760.0];
    const now = ctx.currentTime;
    const pick = notes[Math.floor(Math.random() * notes.length)];
    this.playBellNote(ctx, this.sfxGain, pick, now, 1.5, 0.16);
    this.playBellNote(ctx, this.sfxGain, pick * 1.25, now + 0.08, 1.3, 0.1);
  }

  public playGlobeShake(): void {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;

    const now = ctx.currentTime;
    const shimmer = [1046.5, 1318.51, 1567.98, 1975.53, 2093.0];
    shimmer.forEach((f, idx) => {
      this.playBellNote(
        ctx,
        this.sfxGain!,
        f,
        now + idx * 0.055,
        1.1,
        0.095 - idx * 0.01
      );
    });
  }

  public playGiftOpen(): void {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;

    const now = ctx.currentTime + 0.04;
    const sparkle = [587.33, 739.99, 880, 1108.73, 1174.66, 1479.98, 1760];
    sparkle.forEach((freq, idx) => {
      this.playBellNote(
        ctx,
        this.sfxGain!,
        freq,
        now + idx * 0.075,
        1.6 + idx * 0.08,
        0.18 - idx * 0.012
      );
    });
  }

  public playGreetingReveal(): void {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;

    const now = ctx.currentTime + 0.05;
    const chord = [587.33, 880.0, 1108.73, 1479.98];
    chord.forEach((freq, idx) => {
      this.playBellNote(ctx, this.sfxGain!, freq, now + idx * 0.11, 2.2, 0.13);
    });
  }

  public playFireworkBloom(): void {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;

    const now = ctx.currentTime;
    // Soft muffled distant boom
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(118, now);
    osc.frequency.exponentialRampToValueAtTime(34, now + 0.42);
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.46);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.5);

    // Delicate golden sparkle chime
    const pitches = [1174.66, 1479.98, 1760.0, 2093.0];
    const base = pitches[Math.floor(Math.random() * pitches.length)];
    this.playBellNote(ctx, this.sfxGain, base, now + 0.04, 0.85, 0.055);
    this.playBellNote(ctx, this.sfxGain, base * 1.5, now + 0.1, 0.65, 0.032);
  }

  public playSoftTap(): void {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    this.playBellNote(ctx, this.sfxGain, 880, ctx.currentTime, 0.4, 0.08);
  }
}

export const audioEngine = new HolidayAudioEngine();
