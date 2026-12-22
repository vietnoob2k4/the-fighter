/**
 * Procedural Web Audio API sound effects (zero external dependencies).
 */
class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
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
    return this.muted;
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

  roundStart() {
    this.playTone({ freq: 440, endFreq: 660, duration: 0.16, type: "triangle", gain: 0.16 });
    setTimeout(() => this.playTone({ freq: 660, endFreq: 880, duration: 0.22, type: "triangle", gain: 0.18 }), 130);
  }
}

export const audio = new SoundEngine();
