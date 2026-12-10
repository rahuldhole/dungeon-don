export class RetroAudio {
  private ctx: AudioContext | null = null;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private playTone(
    freq: number,
    endFreq: number,
    duration: number,
    type: OscillatorType = 'square',
    volume = 0.12
  ): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);

    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration);
  }

  playSword(): void {
    this.playTone(520, 180, 0.09, 'triangle', 0.14);
  }

  playBow(): void {
    this.playTone(720, 260, 0.11, 'sine', 0.12);
  }

  playExplosion(): void {
    this.playTone(140, 32, 0.35, 'sawtooth', 0.22);
  }

  playHit(): void {
    this.playTone(220, 75, 0.12, 'square', 0.16);
  }

  playPickup(): void {
    this.playTone(520, 880, 0.12, 'square', 0.1);
  }

  playUnlock(): void {
    this.playTone(440, 660, 0.18, 'triangle', 0.14);
  }

  playVictory(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, i) => {
      setTimeout(() => this.playTone(n, n * 1.02, 0.18, 'square', 0.12), i * 120);
    });
  }

  playGameOver(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const notes = [392, 349.23, 311.13, 261.63];
    notes.forEach((n, i) => {
      setTimeout(() => this.playTone(n, n * 0.95, 0.22, 'sawtooth', 0.12), i * 150);
    });
  }
}
