class SoundEngine {
  private ctx: AudioContext | null = null;
  private mute = false;
  private beat = 0;
  private musicTimer: number | null = null;
  private active = false;
  private mapGetter: () => number = () => 0;

  constructor() {
    try {
      this.mute = localStorage.getItem('mudo') === '1';
    } catch {
      this.mute = false;
    }
  }

  public isMuted(): boolean {
    return this.mute;
  }

  public toggleMute(): boolean {
    this.mute = !this.mute;
    try {
      localStorage.setItem('mudo', this.mute ? '1' : '0');
    } catch {
      // ignore storage errors
    }
    return this.mute;
  }

  public unlock() {
    try {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (AudioCtx) this.ctx = new AudioCtx();
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
    } catch {
      // ignore audio errors
    }
  }

  public tone(
    f: number,
    d: number,
    type: OscillatorType = 'square',
    v = 0.06,
    to = f,
    at = 0
  ) {
    if (!this.ctx || this.mute) return;
    try {
      const t = this.ctx.currentTime + at;
      const o = this.ctx.createOscillator();
      const a = this.ctx.createGain();
      o.type = type;
      o.frequency.setValueAtTime(f, t);
      o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + d);
      a.gain.setValueAtTime(v, t);
      a.gain.exponentialRampToValueAtTime(0.001, t + d);
      o.connect(a);
      a.connect(this.ctx.destination);
      o.start(t);
      o.stop(t + d);
    } catch {
      // ignore audio glitches
    }
  }

  public sfx(key: string) {
    switch (key) {
      case 'm':
        this.tone(220, 0.09, 'sawtooth', 0.07, 60);
        break;
      case 'p':
        this.tone(700, 0.15, 'triangle', 0.08, 250);
        break;
      case 'h':
        this.tone(400, 0.18, 'sawtooth', 0.09, 80);
        this.tone(900, 0.08, 'square', 0.04, 300);
        break;
      case 'x':
        this.tone(160, 0.3, 'sawtooth', 0.12, 40);
        this.tone(1200, 0.12, 'square', 0.04, 200, 0.05);
        break;
      case 't':
        this.tone(900, 0.3, 'sawtooth', 0.05, 90);
        this.tone(90, 0.5, 'square', 0.12, 30, 0.28);
        break;
      case 'a':
        for (let q = 0; q < 4; q++) this.tone(300 + q * 90, 0.14, 'sawtooth', 0.06, 100, q * 0.05);
        break;
      case 's':
        for (let q = 0; q < 6; q++) this.tone(1500 - q * 180, 0.06, 'square', 0.05, 200, q * 0.04);
        break;
      case 'd':
        this.tone(150, 0.25, 'triangle', 0.14, 900);
        break;
      case 'b':
        [330, 440, 550].forEach((f, q) => this.tone(f, 0.25, 'triangle', 0.08, f * 1.5, q * 0.07));
        break;
      case 'c':
        [523, 659, 784, 1046].forEach((f, q) => this.tone(f, 0.3, 'sine', 0.09, f, q * 0.08));
        break;
      case 'up':
        [523, 659, 784, 1046, 784, 1046, 1318].forEach((f, q) =>
          this.tone(f, 0.22, 'square', 0.07, f, q * 0.1)
        );
        break;
      case 'hit':
        this.tone(180, 0.08, 'sawtooth', 0.05, 70);
        break;
      case 'crit':
        this.tone(520, 0.12, 'sawtooth', 0.08, 120);
        this.tone(1040, 0.09, 'triangle', 0.05, 420, 0.02);
        break;
      case 'kill':
        this.tone(360, 0.14, 'triangle', 0.06, 120);
        this.tone(540, 0.18, 'sine', 0.04, 720, 0.06);
        break;
      case 'coin':
        this.tone(987, 0.08, 'sine', 0.05, 987);
        this.tone(1318, 0.14, 'sine', 0.05, 1318, 0.06);
        break;
      case 'anvil_ok':
        this.tone(620, 0.08, 'triangle', 0.09, 280);
        [523, 659, 784, 1046].forEach((f, q) => this.tone(f, 0.2, 'square', 0.06, f, 0.09 + q * 0.07));
        break;
      case 'anvil_fail':
        this.tone(320, 0.12, 'sawtooth', 0.08, 110);
        this.tone(180, 0.28, 'sawtooth', 0.07, 80, 0.1);
        break;
      case 'pot':
        this.tone(440, 0.12, 'sine', 0.06, 780);
        this.tone(660, 0.16, 'sine', 0.04, 990, 0.07);
        break;
      case 'portal':
        this.tone(240, 0.35, 'sine', 0.07, 680);
        this.tone(360, 0.35, 'triangle', 0.05, 960, 0.06);
        break;
      case 'ui':
        this.tone(620, 0.04, 'triangle', 0.03, 760);
        break;
    }
  }

  public startMusic(mapGetter: () => number) {
    this.mapGetter = mapGetter;
    this.active = true;
    if (this.musicTimer !== null) return;
    this.musicTimer = window.setInterval(() => {
      if (!this.active || document.hidden) return;
      const map = this.mapGetter();
      const root = [196, 174.6, 146.8, 130.8][map] || 196;
      const sc = [1, 1.189, 1.335, 1.498, 1.782, 2];
      const i = this.beat++;
      if (i % 8 === 0) {
        this.tone(root / 2, 2.8, 'triangle', 0.055);
        this.tone(root * 0.749, 2.8, 'sine', 0.03);
      }
      if ([0, 2, 3, 5, 6].includes(i % 8)) {
        const idx = (i * 5 + (i >> 3)) % 12;
        this.tone(root * 2 * sc[idx % sc.length], 0.5, 'sine', 0.025);
      }
    }, 360);
  }

  public stopMusic() {
    this.active = false;
  }

  public dispose() {
    this.active = false;
    if (this.musicTimer !== null) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }
}

export const sound = new SoundEngine();
