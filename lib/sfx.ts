// ============================================================
// SciVerse audio engine — fully synthesized via the WebAudio API.
// No asset files: every sound is generated in code, so it ships
// with the bundle and needs no network fetch or licensing.
// Import the `sfx` singleton from client components / Phaser scenes.
// ============================================================

export type SfxName =
  | "click"
  | "place"
  | "shoot"
  | "kill"
  | "collect"
  | "error"
  | "wire"
  | "fire"
  | "win"
  | "lose"
  | "breed"
  | "wave";

export type Theme = "bio" | "neuro" | "evo" | "atom";

// Pentatonic-ish note sets that give each game its own mood.
const THEME_NOTES: Record<Theme, number[]> = {
  bio: [220, 262, 294, 330, 392], // A minor-ish, organic
  neuro: [164, 196, 220, 262, 294], // lower, electronic
  evo: [196, 220, 247, 294, 330], // warm G
  atom: [262, 330, 392, 440, 523], // bright C major
};

class Sfx {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private muted = false;
  private unlocked = false;
  private ambientTimer: ReturnType<typeof setInterval> | null = null;
  private ambientTheme: Theme | null = null;
  private noiseBuf: AudioBuffer | null = null;

  private ensure(): boolean {
    if (typeof window === "undefined") return false;
    if (!this.ctx) {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AC) return false;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.5;
      this.master.connect(this.ctx.destination);
      try {
        this.muted = localStorage.getItem("sciverse-muted") === "1";
      } catch {
        /* ignore */
      }
      this.applyMute();
      // Resume the context on the first user gesture (autoplay policy).
      const unlock = () => {
        this.unlocked = true;
        this.ctx?.resume();
        if (this.ambientTheme) this.startAmbient(this.ambientTheme);
      };
      window.addEventListener("pointerdown", unlock, { once: true });
      window.addEventListener("keydown", unlock, { once: true });
    }
    return !!this.ctx;
  }

  private applyMute() {
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.5;
  }

  get isMuted() {
    return this.muted;
  }

  toggleMute(): boolean {
    this.ensure();
    this.muted = !this.muted;
    this.applyMute();
    try {
      localStorage.setItem("sciverse-muted", this.muted ? "1" : "0");
    } catch {
      /* ignore */
    }
    return this.muted;
  }

  // ── One-shot tone with an envelope, optional pitch slide ──
  private tone(
    freq: number,
    dur: number,
    o: { type?: OscillatorType; vol?: number; slideTo?: number; delay?: number } = {}
  ) {
    if (!this.ctx || !this.master) return;
    const t0 = this.ctx.currentTime + (o.delay ?? 0);
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = o.type ?? "sine";
    osc.frequency.setValueAtTime(freq, t0);
    if (o.slideTo) osc.frequency.exponentialRampToValueAtTime(o.slideTo, t0 + dur);
    const vol = o.vol ?? 0.2;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g).connect(this.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  private noise(dur: number, vol: number, cutoff: number) {
    if (!this.ctx || !this.master) return;
    if (!this.noiseBuf) {
      const len = this.ctx.sampleRate * 0.4;
      this.noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const d = this.noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    }
    const t0 = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const filt = this.ctx.createBiquadFilter();
    filt.type = "lowpass";
    filt.frequency.value = cutoff;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filt).connect(g).connect(this.master);
    src.start(t0);
    src.stop(t0 + dur + 0.02);
  }

  play(name: SfxName) {
    if (!this.ensure() || this.muted) return;
    switch (name) {
      case "click":
        this.tone(660, 0.05, { vol: 0.12 });
        break;
      case "place":
        this.tone(440, 0.08, { type: "square", vol: 0.12 });
        this.tone(660, 0.1, { type: "square", vol: 0.1, delay: 0.06 });
        break;
      case "shoot":
        this.tone(900, 0.04, { vol: 0.05, slideTo: 500 });
        break;
      case "kill":
        this.noise(0.18, 0.18, 1400);
        this.tone(300, 0.14, { type: "triangle", vol: 0.1, slideTo: 90 });
        break;
      case "collect":
        this.tone(520, 0.12, { vol: 0.16, slideTo: 800 });
        break;
      case "error":
        this.tone(130, 0.18, { type: "sawtooth", vol: 0.16, slideTo: 90 });
        break;
      case "wire":
        this.tone(500, 0.07, { vol: 0.1, slideTo: 640 });
        break;
      case "fire":
        this.tone(200, 0.25, { type: "sawtooth", vol: 0.14, slideTo: 820 });
        break;
      case "win":
        [523, 659, 784, 1047].forEach((f, i) => this.tone(f, 0.16, { type: "triangle", vol: 0.16, delay: i * 0.11 }));
        break;
      case "lose":
        [440, 349, 262].forEach((f, i) => this.tone(f, 0.22, { type: "sawtooth", vol: 0.14, delay: i * 0.12 }));
        break;
      case "breed":
        this.tone(392, 0.16, { vol: 0.14 });
        this.tone(588, 0.18, { vol: 0.12, delay: 0.08 });
        break;
      case "wave":
        this.tone(110, 0.16, { type: "sine", vol: 0.18, slideTo: 70 });
        break;
    }
  }

  // ── Ambient background bed (sparse, evolving, low volume) ──
  startAmbient(theme: Theme) {
    this.ambientTheme = theme;
    if (!this.ensure()) return;
    this.stopAmbientTimer();
    let step = 0;
    const notes = THEME_NOTES[theme];
    this.ambientTimer = setInterval(() => {
      if (this.muted || !this.ctx) return;
      // soft melodic note
      const f = notes[Math.floor(Math.random() * notes.length)];
      this.tone(f, 1.6, { type: "sine", vol: 0.05 });
      // gentle pad chord every few steps (root + fifth)
      if (step % 4 === 0) {
        this.tone(notes[0], 2.6, { type: "triangle", vol: 0.035 });
        this.tone(notes[0] * 1.5, 2.6, { type: "triangle", vol: 0.028 });
      }
      step++;
    }, 1500);
  }

  private stopAmbientTimer() {
    if (this.ambientTimer) {
      clearInterval(this.ambientTimer);
      this.ambientTimer = null;
    }
  }

  stopAmbient() {
    this.ambientTheme = null;
    this.stopAmbientTimer();
  }
}

export const sfx = new Sfx();
