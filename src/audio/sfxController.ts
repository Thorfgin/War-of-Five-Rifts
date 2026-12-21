export type SfxCue = 'hit' | 'kill' | 'playerHit';

export class SfxController {
  private muted = false;

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(muted: boolean): void {
    this.muted = Boolean(muted);
  }

  public play(cue: SfxCue): void {
    if (this.muted) return;
    const g = globalThis as unknown as {
      AudioContext?: new () => {
        createOscillator(): {
          type: string;
          frequency: { setValueAtTime(v: number, t: number): void };
          connect(dst: unknown): void;
          start(t: number): void;
          stop(t: number): void;
        };
        createGain(): {
          gain: { setValueAtTime(v: number, t: number): void; exponentialRampToValueAtTime(v: number, t: number): void };
          connect(dst: unknown): void;
        };
        destination: unknown;
        currentTime: number;
      };
    };
    if (typeof g.AudioContext !== 'function') return;
    try {
      const ctx = new g.AudioContext();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const now = ctx.currentTime;
      const freq = cue === 'kill' ? 520 : cue === 'playerHit' ? 140 : 320;
      osc.type = cue === 'playerHit' ? 'sawtooth' : 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.04, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.08);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.09);
    } catch {
      // Ignore autoplay / headless AudioContext restrictions
    }
  }
}
