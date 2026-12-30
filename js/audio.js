(() => {
  const RD = (window.RainyDash = window.RainyDash || {});

  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.enabled = false;
      this.masterGain = null;
      this.weatherGain = null;
      this.weatherFilter = null;
      this.vinylGain = null;
      this.keysGain = null;
      this.worldGain = null;
      this.delayNode = null;
      this.musicTimer = null;
      this.chordStep = 0;
      this.progressionOffset = 0;

      this.moodId = 'night';
      this.rainIntensity = 0.52;
      this.levels = {
        weather: 0.72,
        keys: 0.78,
        vinyl: 0.35,
        world: 0.65
      };
      this.vinylSpinning = true;
    }

    init() {
      if (this.ctx) return;
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.0001;
      this.masterGain.connect(this.ctx.destination);

      // Bus gains
      this.weatherGain = this.ctx.createGain();
      this.weatherGain.gain.value = 0.16;
      this.weatherGain.connect(this.masterGain);

      this.keysGain = this.ctx.createGain();
      this.keysGain.gain.value = this.levels.keys;
      this.keysGain.connect(this.masterGain);

      this.vinylGain = this.ctx.createGain();
      this.vinylGain.gain.value = 0.0001;
      this.vinylGain.connect(this.masterGain);

      this.worldGain = this.ctx.createGain();
      this.worldGain.gain.value = this.levels.world;
      this.worldGain.connect(this.masterGain);

      // Warm tape-like echo bus
      this.delayNode = this.ctx.createDelay(1.0);
      this.delayNode.delayTime.value = 0.38;
      const delayFb = this.ctx.createGain();
      delayFb.gain.value = 0.34;
      const delayLp = this.ctx.createBiquadFilter();
      delayLp.type = 'lowpass';
      delayLp.frequency.value = 1750;

      this.delayNode.connect(delayLp);
      delayLp.connect(delayFb);
      delayFb.connect(this.delayNode);
      delayLp.connect(this.keysGain);

      // 1. Pink/brown rain & winter wind bed
      const sr = this.ctx.sampleRate;
      const rainBuf = this.ctx.createBuffer(1, sr * 4, sr);
      const rainData = rainBuf.getChannelData(0);
      let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
      for (let i = 0; i < rainData.length; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.96900 * b2 + white * 0.1538520;
        b3 = 0.86650 * b3 + white * 0.3104856;
        b4 = 0.55000 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.0168980;
        rainData[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.045;
        b6 = white * 0.115926;
      }

      const rainSrc = this.ctx.createBufferSource();
      rainSrc.buffer = rainBuf;
      rainSrc.loop = true;

      this.weatherFilter = this.ctx.createBiquadFilter();
      this.weatherFilter.type = 'bandpass';
      this.weatherFilter.frequency.value = 880;
      this.weatherFilter.Q.value = 0.45;

      const rainLp = this.ctx.createBiquadFilter();
      rainLp.type = 'lowpass';
      rainLp.frequency.value = 2600;

      rainSrc.connect(this.weatherFilter);
      this.weatherFilter.connect(rainLp);
      rainLp.connect(this.weatherGain);
      rainSrc.start();

      // 2. Vinyl crackle & warm dust pops
      const vinylBuf = this.ctx.createBuffer(1, sr * 5, sr);
      const vData = vinylBuf.getChannelData(0);
      for (let i = 0; i < vData.length; i++) {
        const hiss = (Math.random() * 2 - 1) * 0.008;
        let pop = 0;
        const r = Math.random();
        if (r < 0.00028) {
          pop = (Math.random() * 2 - 1) * 0.38;
        } else if (r < 0.0012) {
          pop = (Math.random() * 2 - 1) * 0.12;
        }
        vData[i] = hiss + pop;
      }
      const vinylSrc = this.ctx.createBufferSource();
      vinylSrc.buffer = vinylBuf;
      vinylSrc.loop = true;

      const vinylHp = this.ctx.createBiquadFilter();
      vinylHp.type = 'highpass';
      vinylHp.frequency.value = 1100;
      const vinylLp = this.ctx.createBiquadFilter();
      vinylLp.type = 'lowpass';
      vinylLp.frequency.value = 6500;

      vinylSrc.connect(vinylHp);
      vinylHp.connect(vinylLp);
      vinylLp.connect(this.vinylGain);
      vinylSrc.start();
    }

    setMood(moodId) {
      this.moodId = moodId;
      this.updateWeatherAudio();
    }

    setRainIntensity(val) {
      this.rainIntensity = val;
      this.updateWeatherAudio();
    }

    setLevel(bus, val) {
      this.levels[bus] = val;
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      if (bus === 'weather') this.updateWeatherAudio();
      if (bus === 'keys') this.keysGain.gain.setTargetAtTime(val, now, 0.1);
      if (bus === 'vinyl') this.updateVinylGain();
      if (bus === 'world') this.worldGain.gain.setTargetAtTime(val, now, 0.1);
    }

    setVinylSpinning(spinning) {
      this.vinylSpinning = spinning;
      this.updateVinylGain();
      if (this.enabled) {
        if (spinning) {
          this.scheduleMusicLoop();
        } else if (this.musicTimer) {
          clearTimeout(this.musicTimer);
          this.musicTimer = null;
        }
      }
    }

    nextProgression() {
      this.progressionOffset = (this.progressionOffset + 1) % 4;
      this.chordStep = this.progressionOffset;
      if (this.enabled && this.vinylSpinning) {
        this.playVinylNudge();
        this.scheduleMusicLoop();
      }
    }

    updateWeatherAudio() {
      if (!this.ctx || !this.weatherGain || !this.weatherFilter) return;
      const now = this.ctx.currentTime;
      const isSnow = RD.MOODS[this.moodId]?.weatherType === 'snow';
      const baseGain = isSnow
        ? (0.04 + this.rainIntensity * 0.13)
        : (0.07 + this.rainIntensity * 0.25);
      const targetFreq = isSnow
        ? (320 + this.rainIntensity * 260)
        : (620 + this.rainIntensity * 880);
      this.weatherGain.gain.setTargetAtTime(baseGain * this.levels.weather, now, 0.22);
      this.weatherFilter.frequency.setTargetAtTime(targetFreq, now, 0.25);
      this.weatherFilter.Q.setTargetAtTime(isSnow ? 1.1 : 0.45, now, 0.25);
    }

    updateVinylGain() {
      if (!this.ctx || !this.vinylGain) return;
      const now = this.ctx.currentTime;
      const target = this.enabled && this.vinylSpinning ? this.levels.vinyl * 0.22 : 0.0001;
      this.vinylGain.gain.setTargetAtTime(target, now, 0.18);
    }

    toggle() {
      this.init();
      if (!this.ctx) return false;
      if (this.ctx.state === 'suspended') {
        this.ctx.resume();
      }
      this.enabled = !this.enabled;
      const now = this.ctx.currentTime;
      if (this.enabled) {
        this.masterGain.gain.cancelScheduledValues(now);
        this.masterGain.gain.setTargetAtTime(0.88, now, 0.25);
        this.updateWeatherAudio();
        this.updateVinylGain();
        if (this.vinylSpinning) this.scheduleMusicLoop();
      } else {
        this.masterGain.gain.cancelScheduledValues(now);
        this.masterGain.gain.setTargetAtTime(0.0001, now, 0.18);
        this.updateVinylGain();
        if (this.musicTimer) {
          clearTimeout(this.musicTimer);
          this.musicTimer = null;
        }
      }
      return this.enabled;
    }

    // Warm Rhodes / celesta synth note
    playKeyNote(freq, gainAmt = 0.085, duration = 2.4, bright = false) {
      if (!this.ctx || !this.enabled) return;
      const now = this.ctx.currentTime;

      const osc = this.ctx.createOscillator();
      const overtone = this.ctx.createOscillator();
      const env = this.ctx.createGain();
      const overEnv = this.ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);

      overtone.type = 'triangle';
      overtone.frequency.setValueAtTime(freq * (bright ? 3 : 2), now);

      env.gain.setValueAtTime(0.0001, now);
      env.gain.exponentialRampToValueAtTime(gainAmt, now + 0.016);
      env.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      overEnv.gain.setValueAtTime(0.0001, now);
      overEnv.gain.exponentialRampToValueAtTime(gainAmt * (bright ? 0.16 : 0.22), now + 0.008);
      overEnv.gain.exponentialRampToValueAtTime(0.0001, now + duration * 0.32);

      osc.connect(env);
      overtone.connect(overEnv);
      overEnv.connect(env);
      env.connect(this.keysGain);
      env.connect(this.delayNode);

      osc.start(now);
      overtone.start(now);
      osc.stop(now + duration + 0.06);
      overtone.stop(now + duration * 0.38 + 0.06);
    }

    // Playable keyboard scale degree (0..8)
    playScaleDegree(idx) {
      const mood = RD.MOODS[this.moodId] || RD.MOODS.night;
      const clamped = Math.max(0, Math.min(mood.scale.length - 1, idx));
      this.playKeyNote(mood.scale[clamped], 0.105, 2.6, false);
    }

    // Hanging glass wind chime FM bell
    playChime(index, strength = 1) {
      if (!this.ctx || !this.enabled) return;
      const mood = RD.MOODS[this.moodId] || RD.MOODS.night;
      const baseFreq = mood.scale[(index * 2) % mood.scale.length] * 1.5;
      const now = this.ctx.currentTime;
      const amp = Math.min(0.09, 0.032 + strength * 0.048);

      const carrier = this.ctx.createOscillator();
      const mod = this.ctx.createOscillator();
      const modGain = this.ctx.createGain();
      const env = this.ctx.createGain();

      carrier.type = 'sine';
      carrier.frequency.setValueAtTime(baseFreq, now);
      mod.type = 'sine';
      mod.frequency.setValueAtTime(baseFreq * 2.756, now);

      modGain.gain.setValueAtTime(baseFreq * 0.32, now);
      modGain.gain.exponentialRampToValueAtTime(0.01, now + 0.65);

      env.gain.setValueAtTime(0.0001, now);
      env.gain.exponentialRampToValueAtTime(amp, now + 0.006);
      env.gain.exponentialRampToValueAtTime(0.0001, now + 2.3);

      mod.connect(modGain);
      modGain.connect(carrier.frequency);
      carrier.connect(env);
      env.connect(this.keysGain);
      env.connect(this.delayNode);

      carrier.start(now);
      mod.start(now);
      carrier.stop(now + 2.35);
      mod.stop(now + 2.35);
    }

    playWaterDrop(normX) {
      if (!this.ctx || !this.enabled) return;
      const mood = RD.MOODS[this.moodId] || RD.MOODS.night;
      const idx = Math.max(0, Math.min(mood.scale.length - 1, Math.floor(normX * mood.scale.length)));
      const freq = mood.scale[idx];
      this.playKeyNote(freq, 0.072, 1.5, false);

      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const env = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq * 0.7, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.15, now + 0.07);
      env.gain.setValueAtTime(0.0001, now);
      env.gain.exponentialRampToValueAtTime(0.032, now + 0.012);
      env.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);
      osc.connect(env);
      env.connect(this.worldGain);
      osc.start(now);
      osc.stop(now + 0.13);
    }

    playCatPurr() {
      if (!this.ctx || !this.enabled) return;
      const now = this.ctx.currentTime;

      const carrier = this.ctx.createOscillator();
      carrier.type = 'triangle';
      carrier.frequency.setValueAtTime(55, now);
      carrier.frequency.linearRampToValueAtTime(47, now + 1.25);

      const lfo = this.ctx.createOscillator();
      lfo.type = 'sine';
      lfo.frequency.setValueAtTime(25.5, now);

      const lfoGain = this.ctx.createGain();
      lfoGain.gain.value = 0.048;

      const purrGain = this.ctx.createGain();
      purrGain.gain.setValueAtTime(0.0001, now);
      purrGain.gain.linearRampToValueAtTime(0.088, now + 0.18);
      purrGain.gain.linearRampToValueAtTime(0.065, now + 0.9);
      purrGain.gain.exponentialRampToValueAtTime(0.0001, now + 1.45);

      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 215;

      lfo.connect(lfoGain);
      lfoGain.connect(purrGain.gain);
      carrier.connect(lp);
      lp.connect(purrGain);
      purrGain.connect(this.worldGain);

      carrier.start(now);
      lfo.start(now);
      carrier.stop(now + 1.5);
      lfo.stop(now + 1.5);

      const mood = RD.MOODS[this.moodId] || RD.MOODS.night;
      this.playKeyNote(mood.scale[mood.scale.length - 1] * 1.5, 0.03, 0.9, true);
    }

    playCeramicClink() {
      if (!this.ctx || !this.enabled) return;
      this.playKeyNote(1174.66, 0.036, 0.55, true);
      setTimeout(() => this.playKeyNote(1567.98, 0.022, 0.45, true), 38);
    }

    playLampClick(on) {
      if (!this.ctx || !this.enabled) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const env = this.ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(on ? 520 : 380, now);
      osc.frequency.exponentialRampToValueAtTime(on ? 190 : 120, now + 0.025);
      env.gain.setValueAtTime(0.055, now);
      env.gain.exponentialRampToValueAtTime(0.0001, now + 0.03);
      const lp = this.ctx.createBiquadFilter();
      lp.type = 'bandpass';
      lp.frequency.value = 1200;
      osc.connect(lp);
      lp.connect(env);
      env.connect(this.worldGain);
      osc.start(now);
      osc.stop(now + 0.035);
    }

    playVinylNudge() {
      if (!this.ctx || !this.enabled) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const env = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(160, now);
      osc.frequency.exponentialRampToValueAtTime(240, now + 0.08);
      env.gain.setValueAtTime(0.04, now);
      env.gain.exponentialRampToValueAtTime(0.0001, now + 0.12);
      osc.connect(env);
      env.connect(this.worldGain);
      osc.start(now);
      osc.stop(now + 0.13);
    }

    playLeafRustle() {
      if (!this.ctx || !this.enabled) return;
      const mood = RD.MOODS[this.moodId] || RD.MOODS.night;
      const note = mood.scale[Math.floor(Math.random() * 4) + 3];
      this.playKeyNote(note * 1.25, 0.026, 0.8, true);
    }

    playLanternRelease() {
      if (!this.ctx || !this.enabled) return;
      const mood = RD.MOODS[this.moodId] || RD.MOODS.night;
      [0, 2, 4, 6, 7].forEach((deg, idx) => {
        setTimeout(() => {
          this.playKeyNote(mood.scale[deg % mood.scale.length], 0.055, 2.8, idx > 2);
        }, idx * 125);
      });
    }

    playTrainRumble(durationSec = 7.5) {
      if (!this.ctx || !this.enabled) return;
      const now = this.ctx.currentTime;
      const sr = this.ctx.sampleRate;
      const len = Math.floor(sr * durationSec);
      const buf = this.ctx.createBuffer(1, len, sr);
      const data = buf.getChannelData(0);
      let last = 0;
      for (let i = 0; i < len; i++) {
        const t = i / sr;
        const white = Math.random() * 2 - 1;
        last = (last + 0.025 * white) / 1.025;
        // Subtle rhythmic rail clack-clack
        const pulse = 0.72 + 0.28 * Math.pow(Math.abs(Math.sin(t * Math.PI * 3.2)), 6);
        data[i] = last * 1.4 * pulse;
      }
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 180;
      const env = this.ctx.createGain();
      env.gain.setValueAtTime(0.0001, now);
      env.gain.linearRampToValueAtTime(0.16, now + durationSec * 0.35);
      env.gain.linearRampToValueAtTime(0.14, now + durationSec * 0.65);
      env.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);
      src.connect(lp);
      lp.connect(env);
      env.connect(this.worldGain);
      src.start(now);
    }

    playDistantThunder() {
      if (!this.ctx || !this.enabled) return;
      const now = this.ctx.currentTime;
      const sr = this.ctx.sampleRate;
      const dur = 4.2;
      const buf = this.ctx.createBuffer(1, Math.floor(sr * dur), sr);
      const data = buf.getChannelData(0);
      let last = 0;
      for (let i = 0; i < data.length; i++) {
        const white = Math.random() * 2 - 1;
        last = (last + 0.018 * white) / 1.018;
        data[i] = last * 2.2;
      }
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(140, now);
      lp.frequency.exponentialRampToValueAtTime(52, now + dur);

      const env = this.ctx.createGain();
      env.gain.setValueAtTime(0.0001, now);
      env.gain.linearRampToValueAtTime(0.24, now + 0.55);
      env.gain.exponentialRampToValueAtTime(0.0001, now + dur);

      src.connect(lp);
      lp.connect(env);
      env.connect(this.worldGain);
      src.start(now);
    }

    scheduleMusicLoop() {
      if (this.musicTimer) clearTimeout(this.musicTimer);
      if (!this.enabled || !this.vinylSpinning) return;

      const mood = RD.MOODS[this.moodId] || RD.MOODS.night;
      const chord = mood.chords[(this.chordStep + this.progressionOffset) % mood.chords.length];
      this.chordStep++;

      // Warm rolled Rhodes chord
      chord.forEach((freq, i) => {
        setTimeout(() => {
          if (!this.enabled || !this.vinylSpinning) return;
          this.playKeyNote(freq, 0.036, 3.6, false);
        }, i * 115 + Math.random() * 45);
      });

      // Gentle sparse top melody
      const melodyCount = 1 + (Math.random() < 0.6 ? 1 : 0);
      for (let m = 0; m < melodyCount; m++) {
        const delayMs = 950 + m * (850 + Math.random() * 580);
        setTimeout(() => {
          if (!this.enabled || !this.vinylSpinning) return;
          const sc = (RD.MOODS[this.moodId] || RD.MOODS.night).scale;
          const note = sc[Math.floor(Math.random() * sc.length)];
          this.playKeyNote(note, 0.056, 2.7, Math.random() < 0.25);
        }, delayMs);
      }

      this.musicTimer = setTimeout(() => this.scheduleMusicLoop(), 3350 + Math.random() * 900);
    }
  }

  RD.SoundEngine = SoundEngine;
})();
