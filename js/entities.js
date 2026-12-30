(() => {
  const RD = (window.RainyDash = window.RainyDash || {});

  class WorldEntities {
    constructor() {
      this.stars = [];
      this.farBuildings = [];
      this.midBuildings = [];
      this.nearBuildings = [];
      this.bokehDots = [];
      this.rainStreaks = [];
      this.snowFlakes = [];
      this.glassDrops = [];
      this.steamWisps = [];
      this.floatParticles = [];
      this.lanterns = [];

      // Distant commuter train
      this.train = {
        active: false,
        x: -0.35,
        dir: 1,
        speed: 0.16,
        cars: 5,
        cooldown: 11
      };

      // Gentle sheet lightning in heavy rain
      this.lightning = {
        alpha: 0,
        cooldown: 14
      };

      // Hanging 5-piece glass wind chimes (pendulum physics)
      this.chimes = [0, 1, 2, 3, 4].map((i) => ({
        index: i,
        length: 44 + (i % 3) * 14 + (i === 2 ? 12 : 0),
        angle: 0,
        vel: 0,
        glow: 0,
        cooldown: 0
      }));

      // Interactive desk objects
      this.lampOn = true;
      this.lampPull = 0;

      this.vinylSpinning = true;
      this.vinylAngle = 0;
      this.tonearmProgress = 1; // 1 = on record, 0 = parked

      this.plantLeaves = [
        { baseAngle: -0.68, len: 26, w: 7.5, light: false, offset: 0, vel: 0 },
        { baseAngle: -0.26, len: 33, w: 8.5, light: true, offset: 0, vel: 0 },
        { baseAngle: 0.18, len: 30, w: 8, light: false, offset: 0, vel: 0 },
        { baseAngle: 0.62, len: 24, w: 7, light: true, offset: 0, vel: 0 }
      ];

      this.mugLevel = 0.85;
      this.steamAccum = 0;
      this.vinylNoteAccum = 0;

      // Golden firefly teaser
      this.firefly = {
        active: false,
        x: 0,
        y: 0,
        tx: 0,
        ty: 0,
        trail: []
      };
    }

    seed(W, H) {
      this.stars = [];
      for (let i = 0; i < 42; i++) {
        this.stars.push({
          x: Math.random(),
          y: 0.04 + Math.random() * 0.44,
          r: 0.6 + Math.random() * 1.2,
          phase: Math.random() * Math.PI * 2,
          speed: 0.8 + Math.random() * 1.4
        });
      }

      this.farBuildings = [];
      this.midBuildings = [];
      this.nearBuildings = [];
      this.bokehDots = [];

      let x = -0.02;
      while (x < 1.05) {
        const w = 0.045 + Math.random() * 0.065;
        const h = 0.26 + Math.random() * 0.30;
        this.farBuildings.push({ x, w, h });
        x += w * (0.85 + Math.random() * 0.25);
      }

      x = -0.02;
      while (x < 1.05) {
        const w = 0.052 + Math.random() * 0.075;
        const h = 0.20 + Math.random() * 0.25;
        this.midBuildings.push({ x, w, h });
        x += w * (0.86 + Math.random() * 0.25);
      }

      x = -0.02;
      while (x < 1.05) {
        const w = 0.06 + Math.random() * 0.088;
        const h = 0.14 + Math.random() * 0.26;
        const cols = Math.max(2, Math.floor(w * 52));
        const rows = Math.max(3, Math.floor(h * 28));
        const lights = [];
        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < cols; c++) {
            if (Math.random() < 0.27) {
              lights.push({
                r,
                c,
                colorIdx: Math.floor(Math.random() * 5),
                phase: Math.random() * Math.PI * 2,
                twinkle: Math.random() < 0.22
              });
            }
          }
        }
        this.nearBuildings.push({ x, w, h, cols, rows, lights });
        x += w * (0.9 + Math.random() * 0.22);
      }

      for (let i = 0; i < 20; i++) {
        this.bokehDots.push({
          x: Math.random(),
          y: 0.44 + Math.random() * 0.44,
          r: 10 + Math.random() * 24,
          colorIdx: i % 3,
          phase: Math.random() * Math.PI * 2,
          speed: 0.3 + Math.random() * 0.5
        });
      }

      this.rainStreaks = [];
      for (let i = 0; i < 125; i++) {
        const near = i % 3 === 0;
        this.rainStreaks.push({
          x: Math.random(),
          y: Math.random(),
          len: near ? (20 + Math.random() * 18) : (10 + Math.random() * 12),
          speed: near ? (500 + Math.random() * 220) : (260 + Math.random() * 140),
          near
        });
      }

      this.snowFlakes = [];
      for (let i = 0; i < 110; i++) {
        const near = i % 3 === 0;
        this.snowFlakes.push({
          x: Math.random(),
          y: Math.random(),
          r: near ? (2.2 + Math.random() * 2.2) : (1.1 + Math.random() * 1.4),
          speed: near ? (48 + Math.random() * 34) : (22 + Math.random() * 20),
          sway: 14 + Math.random() * 24,
          phase: Math.random() * Math.PI * 2,
          near
        });
      }

      this.glassDrops = [];
      for (let i = 0; i < 42; i++) {
        this.glassDrops.push({
          x: Math.random() * W,
          y: Math.random() * H * 0.74,
          r: 1.4 + Math.random() * 2.8,
          vy: 0,
          wobble: Math.random() * Math.PI * 2,
          static: Math.random() < 0.68
        });
      }
    }

    spawnParticles(x, y, symbols, colorOverride = null) {
      for (const sym of symbols) {
        this.floatParticles.push({
          x: x + (Math.random() - 0.5) * 34,
          y: y + (Math.random() - 0.5) * 14,
          vx: (Math.random() - 0.5) * 18,
          vy: -26 - Math.random() * 20,
          alpha: 1,
          symbol: sym,
          size: 13 + Math.random() * 5,
          color: colorOverride
        });
      }
    }

    spawnSteamBurst(x, y, scale, count = 6) {
      for (let i = 0; i < count; i++) {
        this.steamWisps.push({
          x: x + (Math.random() - 0.5) * 15 * scale,
          y: y - 22 * scale,
          vx: (Math.random() - 0.5) * 8,
          vy: -18 - Math.random() * 14,
          r: 5 + Math.random() * 7,
          alpha: 0.45,
          phase: Math.random() * Math.PI * 2
        });
      }
    }

    launchTrain(sound) {
      if (this.train.active) return;
      this.train.active = true;
      this.train.dir = Math.random() < 0.5 ? 1 : -1;
      this.train.x = this.train.dir === 1 ? -0.32 : 1.32;
      this.train.speed = 0.13 + Math.random() * 0.05;
      this.train.cars = 4 + Math.floor(Math.random() * 3);
      if (sound) sound.playTrainRumble(7.2);
    }

    releaseLantern(text, layout, sound) {
      const startX = layout.glass.x + layout.glass.w * (0.28 + Math.random() * 0.44);
      const startY = layout.glass.y + layout.glass.h * 0.86;
      this.lanterns.push({
        text: text.trim().slice(0, 28),
        x: startX,
        y: startY,
        vx: (Math.random() - 0.5) * 12,
        vy: -24 - Math.random() * 12,
        life: 11.5,
        maxLife: 11.5,
        phase: Math.random() * Math.PI * 2
      });
      if (sound) sound.playLanternRelease();
    }

    triggerChime(index, impulse, sound) {
      const ch = this.chimes[index];
      if (!ch || ch.cooldown > 0) return;
      ch.vel += impulse;
      ch.glow = 1;
      ch.cooldown = 0.22;
      if (sound) sound.playChime(index, Math.min(1, Math.abs(impulse) / 4.5));
    }

    nudgePlant(sound) {
      for (const lf of this.plantLeaves) {
        lf.vel += (Math.random() - 0.5) * 10;
      }
      if (sound) sound.playLeafRustle();
    }

    update(dt, nowSec, W, H, layout, mood, rainIntensity, wipeMist, sound) {
      const isSnow = mood.weatherType === 'snow';

      // Distant train scheduling
      if (this.train.active) {
        this.train.x += this.train.dir * this.train.speed * dt;
        if ((this.train.dir === 1 && this.train.x > 1.38) || (this.train.dir === -1 && this.train.x < -0.38)) {
          this.train.active = false;
          this.train.cooldown = 22 + Math.random() * 20;
        }
      } else {
        this.train.cooldown -= dt;
        if (this.train.cooldown <= 0) {
          this.launchTrain(sound);
        }
      }

      // Gentle sheet lightning when rain is heavy
      if (this.lightning.alpha > 0) {
        this.lightning.alpha = Math.max(0, this.lightning.alpha - dt * 2.4);
      }
      if (!isSnow && rainIntensity > 0.74) {
        this.lightning.cooldown -= dt;
        if (this.lightning.cooldown <= 0) {
          this.lightning.alpha = 0.34;
          this.lightning.cooldown = 16 + Math.random() * 18;
          setTimeout(() => {
            if (sound) sound.playDistantThunder();
          }, 900 + Math.random() * 500);
        }
      }

      // Weather particles outside
      if (isSnow) {
        const activeSnow = Math.floor(30 + rainIntensity * 80);
        for (let i = 0; i < activeSnow; i++) {
          const f = this.snowFlakes[i];
          f.y += (f.speed * (0.65 + rainIntensity * 0.65) * dt) / H;
          f.x += (Math.sin(nowSec * 1.1 + f.phase) * f.sway * dt) / W;
          if (f.y > 1.05) {
            f.y = -0.05;
            f.x = Math.random();
          }
          if (f.x < -0.05) f.x = 1.05;
          if (f.x > 1.05) f.x = -0.05;
        }
      } else {
        const activeRain = Math.floor(28 + rainIntensity * 95);
        for (let i = 0; i < activeRain; i++) {
          const s = this.rainStreaks[i];
          const speedScale = 0.65 + rainIntensity * 0.75;
          s.y += (s.speed * speedScale * dt) / H;
          s.x -= (s.speed * 0.16 * dt) / W;
          if (s.y > 1.05) {
            s.y = -0.08;
            s.x = Math.random() * 1.15;
          }
          if (s.x < -0.1) s.x = 1.08;
        }
      }

      // Glass droplets (raindrops or melted snowflakes)
      const spawnRate = isSnow ? (0.8 + rainIntensity * 2.5) : (2.6 + rainIntensity * 9.5);
      if (this.glassDrops.length < 92 && Math.random() < dt * spawnRate) {
        const heavy = !isSnow && Math.random() < 0.28 + rainIntensity * 0.25;
        this.glassDrops.push({
          x: layout.glass.x + 10 + Math.random() * (layout.glass.w - 20),
          y: layout.glass.y + 4 + Math.random() * (heavy ? layout.glass.h * 0.35 : layout.glass.h * 0.88),
          r: heavy ? (2.5 + Math.random() * 1.9) : (1.1 + Math.random() * 1.5),
          vy: heavy ? (14 + Math.random() * 22) : 0,
          wobble: Math.random() * Math.PI * 2,
          static: !heavy
        });
      }

      for (let i = this.glassDrops.length - 1; i >= 0; i--) {
        const d = this.glassDrops[i];
        if (!d.static) {
          d.vy = Math.min(125 + d.r * 16, d.vy + (16 + d.r * 9) * dt);
          d.y += d.vy * dt;
          d.x += Math.sin(nowSec * 3.5 + d.wobble + d.y * 0.05) * 8.5 * dt;
          wipeMist(d.x, d.y, d.r * 1.45);

          if (d.r > 2.5 && Math.random() < dt * 2.0 && this.glassDrops.length < 102) {
            this.glassDrops.push({
              x: d.x + (Math.random() - 0.5) * 1.5,
              y: d.y - d.r * 1.4,
              r: 0.9 + Math.random() * 0.55,
              vy: 0,
              wobble: Math.random() * Math.PI * 2,
              static: true
            });
          }

          for (let j = i - 1; j >= 0; j--) {
            const other = this.glassDrops[j];
            if (Math.hypot(d.x - other.x, d.y - other.y) < d.r + other.r + 1.2) {
              d.r = Math.min(5.8, Math.hypot(d.r, other.r));
              d.vy += 8;
              this.glassDrops.splice(j, 1);
              i--;
            }
          }
        } else {
          d.r += dt * (isSnow ? 0.025 : (0.04 + rainIntensity * 0.13));
          if (d.r > 3.2) {
            d.static = false;
            d.vy = 14;
          }
        }
        if (d.y > layout.glass.y + layout.glass.h - 2) {
          this.glassDrops.splice(i, 1);
        }
      }

      // Wind chimes damped pendulum physics
      for (const ch of this.chimes) {
        const breeze = Math.sin(nowSec * 0.9 + ch.index * 1.1) * (0.015 + rainIntensity * 0.02);
        const acc = -16 * ch.angle - 1.9 * ch.vel + breeze;
        ch.vel += acc * dt;
        ch.angle += ch.vel * dt;
        ch.glow = Math.max(0, ch.glow - dt * 1.1);
        ch.cooldown = Math.max(0, ch.cooldown - dt);
      }

      // Vinyl platter & tonearm
      if (this.vinylSpinning) {
        this.vinylAngle = (this.vinylAngle + dt * 1.8) % (Math.PI * 2);
        this.tonearmProgress = Math.min(1, this.tonearmProgress + dt * 3.5);
        this.vinylNoteAccum += dt;
        if (this.vinylNoteAccum > 2.8 && sound && sound.enabled) {
          this.vinylNoteAccum = 0;
          this.spawnParticles(layout.vinyl.x, layout.vinyl.y - 24 * layout.vinyl.scale, [Math.random() < 0.5 ? '♪' : '♫']);
        }
      } else {
        this.tonearmProgress = Math.max(0, this.tonearmProgress - dt * 3.5);
      }

      // Lamp pull chain spring
      if (this.lampPull > 0) {
        this.lampPull = Math.max(0, this.lampPull - dt * 4.2);
      }

      // Potted plant spring leaves
      for (const lf of this.plantLeaves) {
        const acc = -24 * lf.offset - 3.6 * lf.vel;
        lf.vel += acc * dt;
        lf.offset += lf.vel * dt;
      }

      // Ambient mug steam
      this.steamAccum += dt;
      if (this.steamAccum > 0.42) {
        this.steamAccum = 0;
        this.steamWisps.push({
          x: layout.mug.x + (Math.random() - 0.5) * 10 * layout.mug.scale,
          y: layout.mug.y - 26 * layout.mug.scale,
          vx: (Math.random() - 0.5) * 4,
          vy: -16 - Math.random() * 10,
          r: 4.5 + Math.random() * 5.5,
          alpha: 0.36,
          phase: Math.random() * Math.PI * 2
        });
      }
      for (let i = this.steamWisps.length - 1; i >= 0; i--) {
        const st = this.steamWisps[i];
        st.y += st.vy * dt;
        st.x += Math.sin(nowSec * 2 + st.phase) * 7 * dt + st.vx * dt;
        st.r += dt * 4.4;
        st.alpha -= dt * 0.12;
        if (st.alpha <= 0.01) this.steamWisps.splice(i, 1);
      }

      // Floating wish lanterns drifting out into the sky
      for (let i = this.lanterns.length - 1; i >= 0; i--) {
        const ln = this.lanterns[i];
        ln.life -= dt;
        ln.y += ln.vy * dt;
        ln.x += (ln.vx + Math.sin(nowSec * 1.4 + ln.phase) * 14) * dt;
        if (ln.life <= 0 || ln.y < layout.glass.y - 30) {
          this.spawnParticles(ln.x, Math.max(layout.glass.y + 18, ln.y), ['✦', '·', '✧'], '#ffe8a8');
          this.lanterns.splice(i, 1);
        }
      }

      // Firefly teaser movement
      if (this.firefly.active) {
        this.firefly.x += (this.firefly.tx - this.firefly.x) * Math.min(1, dt * 8.5);
        this.firefly.y += (this.firefly.ty - this.firefly.y) * Math.min(1, dt * 8.5);
        this.firefly.trail.push({ x: this.firefly.x, y: this.firefly.y, a: 1 });
        if (this.firefly.trail.length > 14) this.firefly.trail.shift();
        for (const t of this.firefly.trail) t.a *= 0.88;
      } else if (this.firefly.trail.length > 0) {
        this.firefly.trail.length = 0;
      }

      // Floating particles
      for (let i = this.floatParticles.length - 1; i >= 0; i--) {
        const p = this.floatParticles[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.alpha -= dt * 0.58;
        if (p.alpha <= 0) this.floatParticles.splice(i, 1);
      }
    }

    getChimeTip(ch, layout) {
      const baseX = layout.chimes.x + ch.index * layout.chimes.spacing;
      const baseY = layout.chimes.y;
      const len = ch.length * layout.scale;
      return {
        bx: baseX,
        by: baseY,
        tx: baseX + Math.sin(ch.angle) * len,
        ty: baseY + Math.cos(ch.angle) * len,
        len
      };
    }

    drawExterior(ctx, nowSec, W, H, layout, pal, rainIntensity, mistCanvas) {
      const { glass } = layout;
      const isSnow = pal.weatherType === 'snow';

      ctx.save();
      ctx.beginPath();
      ctx.rect(glass.x, glass.y, glass.w, glass.h);
      ctx.clip();

      // Sky gradient
      const skyGrad = ctx.createLinearGradient(0, glass.y, 0, glass.y + glass.h);
      skyGrad.addColorStop(0, pal.skyTop);
      skyGrad.addColorStop(0.58, pal.skyMid);
      skyGrad.addColorStop(1, pal.skyBot);
      ctx.fillStyle = skyGrad;
      ctx.fillRect(glass.x, glass.y, glass.w, glass.h);

      // Soft sheet lightning glow
      if (this.lightning.alpha > 0.01) {
        ctx.fillStyle = `rgba(215, 232, 255, ${this.lightning.alpha})`;
        ctx.fillRect(glass.x, glass.y, glass.w, glass.h);
      }

      // Twinkling stars (night / snow)
      if (pal.starsAlpha > 0.02) {
        ctx.fillStyle = '#ffffff';
        for (const st of this.stars) {
          const tw = 0.4 + 0.6 * Math.sin(nowSec * st.speed + st.phase);
          ctx.globalAlpha = pal.starsAlpha * tw;
          ctx.beginPath();
          ctx.arc(glass.x + st.x * glass.w, glass.y + st.y * glass.h, st.r, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
      }

      // Moon / morning halo
      const moonX = glass.x + glass.w * (W < 620 ? 0.76 : 0.25);
      const moonY = W < 620 ? ((layout.crossY || glass.y + glass.h * 0.24) + 52) : (glass.y + glass.h * 0.24);
      const moonGlow = ctx.createRadialGradient(moonX, moonY, 6, moonX, moonY, 96);
      moonGlow.addColorStop(0, pal.moonGlowCss);
      moonGlow.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = moonGlow;
      ctx.beginPath();
      ctx.arc(moonX, moonY, 96, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = pal.moon;
      ctx.globalAlpha = pal.moonAlpha;
      ctx.beginPath();
      ctx.arc(moonX, moonY, pal.id === 'mist' ? 24 : 17, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;

      // Floating wish lanterns in the sky
      for (const ln of this.lanterns) {
        const fade = Math.min(1, ln.life * 0.45) * Math.min(1, (ln.maxLife - ln.life) * 2.2);
        const glowR = 26 + Math.sin(nowSec * 3 + ln.phase) * 3;
        ctx.save();
        ctx.globalAlpha = fade;
        const lg = ctx.createRadialGradient(ln.x, ln.y, 2, ln.x, ln.y, glowR);
        lg.addColorStop(0, 'rgba(255, 224, 150, 0.72)');
        lg.addColorStop(0.5, 'rgba(255, 180, 110, 0.22)');
        lg.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = lg;
        ctx.beginPath();
        ctx.arc(ln.x, ln.y, glowR, 0, Math.PI * 2);
        ctx.fill();

        // Tiny glowing paper lantern silhouette
        ctx.fillStyle = '#ffe9b0';
        ctx.beginPath();
        ctx.roundRect(ln.x - 6, ln.y - 8, 12, 14, 3);
        ctx.fill();

        if (ln.text) {
          ctx.font = '12px system-ui, -apple-system, sans-serif';
          ctx.fillStyle = 'rgba(255, 248, 232, 0.92)';
          ctx.textAlign = 'center';
          ctx.fillText(ln.text, ln.x, ln.y - 14);
        }
        ctx.restore();
      }

      // Far skyline
      ctx.fillStyle = pal.farBuilding;
      for (const b of this.farBuildings) {
        ctx.fillRect(glass.x + b.x * glass.w, glass.y + glass.h - b.h * glass.h, b.w * glass.w + 1, b.h * glass.h + 2);
      }

      // Mid skyline
      ctx.fillStyle = pal.midBuilding;
      for (const b of this.midBuildings) {
        ctx.fillRect(glass.x + b.x * glass.w, glass.y + glass.h - b.h * glass.h, b.w * glass.w + 1, b.h * glass.h + 2);
      }

      // Distant viaduct & glowing passing commuter train
      const bridgeY = glass.y + glass.h * 0.79;
      ctx.fillStyle = pal.bridgeColor;
      ctx.fillRect(glass.x, bridgeY, glass.w, 6);
      for (let px = 0.08; px < 1; px += 0.14) {
        ctx.fillRect(glass.x + px * glass.w, bridgeY + 5, 7, glass.h * 0.22);
      }

      if (this.train.active) {
        const carW = Math.max(26, glass.w * 0.055);
        const carH = 11;
        const gap = 3;
        const startX = glass.x + this.train.x * glass.w;
        for (let c = 0; c < this.train.cars; c++) {
          const cx = startX - c * (carW + gap) * this.train.dir;
          const cy = bridgeY - carH;
          ctx.fillStyle = pal.trainBody;
          ctx.beginPath();
          ctx.roundRect(cx, cy, carW, carH, 2);
          ctx.fill();

          // Warm softly glowing train windows
          ctx.fillStyle = pal.trainWindow;
          ctx.globalAlpha = 0.88;
          const winCount = 4;
          const winW = (carW - 8) / winCount - 2;
          for (let w = 0; w < winCount; w++) {
            ctx.fillRect(cx + 4 + w * (winW + 2), cy + 3, winW, 4.5);
          }
          // Subtle warm under-glow onto the tracks
          ctx.globalAlpha = 0.16;
          ctx.fillRect(cx, bridgeY + 2, carW, 4);
          ctx.globalAlpha = 1;
        }
      }

      // Near skyline & twinkling warm apartment windows
      for (const b of this.nearBuildings) {
        const bx = glass.x + b.x * glass.w;
        const bw = b.w * glass.w;
        const bh = b.h * glass.h;
        const by = glass.y + glass.h - bh;
        ctx.fillStyle = pal.nearBuilding;
        ctx.fillRect(bx, by, bw + 1, bh + 2);

        const padX = bw * 0.14;
        const padY = bh * 0.12;
        const cellW = (bw - padX * 2) / b.cols;
        const cellH = (bh - padY * 2) / b.rows;
        for (const l of b.lights) {
          const flicker = l.twinkle ? 0.55 + 0.45 * Math.sin(nowSec * 1.4 + l.phase) : 0.85;
          ctx.fillStyle = pal.windowLights[l.colorIdx % pal.windowLights.length];
          ctx.globalAlpha = pal.windowLightAlpha * flicker;
          ctx.fillRect(
            bx + padX + l.c * cellW + cellW * 0.22,
            by + padY + l.r * cellH + cellH * 0.22,
            Math.max(2, cellW * 0.5),
            Math.max(2.5, cellH * 0.5)
          );
        }
        ctx.globalAlpha = 1;
      }

      // Soft city bokeh lights
      for (const bk of this.bokehDots) {
        const bx = glass.x + bk.x * glass.w;
        const by = glass.y + bk.y * glass.h;
        const r = bk.r * (0.88 + 0.12 * Math.sin(nowSec * bk.speed + bk.phase));
        const g = ctx.createRadialGradient(bx, by, 0, bx, by, r);
        g.addColorStop(0, pal.bokehCss[bk.colorIdx]);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(bx, by, r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Outside falling rain or drifting snow
      if (isSnow) {
        const activeSnow = Math.floor(30 + rainIntensity * 80);
        for (let i = 0; i < activeSnow; i++) {
          const f = this.snowFlakes[i];
          const fx = glass.x + f.x * glass.w;
          const fy = glass.y + f.y * glass.h;
          ctx.fillStyle = f.near ? pal.rainNearCss : pal.rainFarCss;
          ctx.beginPath();
          ctx.arc(fx, fy, f.r, 0, Math.PI * 2);
          ctx.fill();
        }
      } else {
        const activeRain = Math.floor(28 + rainIntensity * 95);
        ctx.lineCap = 'round';
        for (let i = 0; i < activeRain; i++) {
          const s = this.rainStreaks[i];
          const sx = glass.x + s.x * glass.w;
          const sy = glass.y + s.y * glass.h;
          ctx.strokeStyle = s.near ? pal.rainNearCss : pal.rainFarCss;
          ctx.lineWidth = s.near ? 1.4 : 0.9;
          ctx.beginPath();
          ctx.moveTo(sx, sy);
          ctx.lineTo(sx - s.len * 0.18, sy + s.len);
          ctx.stroke();
        }
      }

      // Condensation mist overlay
      ctx.save();
      ctx.globalAlpha = pal.mistAlpha;
      ctx.drawImage(mistCanvas, 0, 0, W, H);
      ctx.restore();

      // Subtle diagonal glass sheen
      const sheenGrad = ctx.createLinearGradient(glass.x, glass.y, glass.x + glass.w, glass.y + glass.h);
      sheenGrad.addColorStop(0, 'rgba(255,255,255,0.06)');
      sheenGrad.addColorStop(0.35, 'rgba(255,255,255,0)');
      sheenGrad.addColorStop(0.65, 'rgba(255,255,255,0.04)');
      sheenGrad.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = sheenGrad;
      ctx.fillRect(glass.x, glass.y, glass.w, glass.h);

      // Physics raindrops on glass
      for (const d of this.glassDrops) {
        ctx.fillStyle = 'rgba(0,0,0,0.14)';
        ctx.beginPath();
        ctx.ellipse(d.x + 0.6, d.y + 0.9, d.r, d.r * 1.18, 0, 0, Math.PI * 2);
        ctx.fill();

        const dg = ctx.createRadialGradient(d.x - d.r * 0.25, d.y - d.r * 0.35, d.r * 0.1, d.x, d.y, d.r * 1.25);
        dg.addColorStop(0, 'rgba(255,255,255,0.52)');
        dg.addColorStop(0.55, 'rgba(210,230,255,0.16)');
        dg.addColorStop(1, 'rgba(255,255,255,0.44)');
        ctx.fillStyle = dg;
        ctx.beginPath();
        ctx.ellipse(d.x, d.y, d.r, d.r * 1.18, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = 'rgba(255,255,255,0.78)';
        ctx.beginPath();
        ctx.arc(d.x - d.r * 0.28, d.y - d.r * 0.32, Math.max(0.6, d.r * 0.24), 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    }

    drawChimes(ctx, layout, pal) {
      const s = layout.scale;
      // Thin horizontal wooden bar holding the chimes
      const barX = layout.chimes.x - 14 * s;
      const barW = layout.chimes.spacing * 4 + 28 * s;
      ctx.fillStyle = pal.frameLight;
      ctx.beginPath();
      ctx.roundRect(barX, layout.chimes.y - 3, barW, 5, 2);
      ctx.fill();

      for (const ch of this.chimes) {
        const tip = this.getChimeTip(ch, layout);
        // Fine suspension thread
        ctx.strokeStyle = 'rgba(255,255,255,0.38)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(tip.bx, tip.by);
        ctx.lineTo(tip.tx, tip.ty);
        ctx.stroke();

        // Translucent glass chime bell
        ctx.save();
        ctx.translate(tip.tx, tip.ty);
        ctx.rotate(-ch.angle * 0.85);

        if (ch.glow > 0.02) {
          const g = ctx.createRadialGradient(0, 8 * s, 2, 0, 8 * s, 22 * s);
          g.addColorStop(0, `rgba(255, 240, 195, ${ch.glow * 0.55})`);
          g.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(0, 8 * s, 22 * s, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.fillStyle = pal.chimeGlassCss;
        ctx.strokeStyle = pal.chimeHighlightCss;
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.arc(0, 7 * s, 7.5 * s, Math.PI, 0, false);
        ctx.lineTo(8.5 * s, 14 * s);
        ctx.quadraticCurveTo(0, 16 * s, -8.5 * s, 14 * s);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Hanging paper Tanzaku strip beneath chime
        ctx.fillStyle = ch.glow > 0.1 ? 'rgba(255, 236, 188, 0.88)' : 'rgba(255, 250, 242, 0.65)';
        ctx.fillRect(-1.8 * s, 15 * s, 3.6 * s, 14 * s);
        ctx.restore();
      }
    }

    drawLamp(ctx, layout, pal) {
      const { x, y, scale } = layout.lamp;
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(scale, scale);

      // Warm volumetric tungsten light cone when on
      if (this.lampOn) {
        const cone = ctx.createRadialGradient(16, -42, 8, 22, -10, 175);
        cone.addColorStop(0, 'rgba(255, 214, 142, 0.34)');
        cone.addColorStop(0.55, pal.lampGlowCss);
        cone.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = cone;
        ctx.beginPath();
        ctx.arc(16, -24, 175, 0, Math.PI * 2);
        ctx.fill();
      }

      // Contact shadow
      ctx.fillStyle = 'rgba(0,0,0,0.28)';
      ctx.beginPath();
      ctx.ellipse(0, 6, 20, 4.5, 0, 0, Math.PI * 2);
      ctx.fill();

      // Brass base & stem
      ctx.fillStyle = '#8f724d';
      ctx.beginPath();
      ctx.ellipse(0, 4, 16, 4.5, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#a6875c';
      ctx.lineWidth = 3.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(0, 2);
      ctx.lineTo(-4, -38);
      ctx.quadraticCurveTo(-4, -56, 12, -56);
      ctx.stroke();

      // Pull chain
      const pullDrop = this.lampPull * 7;
      ctx.strokeStyle = '#d4b886';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(6, -42);
      ctx.lineTo(6, -24 + pullDrop);
      ctx.stroke();
      ctx.fillStyle = '#f2d394';
      ctx.beginPath();
      ctx.arc(6, -23 + pullDrop, 2.3, 0, Math.PI * 2);
      ctx.fill();

      // Lamp shade
      ctx.fillStyle = this.lampOn ? '#d9a45b' : '#4a3d38';
      ctx.beginPath();
      ctx.moveTo(2, -58);
      ctx.lineTo(22, -58);
      ctx.lineTo(30, -40);
      ctx.lineTo(-6, -40);
      ctx.closePath();
      ctx.fill();

      // Glowing underside bulb
      if (this.lampOn) {
        ctx.fillStyle = '#fff5cf';
        ctx.beginPath();
        ctx.ellipse(12, -40, 14, 3.2, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    drawVinyl(ctx, layout) {
      const { x, y, scale } = layout.vinyl;
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(scale, scale);

      // Contact shadow
      ctx.fillStyle = 'rgba(0,0,0,0.28)';
      ctx.beginPath();
      ctx.roundRect(-36, 1, 72, 9, 4);
      ctx.fill();

      // Wooden turntable plinth
      ctx.fillStyle = '#4f372b';
      ctx.beginPath();
      ctx.roundRect(-34, -13, 68, 18, 4);
      ctx.fill();
      ctx.fillStyle = '#6b4c3b';
      ctx.fillRect(-34, -13, 68, 3);

      // Status LED
      ctx.fillStyle = this.vinylSpinning ? '#9df0b8' : '#7a5c54';
      ctx.beginPath();
      ctx.arc(-26, -3, 2, 0, Math.PI * 2);
      ctx.fill();

      // Spinning vinyl platter (perspective ellipse)
      ctx.save();
      ctx.translate(-3, -15);
      ctx.fillStyle = '#14151c';
      ctx.beginPath();
      ctx.ellipse(0, 0, 23, 7, 0, 0, Math.PI * 2);
      ctx.fill();

      // Groove sheen rotating subtly
      ctx.strokeStyle = 'rgba(255,255,255,0.16)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(0, 0, 16, 4.8, 0, this.vinylAngle, this.vinylAngle + 1.4);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(0, 0, 11, 3.2, 0, this.vinylAngle + 2.8, this.vinylAngle + 4.2);
      ctx.stroke();

      // Warm terracotta center label
      ctx.fillStyle = '#d97a58';
      ctx.beginPath();
      ctx.ellipse(0, 0, 6.5, 2.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#efe7dc';
      ctx.beginPath();
      ctx.arc(0, 0, 1.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Tonearm
      ctx.save();
      ctx.translate(23, -15);
      const armRot = -0.15 + this.tonearmProgress * 0.42;
      ctx.rotate(armRot);
      ctx.strokeStyle = '#c8c2ba';
      ctx.lineWidth = 2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(-16, 3);
      ctx.stroke();
      ctx.fillStyle = '#e8e2da';
      ctx.beginPath();
      ctx.arc(0, 0, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      ctx.restore();
    }

    drawMug(ctx, layout, pal) {
      const { x, y, scale } = layout.mug;
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(scale, scale);

      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      ctx.beginPath();
      ctx.ellipse(0, 6, 19, 4.5, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = pal.mugBody;
      ctx.lineWidth = 3.8;
      ctx.beginPath();
      ctx.arc(14, -10, 7, -Math.PI * 0.45, Math.PI * 0.45);
      ctx.stroke();

      ctx.fillStyle = pal.mugBody;
      ctx.beginPath();
      ctx.roundRect(-14, -23, 28, 29, [4, 4, 8, 8]);
      ctx.fill();

      ctx.fillStyle = pal.mugShade;
      ctx.beginPath();
      ctx.roundRect(5, -23, 9, 29, [0, 4, 8, 0]);
      ctx.fill();

      ctx.fillStyle = '#5e3c2c';
      ctx.beginPath();
      ctx.ellipse(0, -22.5, 12, 3, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }

    drawPlant(ctx, layout, pal, nowSec) {
      const { x, y, scale } = layout.plant;
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(scale, scale);

      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      ctx.beginPath();
      ctx.ellipse(0, 6, 17, 4, 0, 0, Math.PI * 2);
      ctx.fill();

      const ambientSway = Math.sin(nowSec * 1.1) * 0.03;
      for (const lf of this.plantLeaves) {
        ctx.save();
        ctx.translate(0, -20);
        ctx.rotate(lf.baseAngle + ambientSway + lf.offset);
        ctx.fillStyle = lf.light ? pal.plantLeafLight : pal.plantLeaf;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(-lf.w, -lf.len * 0.55, 0, -lf.len);
        ctx.quadraticCurveTo(lf.w, -lf.len * 0.55, 0, 0);
        ctx.fill();
        ctx.restore();
      }

      ctx.fillStyle = pal.plantPot;
      ctx.beginPath();
      ctx.moveTo(-14, -20);
      ctx.lineTo(14, -20);
      ctx.lineTo(10, 6);
      ctx.lineTo(-10, 6);
      ctx.closePath();
      ctx.fill();

      ctx.beginPath();
      ctx.roundRect(-16, -24, 32, 6, 3);
      ctx.fill();

      ctx.restore();
    }

    drawOverlays(ctx, pal, catEyeColor) {
      // Rising steam wisps
      for (const st of this.steamWisps) {
        ctx.fillStyle = pal.steamCss;
        ctx.globalAlpha = Math.max(0, st.alpha);
        ctx.beginPath();
        ctx.arc(st.x, st.y, st.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // Glowing golden firefly teaser
      if (this.firefly.active) {
        for (let i = 0; i < this.firefly.trail.length; i++) {
          const t = this.firefly.trail[i];
          ctx.fillStyle = `rgba(255, 224, 130, ${t.a * 0.35})`;
          ctx.beginPath();
          ctx.arc(t.x, t.y, 2 + (i / this.firefly.trail.length) * 3, 0, Math.PI * 2);
          ctx.fill();
        }
        const fg = ctx.createRadialGradient(this.firefly.x, this.firefly.y, 1, this.firefly.x, this.firefly.y, 22);
        fg.addColorStop(0, 'rgba(255, 248, 198, 0.96)');
        fg.addColorStop(0.4, 'rgba(255, 210, 110, 0.45)');
        fg.addColorStop(1, 'rgba(255, 210, 110, 0)');
        ctx.fillStyle = fg;
        ctx.beginPath();
        ctx.arc(this.firefly.x, this.firefly.y, 22, 0, Math.PI * 2);
        ctx.fill();
      }

      // Floating symbols (hearts, music notes, sparkles)
      for (const p of this.floatParticles) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.alpha);
        ctx.font = `${Math.round(p.size)}px system-ui, sans-serif`;
        ctx.fillStyle = p.color || catEyeColor || pal.accent;
        ctx.textAlign = 'center';
        ctx.fillText(p.symbol, p.x, p.y);
        ctx.restore();
      }
    }
  }

  RD.WorldEntities = WorldEntities;
})();
