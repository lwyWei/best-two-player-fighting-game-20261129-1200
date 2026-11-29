// Ember Clash — fighting sound: every sound is synthesised with WebAudio.
// No audio files are loaded; the context is created on the first key press
// or click, so the game stays silent (and error-free) until the player acts.
export class FightingSound {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  /** Create the AudioContext after a user gesture. Safe to call repeatedly. */
  ensure() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      return;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
    } catch {
      this.ctx = null;
    }
  }

  tone(freq, dur, type, gain, slideTo) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const amp = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    amp.gain.setValueAtTime(gain, t0);
    amp.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(amp).connect(this.ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  noise(dur, gain, lowpass) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass;
    const amp = this.ctx.createGain();
    amp.gain.setValueAtTime(gain, t0);
    amp.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    src.connect(filter).connect(amp).connect(this.ctx.destination);
    src.start(t0);
  }

  /** A punch: a low thud plus a short noise burst. */
  punch() { this.tone(140, 0.12, 'sine', 0.5, 55); this.noise(0.07, 0.35, 900); }

  /** A kick: deeper and longer than a punch. */
  kick() { this.tone(100, 0.18, 'sine', 0.6, 40); this.noise(0.1, 0.4, 700); }

  /** A blocked hit: a metallic clink. */
  block() { this.tone(620, 0.08, 'square', 0.16, 480); this.tone(930, 0.06, 'triangle', 0.12); }

  /** The KO boom: a big low swell with noise. */
  knockout() { this.tone(70, 0.7, 'sine', 0.8, 28); this.noise(0.5, 0.5, 500); }

  /** The round bell: two bright strikes. */
  bell() {
    this.tone(880, 0.5, 'sine', 0.35);
    this.tone(1320, 0.4, 'sine', 0.18);
    setTimeout(() => this.tone(880, 0.5, 'sine', 0.3), 220);
  }

  /** Menu / select blip. */
  select() { this.tone(520, 0.07, 'triangle', 0.25, 780); }

  /** Special projectile whoosh. */
  special() { this.noise(0.3, 0.35, 2400); this.tone(300, 0.25, 'sawtooth', 0.12, 900); }

  /** Round-win jingle. */
  roundWin() {
    this.tone(523, 0.14, 'triangle', 0.3);
    setTimeout(() => this.tone(659, 0.14, 'triangle', 0.3), 140);
    setTimeout(() => this.tone(784, 0.3, 'triangle', 0.3), 280);
  }
}
