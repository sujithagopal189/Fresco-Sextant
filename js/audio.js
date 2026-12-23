(() => {
  "use strict";
  const NS = (window.FrescoSextant = window.FrescoSextant || {});

  /**
   * Procedural Web Audio synthesizer for G1075: Fresco Sextant.
   * Produces tactile Renaissance instrument & plaster/tile audio feedback without external assets.
   */
  class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.lastClickTime = 0;
  }

  ensureContext() {
    if (this.muted) return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  playTone(freq, duration, type = "sine", volume = 0.08, slideTo = null) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + duration);
    }
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration);
  }

  playSextantTick() {
    const now = performance.now();
    if (now - this.lastClickTime < 55) return;
    this.lastClickTime = now;
    this.playTone(920, 0.03, "triangle", 0.035, 640);
  }

  playLaneLock() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      setTimeout(() => this.playTone(n, 0.24, "triangle", 0.08), idx * 55);
    });
  }

  playShoalBlock() {
    this.playTone(190, 0.12, "sawtooth", 0.04, 130);
  }

  playTileCrack() {
    this.playTone(340, 0.08, "square", 0.045, 220);
  }

  playTileCrumble() {
    this.playTone(145, 0.3, "sawtooth", 0.09, 48);
    setTimeout(() => this.playTone(95, 0.25, "triangle", 0.07, 42), 60);
  }

  playPlasterWarning() {
    this.playTone(440, 0.1, "sine", 0.035, 490);
  }

  playPlasterHit() {
    this.playTone(170, 0.24, "sawtooth", 0.09, 85);
  }

  playVictory() {
    const chord = [392.0, 493.88, 587.33, 783.99, 987.77];
    chord.forEach((n, idx) => {
      setTimeout(() => this.playTone(n, 0.42, "triangle", 0.085), idx * 75);
    });
  }

  playDefeat() {
    const notes = [293.66, 261.63, 220.0, 164.81];
    notes.forEach((n, idx) => {
      setTimeout(() => this.playTone(n, 0.3, "sawtooth", 0.065, n * 0.9), idx * 95);
    });
  }
}

  NS.SoundEngine = SoundEngine;
})();
