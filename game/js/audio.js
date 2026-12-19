// Procedural WebAudio stealth synthesizer: adaptive tension pulse + layered museum Foley SFX.

class AudioEngine {
  constructor() {
    this.ac = null;
    this.muted = false;
    this.noiseBuf = null;
    this.beatTimer = 0;
    this.beatStep = 0;
  }

  ensure() {
    if (this.muted) return null;
    try {
      if (!this.ac) {
        const Ctx = window.AudioContext || window.webkitAudioContext;
        if (!Ctx) return null;
        this.ac = new Ctx();
      }
      if (this.ac.state === 'suspended') this.ac.resume().catch(() => {});
      if (!this.noiseBuf && this.ac) {
        const len = this.ac.sampleRate * 0.6;
        const buf = this.ac.createBuffer(1, len, this.ac.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
        this.noiseBuf = buf;
      }
      return this.ac;
    } catch {
      return null;
    }
  }

  tone(freq, dur, type = 'sine', vol = 0.06, slide = null, delay = 0) {
    const ac = this.ensure();
    if (!ac) return;
    const t0 = ac.currentTime + delay;
    const o = ac.createOscillator();
    const g = ac.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t0);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, slide), t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(vol, t0 + Math.min(0.015, dur * 0.25));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g);
    g.connect(ac.destination);
    o.start(t0);
    o.stop(t0 + dur + 0.02);
  }

  noise(dur, filterFreq, vol = 0.05, q = 1.4, delay = 0) {
    const ac = this.ensure();
    if (!ac || !this.noiseBuf) return;
    const t0 = ac.currentTime + delay;
    const src = ac.createBufferSource();
    src.buffer = this.noiseBuf;
    const flt = ac.createBiquadFilter();
    flt.type = 'bandpass';
    flt.frequency.setValueAtTime(filterFreq, t0);
    flt.Q.value = q;
    const g = ac.createGain();
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(flt);
    flt.connect(g);
    g.connect(ac.destination);
    src.start(t0);
    src.stop(t0 + dur + 0.02);
  }

  // Adaptive low-volume noir bass/pulse driven by stealth tension (0 = calm, 1 = chase)
  updateAmbient(dt, tension, chasing) {
    if (this.muted || !this.ac || this.ac.state !== 'running') return;
    const tempo = chasing ? 0.24 : tension > 0.35 ? 0.36 : 0.56;
    this.beatTimer -= dt;
    if (this.beatTimer > 0) return;
    this.beatTimer = tempo;
    const bassNotes = chasing
      ? [73.4, 73.4, 87.3, 82.4, 73.4, 98.0, 87.3, 65.4]
      : [65.4, 0, 77.8, 0, 73.4, 0, 58.3, 65.4];
    const note = bassNotes[this.beatStep % bassNotes.length];
    if (note > 0) {
      this.tone(note, chasing ? 0.16 : 0.32, chasing ? 'sawtooth' : 'triangle', chasing ? 0.032 : 0.02, note * 0.96);
    }
    if (chasing && this.beatStep % 2 === 1) {
      this.noise(0.05, 4200, 0.018, 2.5);
    } else if (tension > 0.35 && this.beatStep % 2 === 0) {
      this.tone(220 + tension * 80, 0.18, 'sine', 0.012);
    }
    this.beatStep++;
  }

  step(onCarpet) {
    if (onCarpet) {
      this.noise(0.045, 380, 0.012, 0.9);
    } else {
      this.tone(165, 0.04, 'triangle', 0.022, 90);
      this.noise(0.03, 1800, 0.014, 2.0);
    }
  }

  coin(isDecoy = false) {
    this.tone(1860, 0.14, 'sine', 0.05, 2420);
    this.tone(2480, 0.16, 'sine', 0.035, 1980, 0.07);
    if (isDecoy) {
      this.tone(3120, 0.2, 'triangle', 0.04, 2600, 0.13);
      this.tone(3520, 0.18, 'sine', 0.03, 3960, 0.19);
    }
  }

  smoke() {
    this.noise(0.45, 620, 0.09, 0.7);
    this.tone(210, 0.24, 'sine', 0.05, 70);
  }

  roll() {
    this.noise(0.22, 920, 0.055, 1.1);
    this.tone(420, 0.16, 'sine', 0.035, 160);
  }

  grapple() {
    this.tone(680, 0.18, 'square', 0.028, 1950);
    this.tone(1480, 0.12, 'triangle', 0.045, 2240, 0.08);
    this.noise(0.16, 2600, 0.035, 1.8);
  }

  slash() {
    this.noise(0.14, 2400, 0.08, 1.6);
    this.tone(1600, 0.14, 'sawtooth', 0.035, 260);
    this.tone(190, 0.2, 'triangle', 0.07, 68);
  }

  combo(n) {
    const notes = [880, 1174, 1568, 2093];
    notes.slice(0, Math.min(4, n + 1)).forEach((f, i) => {
      this.tone(f, 0.16, 'triangle', 0.055, null, i * 0.055);
    });
  }

  hack() {
    [520, 780, 1040, 1320].forEach((f, i) => {
      this.tone(f, 0.09, 'square', 0.026, f * 1.06, i * 0.055);
    });
  }

  hideBody() {
    this.noise(0.22, 480, 0.045, 0.8);
    this.tone(330, 0.16, 'sine', 0.04, 440, 0.08);
  }

  vision() {
    this.tone(320, 0.42, 'sine', 0.045, 640);
    this.tone(640, 0.36, 'triangle', 0.025, 960, 0.06);
  }

  gem() {
    this.tone(988, 0.12, 'triangle', 0.06);
    this.tone(1480, 0.18, 'triangle', 0.06, null, 0.065);
  }

  relic() {
    [523, 659, 784, 1046, 1318].forEach((f, i) => {
      this.tone(f, 0.24, 'triangle', 0.07, null, i * 0.08);
    });
  }

  alarm() {
    this.tone(440, 0.26, 'sawtooth', 0.05, 330);
    this.tone(440, 0.26, 'sawtooth', 0.045, 330, 0.28);
  }

  radio() {
    this.noise(0.09, 3200, 0.04, 3.0);
    this.tone(1120, 0.08, 'square', 0.025, 980, 0.04);
  }

  caught() {
    this.tone(240, 0.55, 'sawtooth', 0.08, 82);
    this.tone(180, 0.6, 'triangle', 0.07, 65, 0.08);
  }

  win() {
    [523, 659, 784, 1046, 1318, 1568].forEach((f, i) => {
      this.tone(f, 0.34, 'triangle', 0.07, null, i * 0.1);
    });
  }
}

export const SFX = new AudioEngine();
