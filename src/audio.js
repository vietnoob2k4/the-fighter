/**
 * Procedural Web Audio API sound effects & per-arena background music (zero external dependencies).
 */
const BGM_THEMES = {
  colosseum: { tempo: 145, notes: [220, 261.6, 293.7, 329.6, 293.7, 261.6, 246.9, 196], wave: "triangle" },
  jungle: { tempo: 132, notes: [261.6, 293.7, 329.6, 392, 440, 392, 329.6, 293.7], wave: "sine" },
  multiverse: { tempo: 152, notes: [196, 246.9, 293.7, 370, 329.6, 293.7, 246.9, 220], wave: "sawtooth" },
  volcano: { tempo: 160, notes: [146.8, 174.6, 207.7, 196, 164.8, 146.8, 130.8, 164.8], wave: "sawtooth" },
  moonlight: { tempo: 118, notes: [293.7, 349.2, 440, 523.3, 440, 392, 349.2, 329.6], wave: "sine" },
  beach: { tempo: 136, notes: [261.6, 329.6, 392, 523.3, 440, 392, 329.6, 293.7], wave: "triangle" },
  prison: { tempo: 150, notes: [130.8, 155.6, 174.6, 185, 174.6, 155.6, 146.8, 130.8], wave: "square" },
  cave: { tempo: 124, notes: [196, 233.1, 261.6, 311.1, 293.7, 233.1, 196, 174.6], wave: "sine" },
  boss: { tempo: 172, notes: [146.8, 146.8, 220, 207.7, 174.6, 164.8, 146.8, 261.6], wave: "sawtooth" },
};

class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.bgmTimer = null;
    this.bgmTheme = null;
    this.bgmStep = 0;
  }

  ensure() {
    if (this.muted) return null;
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx && this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.muted) {
      clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    } else if (this.bgmTheme) {
      this.startBGM(this.bgmTheme);
    }
    return this.muted;
  }

  startBGM(themeId = "colosseum") {
    this.bgmTheme = themeId;
    clearInterval(this.bgmTimer);
    this.bgmTimer = null;
    if (this.muted) return;

    const theme = BGM_THEMES[themeId] || BGM_THEMES.colosseum;
    const stepMs = Math.round((60 / theme.tempo / 2) * 1000);
    this.bgmStep = 0;

    this.bgmTimer = setInterval(() => {
      if (this.muted || !this.ctx || this.ctx.state !== "running") return;
      const note = theme.notes[this.bgmStep % theme.notes.length];
      this.playTone({
        freq: note,
        endFreq: note * 0.99,
        duration: stepMs / 1000 * 0.85,
        type: theme.wave,
        gain: theme.wave === "sawtooth" || theme.wave === "square" ? 0.025 : 0.04,
      });
      if (this.bgmStep % 2 === 0) {
        this.playTone({
          freq: note * 0.5,
          endFreq: note * 0.48,
          duration: 0.14,
          type: "triangle",
          gain: 0.045,
        });
      }
      this.bgmStep += 1;
    }, stepMs);
  }

  stopBGM() {
    this.bgmTheme = null;
    clearInterval(this.bgmTimer);
    this.bgmTimer = null;
  }

  playTone({ freq = 220, endFreq = 80, duration = 0.12, type = "sine", gain = 0.2 }) {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    g.gain.setValueAtTime(gain, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration);
  }

  playNoise({ duration = 0.12, filterFreq = 1200, gain = 0.22 }) {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    const bufSize = Math.floor(ctx.sampleRate * duration);
    const buf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < bufSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(filterFreq, now);
    const g = ctx.createGain();
    g.gain.setValueAtTime(gain, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + duration);
    src.connect(filter);
    filter.connect(g);
    g.connect(ctx.destination);
    src.start(now);
  }

  click() {
    this.playTone({ freq: 520, endFreq: 760, duration: 0.06, type: "triangle", gain: 0.1 });
  }

  whoosh() {
    this.playNoise({ duration: 0.11, filterFreq: 1600, gain: 0.14 });
  }

  dash() {
    this.playTone({ freq: 380, endFreq: 140, duration: 0.12, type: "sawtooth", gain: 0.08 });
    this.playNoise({ duration: 0.08, filterFreq: 2400, gain: 0.1 });
  }

  jump() {
    this.playTone({ freq: 180, endFreq: 420, duration: 0.1, type: "sine", gain: 0.1 });
  }

  hit(heavy = false) {
    if (heavy) {
      this.playTone({ freq: 150, endFreq: 38, duration: 0.22, type: "sawtooth", gain: 0.28 });
      this.playNoise({ duration: 0.18, filterFreq: 950, gain: 0.28 });
    } else {
      this.playTone({ freq: 210, endFreq: 65, duration: 0.11, type: "triangle", gain: 0.2 });
      this.playNoise({ duration: 0.09, filterFreq: 1800, gain: 0.16 });
    }
  }

  block() {
    this.playTone({ freq: 880, endFreq: 440, duration: 0.09, type: "square", gain: 0.12 });
  }

  skill() {
    this.playTone({ freq: 300, endFreq: 640, duration: 0.18, type: "sawtooth", gain: 0.14 });
    this.playNoise({ duration: 0.16, filterFreq: 2200, gain: 0.15 });
  }

  slam() {
    this.playTone({ freq: 110, endFreq: 28, duration: 0.35, type: "sawtooth", gain: 0.32 });
    this.playNoise({ duration: 0.3, filterFreq: 600, gain: 0.32 });
  }

  ko() {
    this.playTone({ freq: 140, endFreq: 26, duration: 0.55, type: "sawtooth", gain: 0.35 });
    this.playNoise({ duration: 0.45, filterFreq: 800, gain: 0.35 });
  }

  powerup() {
    this.playTone({ freq: 523, endFreq: 1046, duration: 0.2, type: "triangle", gain: 0.16 });
  }

  trap() {
    this.playTone({ freq: 260, endFreq: 75, duration: 0.2, type: "sawtooth", gain: 0.22 });
  }

  roundStart() {
    this.playTone({ freq: 440, endFreq: 660, duration: 0.16, type: "triangle", gain: 0.16 });
    setTimeout(() => this.playTone({ freq: 660, endFreq: 880, duration: 0.22, type: "triangle", gain: 0.18 }), 130);
  }
}

export const audio = new SoundEngine();
