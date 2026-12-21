// Procedural Web Audio API: catchy, varied 4-section TV game-show soundtrack + crisp SFX

const N = {
  C2: 65.41, D2: 73.42, Eb2: 77.78, E2: 82.41, F2: 87.31, G2: 98.0, Ab2: 103.83, A2: 110.0, Bb2: 116.54, B2: 123.47,
  C3: 130.81, D3: 146.83, Eb3: 155.56, E3: 164.81, F3: 174.61, G3: 196.0, Ab3: 207.65, A3: 220.0, Bb3: 233.08, B3: 246.94,
  C4: 261.63, D4: 293.66, Eb4: 311.13, E4: 329.63, F4: 349.23, G4: 392.0, Ab4: 415.3, A4: 440.0, Bb4: 466.16, B4: 493.88,
  C5: 523.25, D5: 587.33, Eb5: 622.25, E5: 659.25, F5: 698.46, G5: 783.99, A5: 880.0
};

// 4 varied 16-step (eighth-note) sections so the music stays catchy and fresh!
const SECTIONS = [
  // Section A: Smooth upbeat quiz groove (Dm - F - C - Gm)
  {
    chords: [
      [N.D3, N.F3, N.A3, N.C4],
      [N.F3, N.A3, N.C4, N.E4],
      [N.C3, N.E3, N.G3, N.B3],
      [N.G3, N.Bb3, N.D4, N.F4]
    ],
    bass: [N.D2, 0, N.A2, 0, N.F2, 0, N.C3, N.A2, N.C2, 0, N.G2, 0, N.G2, 0, N.A2, N.Bb2],
    melody: [N.D5, 0, N.A4, N.C5, N.F5, 0, N.E5, 0, N.E5, 0, N.C5, N.D5, N.D5, N.C5, N.A4, 0],
    intensity: 0.9
  },
  // Section B: Playful bouncy hook (Bb - C - Dm - A7)
  {
    chords: [
      [N.Bb2, N.D3, N.F3, N.A3],
      [N.C3, N.E3, N.G3, N.C4],
      [N.D3, N.F3, N.A3, N.D4],
      [N.A2, N.E3, N.G3, N.C4]
    ],
    bass: [N.Bb2, 0, N.F2, N.Bb2, N.C3, 0, N.G2, N.C3, N.D3, 0, N.A2, N.F2, N.A2, 0, N.E2, N.A2],
    melody: [N.F5, 0, N.D5, N.F5, N.G5, 0, N.E5, 0, N.A5, N.G5, N.F5, N.E5, N.E5, 0, N.C5, 0],
    intensity: 1.0
  },
  // Section C: Mysterious "Milionerzy"-inspired cool pulse (Dm9 - Bbmaj7 - Em7b5 - A)
  {
    chords: [
      [N.D3, N.F3, N.A3, N.E4],
      [N.Bb2, N.D3, N.F3, N.A3],
      [N.E3, N.G3, N.Bb3, N.D4],
      [N.A2, N.E3, N.G3, N.A3]
    ],
    bass: [N.D2, 0, 0, N.D2, N.Bb2, 0, 0, N.Bb2, N.E2, 0, 0, N.E2, N.A2, 0, N.G2, N.E2],
    melody: [N.A4, N.E5, 0, N.D5, 0, N.C5, N.A4, 0, N.Bb4, N.G5, 0, N.F5, N.E5, 0, 0, 0],
    intensity: 0.72
  },
  // Section D: Bright celebratory lift (F - C - Gm - C7)
  {
    chords: [
      [N.F3, N.A3, N.C4, N.F4],
      [N.C3, N.E3, N.G3, N.E4],
      [N.G3, N.Bb3, N.D4, N.G4],
      [N.C3, N.G3, N.Bb3, N.E4]
    ],
    bass: [N.F2, 0, N.C3, 0, N.E2, 0, N.C3, 0, N.G2, 0, N.D3, 0, N.C3, N.Bb2, N.A2, N.G2],
    melody: [N.C5, N.D5, N.F5, 0, N.E5, N.G5, N.C5, 0, N.D5, N.F5, N.G5, N.A5, N.G5, 0, N.E5, N.C5],
    intensity: 1.05
  }
];

class SoundFX {
  constructor() {
    this.ctx = null;
    this.sfxMuted = false;
    this.musicMuted = false;
    this.musicRunning = false;
    this.musicGain = null;
    this.musicFilter = null;
    this.noiseBuffer = null;
    this.stepTimer = null;
    this.step = 0;
  }

  _ensure() {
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

  unlockAndStartMusic() {
    const ctx = this._ensure();
    if (!ctx) return;
    if (!this.musicRunning) this._startSoundtrack();
    this._syncMusicGain();
  }

  _syncMusicGain() {
    if (!this.ctx || !this.musicGain) return;
    const target = this.musicMuted ? 0.0001 : 0.14;
    this.musicGain.gain.cancelScheduledValues(this.ctx.currentTime);
    this.musicGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.28);
  }

  toggleMusic() {
    this.musicMuted = !this.musicMuted;
    if (!this.musicMuted) this.unlockAndStartMusic();
    this._syncMusicGain();
    return !this.musicMuted;
  }

  toggleSfx() {
    this.sfxMuted = !this.sfxMuted;
    return !this.sfxMuted;
  }

  _getNoiseBuffer() {
    if (this.noiseBuffer || !this.ctx) return this.noiseBuffer;
    const len = this.ctx.sampleRate * 0.1;
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    this.noiseBuffer = buf;
    return buf;
  }

  _startSoundtrack() {
    const ctx = this._ensure();
    if (!ctx) return;
    this.musicRunning = true;

    this.musicFilter = ctx.createBiquadFilter();
    this.musicFilter.type = 'lowpass';
    this.musicFilter.frequency.value = 1850;
    this.musicFilter.Q.value = 0.6;

    this.musicGain = ctx.createGain();
    this.musicGain.gain.value = 0.0001;

    this.musicFilter.connect(this.musicGain);
    this.musicGain.connect(ctx.destination);

    // ~108 BPM eighth-note step = ~278ms
    const stepMs = 278;
    const tick = () => {
      if (!this.ctx || !this.musicRunning) return;
      if (this.ctx.state !== 'running' || this.musicMuted) {
        this.step += 1;
        return;
      }

      const now = this.ctx.currentTime;
      // Each section repeats twice (32 steps) before moving to the next
      const sectionIdx = Math.floor(this.step / 32) % SECTIONS.length;
      const s = this.step % 16;
      const isSecondPass = Math.floor(this.step / 16) % 2 === 1;
      const sec = SECTIONS[sectionIdx];
      const inten = sec.intensity;

      // 1. Warm chord stab on every bar (every 4 steps)
      if (s % 4 === 0) {
        const chord = sec.chords[Math.floor(s / 4)];
        this._playPadChord(chord, now, 1.05, 0.048 * inten);
      }

      // 2. Bouncy punchy bass
      const bNote = sec.bass[s];
      if (bNote) {
        this._playBass(bNote, now, 0.24, 0.19 * inten);
      }

      // 3. Catchy plucky marimba / electric-piano melody
      const mNote = sec.melody[s];
      if (mNote) {
        // Subtle octave/velocity variation on second pass
        const freq = isSecondPass && s % 8 === 6 ? mNote * 1.0 : mNote;
        this._playPluck(freq, now, 0.34, (isSecondPass ? 0.095 : 0.08) * inten);
      }

      // 4. Light crisp percussion groove
      if (s % 4 === 0) {
        this._playKick(now, 0.16 * inten);
      }
      if (s % 4 === 2 && sec.intensity >= 0.85) {
        this._playRim(now, 0.055 * inten);
      }
      if (s % 2 === 1) {
        this._playHat(now, (isSecondPass ? 0.032 : 0.022) * inten);
      }

      this.step += 1;
    };

    tick();
    this.stepTimer = setInterval(tick, stepMs);
  }

  _playPadChord(notes, time, dur, vol) {
    notes.forEach((freq, i) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = i % 2 === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, time);
      osc.detune.value = (i - 1.5) * 3;
      g.gain.setValueAtTime(0.0001, time);
      g.gain.linearRampToValueAtTime(vol, time + 0.08);
      g.gain.exponentialRampToValueAtTime(0.0001, time + dur);
      osc.connect(g);
      g.connect(this.musicFilter);
      osc.start(time);
      osc.stop(time + dur + 0.04);
    });
  }

  _playBass(freq, time, dur, vol) {
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, time);
    g.gain.setValueAtTime(0.0001, time);
    g.gain.linearRampToValueAtTime(vol, time + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, time + dur);
    osc.connect(g);
    g.connect(this.musicFilter);
    osc.start(time);
    osc.stop(time + dur + 0.03);
  }

  _playPluck(freq, time, dur, vol) {
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, time);
    g.gain.setValueAtTime(0.0001, time);
    g.gain.linearRampToValueAtTime(vol, time + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, time + dur);
    osc.connect(g);
    g.connect(this.musicFilter);
    osc.start(time);
    osc.stop(time + dur + 0.03);

    // Subtle soft harmonic overtone for catchy marimba sparkle
    const osc2 = this.ctx.createOscillator();
    const g2 = this.ctx.createGain();
    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(freq * 2, time);
    g2.gain.setValueAtTime(0.0001, time);
    g2.gain.linearRampToValueAtTime(vol * 0.22, time + 0.008);
    g2.gain.exponentialRampToValueAtTime(0.0001, time + dur * 0.45);
    osc2.connect(g2);
    g2.connect(this.musicFilter);
    osc2.start(time);
    osc2.stop(time + dur * 0.5);
  }

  _playKick(time, vol) {
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(118, time);
    osc.frequency.exponentialRampToValueAtTime(42, time + 0.14);
    g.gain.setValueAtTime(0.0001, time);
    g.gain.linearRampToValueAtTime(vol, time + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, time + 0.18);
    osc.connect(g);
    g.connect(this.musicFilter);
    osc.start(time);
    osc.stop(time + 0.2);
  }

  _playRim(time, vol) {
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(520, time);
    osc.frequency.exponentialRampToValueAtTime(240, time + 0.04);
    g.gain.setValueAtTime(vol, time);
    g.gain.exponentialRampToValueAtTime(0.0001, time + 0.055);
    osc.connect(g);
    g.connect(this.musicFilter);
    osc.start(time);
    osc.stop(time + 0.065);
  }

  _playHat(time, vol) {
    const buf = this._getNoiseBuffer();
    if (!buf) return;
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const hp = this.ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 6500;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol, time);
    g.gain.exponentialRampToValueAtTime(0.0001, time + 0.045);
    src.connect(hp);
    hp.connect(g);
    g.connect(this.musicGain);
    src.start(time);
    src.stop(time + 0.055);
  }

  _tone(freq, duration, type = 'sine', gainVal = 0.13, delay = 0) {
    if (this.sfxMuted) return;
    const ctx = this._ensure();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(gainVal, now + 0.016);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.03);
  }

  playBuzz() {
    this._tone(440, 0.25, 'sawtooth', 0.09, 0);
    this._tone(659.25, 0.34, 'triangle', 0.13, 0.04);
  }

  playJoin() {
    this._tone(440, 0.12, 'sine', 0.08, 0);
    this._tone(554.37, 0.18, 'sine', 0.08, 0.08);
  }

  playTurn() {
    this._tone(392, 0.1, 'triangle', 0.075, 0);
    this._tone(587.33, 0.15, 'triangle', 0.075, 0.07);
  }

  playIntroChord() {
    const notes = [293.66, 369.99, 440, 587.33];
    notes.forEach((n, i) => this._tone(n, 0.6, 'triangle', 0.095, i * 0.075));
  }

  playRoundStart() {
    const notes = [293.66, 440, 523.25, 587.33];
    notes.forEach((n, i) => this._tone(n, 0.34, 'triangle', 0.11, i * 0.08));
  }

  playGuessed() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, i) => this._tone(n, 0.36, 'sine', 0.14, i * 0.065));
  }

  playWrong() {
    this._tone(220, 0.26, 'triangle', 0.13, 0);
    this._tone(164.81, 0.48, 'triangle', 0.14, 0.16);
  }

  playSkip() {
    this._tone(330, 0.13, 'sine', 0.07, 0);
    this._tone(261.63, 0.17, 'sine', 0.06, 0.08);
  }

  playWin() {
    const notes = [392, 523.25, 659.25, 783.99, 659.25, 1046.5];
    notes.forEach((n, i) => this._tone(n, 0.55, 'triangle', 0.13, i * 0.085));
  }
}

export const sounds = new SoundFX();
