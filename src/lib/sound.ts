"use client";

/**
 * FORGER — Zero-Dependency 16-Bit Web Audio API Chiptune Engine
 * Features Kahoot-style accelerating heist music (115 -> 138 -> 168 BPM),
 * tactile pixel SFX, detective motif, sad trombone, and arcade fanfare.
 */

class ForgerSoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;

  private drawTimer: number | null = null;
  private drawStep = 0;
  private drawBpm = 115;
  private drawUrgent = false;

  private curatorTimer: number | null = null;
  private curatorStep = 0;

  private lastPopAt = 0;

  private ensureContext(): AudioContext | null {
    if (typeof window === "undefined") return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === "suspended") {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  /**
   * Call inside a direct user click/tap handler (e.g. START TODAY'S HEIST)
   * so iOS Safari and Android Chrome unlock Web Audio cleanly.
   */
  public unlock(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      gain.gain.value = 0.0001;
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.01);
    } catch {
      // ignore unlock errors
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(next: boolean): void {
    this.muted = next;
    if (next) {
      this.stopDrawLoop();
      this.stopCuratorMotif();
    }
  }

  public toggleMute(): boolean {
    this.setMuted(!this.muted);
    return this.muted;
  }

  private playTone({
    freq,
    endFreq,
    duration = 0.1,
    type = "square",
    volume = 0.08,
    delay = 0,
  }: {
    freq: number;
    endFreq?: number;
    duration?: number;
    type?: OscillatorType;
    volume?: number;
    delay?: number;
  }): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(
        Math.max(20, endFreq),
        now + duration
      );
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  private playTick(volume = 0.05): void {
    this.playTone({
      freq: 1850,
      endFreq: 900,
      duration: 0.028,
      type: "triangle",
      volume,
    });
  }

  // ==========================================
  // MEMORIZE PEEK SFX
  // ==========================================
  public playPeekPip(secondsLeft: number): void {
    const freq = secondsLeft <= 1 ? 880 : secondsLeft <= 2 ? 660 : 523.25;
    this.playTone({
      freq,
      duration: 0.08,
      type: "square",
      volume: 0.065,
    });
  }

  public playCurtainSnap(): void {
    this.playTone({
      freq: 420,
      endFreq: 110,
      duration: 0.16,
      type: "sawtooth",
      volume: 0.08,
    });
    this.playTone({
      freq: 180,
      endFreq: 65,
      duration: 0.12,
      type: "triangle",
      volume: 0.09,
      delay: 0.06,
    });
  }

  // ==========================================
  // INTERACTION SFX
  // ==========================================
  public playStrokePop(): void {
    const now = performance.now();
    if (now - this.lastPopAt < 75) return;
    this.lastPopAt = now;
    const pitch = 440 + Math.floor(Math.random() * 140);
    this.playTone({
      freq: pitch,
      endFreq: pitch * 1.22,
      duration: 0.045,
      type: "triangle",
      volume: 0.055,
    });
  }

  public playFillSplash(): void {
    [330, 440, 587.33, 783.99].forEach((freq, i) => {
      this.playTone({
        freq,
        duration: 0.06,
        type: "triangle",
        volume: 0.065,
        delay: i * 0.028,
      });
    });
  }

  public playUndoZip(): void {
    this.playTone({
      freq: 620,
      endFreq: 240,
      duration: 0.09,
      type: "square",
      volume: 0.055,
    });
  }

  public playGavelSlam(): void {
    this.playTone({
      freq: 165,
      endFreq: 48,
      duration: 0.18,
      type: "triangle",
      volume: 0.14,
    });
    this.playTone({
      freq: 920,
      endFreq: 320,
      duration: 0.05,
      type: "square",
      volume: 0.07,
      delay: 0.01,
    });
  }

  // ==========================================
  // 30s KAHOOT-STYLE ESCALATING HEIST LOOP
  // ==========================================
  public startDrawLoop(): void {
    this.stopDrawLoop();
    this.drawStep = 0;
    this.drawBpm = 115;
    this.drawUrgent = false;
    this.scheduleDrawStep();
  }

  public updateDrawTempo(secondsLeft: number): void {
    if (secondsLeft <= 7) {
      this.drawBpm = 168;
      this.drawUrgent = true;
    } else if (secondsLeft <= 15) {
      this.drawBpm = 138;
      this.drawUrgent = false;
    } else {
      this.drawBpm = 115;
      this.drawUrgent = false;
    }
  }

  private scheduleDrawStep(): void {
    // Eighth-note step interval
    const stepMs = Math.round((60_000 / this.drawBpm) / 2);

    // Sneaky museum heist bassline (D minor) + playful arpeggio
    const bassPattern = [
      146.83, 0, 146.83, 174.61, 164.81, 0, 130.81, 138.59,
      146.83, 0, 220.0, 207.65, 196.0, 0, 174.61, 164.81,
    ];
    const arpPattern = [
      587.33, 0, 698.46, 0, 659.25, 0, 523.25, 0,
      587.33, 698.46, 880.0, 0, 783.99, 0, 659.25, 0,
    ];

    const idx = this.drawStep % bassPattern.length;
    const bass = bassPattern[idx];
    const arp = arpPattern[idx];

    if (!this.muted) {
      if (bass > 0) {
        this.playTone({
          freq: bass,
          duration: Math.min(0.14, stepMs / 1000 * 0.85),
          type: "triangle",
          volume: 0.085,
        });
      }
      if (arp > 0) {
        this.playTone({
          freq: this.drawUrgent ? arp * 1.122 : arp, // transpose up a whole step in frantic mode
          duration: 0.06,
          type: "square",
          volume: this.drawUrgent ? 0.045 : 0.032,
        });
      }
      if (this.drawUrgent && idx % 2 === 0) {
        this.playTick(0.065);
      }
    }

    this.drawStep += 1;
    this.drawTimer = window.setTimeout(() => this.scheduleDrawStep(), stepMs);
  }

  public stopDrawLoop(): void {
    if (this.drawTimer !== null) {
      window.clearTimeout(this.drawTimer);
      this.drawTimer = null;
    }
  }

  // ==========================================
  // CURATOR DETECTIVE SUSPENSE MOTIF
  // ==========================================
  public startCuratorMotif(): void {
    this.stopCuratorMotif();
    this.curatorStep = 0;

    // Playful chromatic detective pizzicato
    const motif = [293.66, 311.13, 329.63, 349.23, 0, 440.0, 415.3, 0];

    const tick = () => {
      const freq = motif[this.curatorStep % motif.length];
      if (!this.muted && freq > 0) {
        this.playTone({
          freq,
          duration: 0.11,
          type: "triangle",
          volume: 0.075,
        });
      }
      this.curatorStep += 1;
      this.curatorTimer = window.setTimeout(tick, 220);
    };

    tick();
  }

  public stopCuratorMotif(): void {
    if (this.curatorTimer !== null) {
      window.clearTimeout(this.curatorTimer);
      this.curatorTimer = null;
    }
  }

  // ==========================================
  // VERDICT REVEAL FANFARE / SAD TROMBONE
  // ==========================================
  public playVerdictFanfare(valuationUsd: number): void {
    if (this.muted) return;

    if (valuationUsd < 500) {
      // Comedic 8-bit sad trombone (Bb3 -> A3 -> Ab3 -> G3 slide)
      this.playTone({ freq: 233.08, duration: 0.24, type: "sawtooth", volume: 0.075, delay: 0.0 });
      this.playTone({ freq: 220.0, duration: 0.24, type: "sawtooth", volume: 0.075, delay: 0.26 });
      this.playTone({ freq: 207.65, duration: 0.24, type: "sawtooth", volume: 0.075, delay: 0.52 });
      this.playTone({
        freq: 196.0,
        endFreq: 174.61,
        duration: 0.58,
        type: "sawtooth",
        volume: 0.08,
        delay: 0.78,
      });
      return;
    }

    if (valuationUsd >= 10_000) {
      // Triumphant 8-bit arcade fanfare + cha-ching
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((f, i) => {
        this.playTone({
          freq: f,
          duration: i === 3 ? 0.34 : 0.11,
          type: "square",
          volume: 0.075,
          delay: i * 0.1,
        });
      });
      // Cha-ching metallic bell shimmer
      this.playTone({ freq: 2093, duration: 0.18, type: "triangle", volume: 0.07, delay: 0.44 });
      this.playTone({ freq: 2637, duration: 0.28, type: "triangle", volume: 0.07, delay: 0.52 });
      return;
    }

    // Mid-tier pleasant gallery chime
    this.playTone({ freq: 440, duration: 0.12, type: "triangle", volume: 0.07, delay: 0 });
    this.playTone({ freq: 554.37, duration: 0.12, type: "triangle", volume: 0.07, delay: 0.11 });
    this.playTone({ freq: 659.25, duration: 0.24, type: "triangle", volume: 0.075, delay: 0.22 });
  }
}

export const soundEngine = new ForgerSoundEngine();
