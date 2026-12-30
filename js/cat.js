(() => {
  const RD = (window.RainyDash = window.RainyDash || {});

  const WHISPERS = [
    '呼噜呼噜…',
    '今天什么指标都没有喵',
    '听雨发呆也是正经事',
    '茶还热着呢～',
    '远处的末班车开过去啦',
    '再摸一下耳朵好不好',
    '窗上的雾气画起来真好玩',
    '慢一点也没关系喵',
    '风铃响起来的时候最好睡',
    'zzZ… 才没有打盹'
  ];

  const PLAY_WHISPERS = [
    '捉住那颗小光点了喵！',
    '晃慢一点呀～',
    '喵呜！（挥爪）'
  ];

  class CatCompanion {
    constructor() {
      this.coatOrder = ['black', 'ginger', 'calico', 'tuxedo', 'russian'];
      this.coatIdx = 0;

      this.state = 'gazing'; // gazing | purring | playful | napping
      this.petHappy = 0;
      this.idleSeconds = 0;
      this.sleepBlend = 0; // 0 = seated upright, 1 = curled nap loaf
      this.zzzAccum = 0;

      this.blinkTimer = 2.6;
      this.blinkProgress = 0;
      this.earTimer = 4.0;
      this.earTwitch = 0;

      this.lookX = 0;
      this.lookY = 0;
      this.pawReach = 0;
      this.pawTargetX = 0;
      this.pawTargetY = 0;

      this.whisperIdx = 0;
      this.bubble = null;
    }

    getCoat() {
      return RD.CAT_COATS[this.coatOrder[this.coatIdx]] || RD.CAT_COATS.black;
    }

    nextCoat() {
      this.coatIdx = (this.coatIdx + 1) % this.coatOrder.length;
      const coat = this.getCoat();
      this.wakeUp();
      this.petHappy = 1.6;
      this.showBubble(`换成了${coat.label}喵～`, 2.2);
      return coat;
    }

    wakeUp() {
      this.idleSeconds = 0;
      if (this.state === 'napping') {
        this.state = 'gazing';
      }
    }

    showBubble(text, duration = 3.2) {
      this.bubble = {
        text,
        life: duration,
        maxLife: duration,
        offsetY: 0
      };
    }

    pet(world, layout, sound) {
      this.wakeUp();
      this.petHappy = 3.4;
      this.state = 'purring';
      const msg = WHISPERS[this.whisperIdx++ % WHISPERS.length];
      this.showBubble(msg, 3.4);
      world.spawnParticles(layout.cat.x, layout.cat.y - 76 * layout.cat.scale, ['♪', '♥', '✦'], this.getCoat().eye);
      if (sound) sound.playCatPurr();
    }

    hitTest(px, py, layout) {
      const s = layout.cat.scale;
      const cy = layout.cat.y - (this.sleepBlend > 0.5 ? 24 : 44) * s;
      const dx = (px - layout.cat.x) / s;
      const dy = (py - cy) / s;
      return dx * dx + dy * dy < 58 * 58;
    }

    update(dt, nowSec, layout, pointer, world) {
      if (this.petHappy > 0) {
        this.petHappy = Math.max(0, this.petHappy - dt);
      }

      // Check playful state when firefly is active and reasonably near the cat
      const ff = world.firefly;
      const distToFirefly = ff.active
        ? Math.hypot(ff.x - layout.cat.x, ff.y - (layout.cat.y - 54 * layout.cat.scale))
        : Infinity;

      if (ff.active && distToFirefly < 260 * layout.cat.scale) {
        this.wakeUp();
        this.state = 'playful';
        const dx = (ff.x - layout.cat.x) / layout.cat.scale;
        const dy = (ff.y - (layout.cat.y - 46 * layout.cat.scale)) / layout.cat.scale;
        this.pawTargetX = Math.max(-44, Math.min(44, dx * 0.55));
        this.pawTargetY = Math.max(-52, Math.min(8, dy * 0.55));
        this.pawReach += (1 - this.pawReach) * Math.min(1, dt * 8);
        if (distToFirefly < 72 * layout.cat.scale && !this.bubble && Math.random() < dt * 1.2) {
          this.showBubble(PLAY_WHISPERS[Math.floor(Math.random() * PLAY_WHISPERS.length)], 2.2);
          world.spawnParticles(ff.x, ff.y, ['✦'], '#ffe58f');
        }
      } else {
        this.pawReach = Math.max(0, this.pawReach - dt * 5);
        if (this.petHappy > 0.05) {
          this.state = 'purring';
        } else {
          this.idleSeconds += dt;
          if (this.idleSeconds > 34) {
            this.state = 'napping';
          } else {
            this.state = 'gazing';
          }
        }
      }

      // Smoothly transition between upright sitting and curled nap loaf
      const targetSleep = this.state === 'napping' ? 1 : 0;
      this.sleepBlend += (targetSleep - this.sleepBlend) * Math.min(1, dt * 2.4);

      if (this.sleepBlend > 0.85) {
        this.zzzAccum += dt;
        if (this.zzzAccum > 2.2) {
          this.zzzAccum = 0;
          world.spawnParticles(
            layout.cat.x + 12 * layout.cat.scale,
            layout.cat.y - 42 * layout.cat.scale,
            [Math.random() < 0.5 ? 'z' : 'Z'],
            'rgba(220, 232, 255, 0.85)'
          );
        }
      }

      // Blinking
      this.blinkTimer -= dt;
      if (this.blinkTimer <= 0) {
        this.blinkProgress += dt * 7.5;
        if (this.blinkProgress >= Math.PI) {
          this.blinkProgress = 0;
          this.blinkTimer = 2.6 + Math.random() * 4.2;
        }
      }

      // Ear twitch
      this.earTimer -= dt;
      if (this.earTimer <= 0) {
        this.earTwitch = 1;
        this.earTimer = 3.5 + Math.random() * 5.0;
      }
      if (this.earTwitch > 0) {
        this.earTwitch = Math.max(0, this.earTwitch - dt * 5.5);
      }

      // Gaze tracking (firefly > train > cursor > ambient)
      let targetLookX = Math.sin(nowSec * 0.45) * 0.45;
      let targetLookY = -0.15;
      if (ff.active) {
        targetLookX = Math.max(-1, Math.min(1, (ff.x - layout.cat.x) / 140));
        targetLookY = Math.max(-1, Math.min(1, (ff.y - (layout.cat.y - 68 * layout.cat.scale)) / 120));
      } else if (world.train.active) {
        const trainScreenX = layout.glass.x + world.train.x * layout.glass.w;
        targetLookX = Math.max(-1, Math.min(1, (trainScreenX - layout.cat.x) / 240));
        targetLookY = -0.1;
      } else if (pointer.x > 0) {
        targetLookX = Math.max(-1, Math.min(1, (pointer.x - layout.cat.x) / 200));
        targetLookY = Math.max(-1, Math.min(1, (pointer.y - (layout.cat.y - 68 * layout.cat.scale)) / 180));
      }
      this.lookX += (targetLookX - this.lookX) * Math.min(1, dt * 5.0);
      this.lookY += (targetLookY - this.lookY) * Math.min(1, dt * 5.0);

      if (this.bubble) {
        this.bubble.life -= dt;
        this.bubble.offsetY -= dt * 4.5;
        if (this.bubble.life <= 0) this.bubble = null;
      }
    }

    draw(ctx, layout, pal, nowSec, W) {
      const coat = this.getCoat();
      const { x, y, scale } = layout.cat;

      ctx.save();
      ctx.translate(x, y);
      ctx.scale(scale, scale);

      if (this.sleepBlend > 0.6) {
        this.drawCurledNap(ctx, coat, pal, nowSec);
      } else {
        this.drawSeated(ctx, coat, pal, nowSec);
      }

      ctx.restore();

      // Whisper bubble drawn in screen space for crisp typography
      if (this.bubble) {
        const fadeIn = Math.min(1, (this.bubble.maxLife - this.bubble.life) * 5);
        const fadeOut = Math.min(1, this.bubble.life * 1.4);
        const alpha = Math.max(0, Math.min(fadeIn, fadeOut));
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.font = '13px system-ui, -apple-system, sans-serif';
        const bw = ctx.measureText(this.bubble.text).width + 24;
        const bh = 30;
        const anchorY = y - (this.sleepBlend > 0.6 ? 68 : 114) * scale + this.bubble.offsetY;
        const bx = Math.max(12, Math.min(W - bw - 12, x - bw * 0.5 - 12 * scale));
        const by = Math.max(66, anchorY - bh * 0.5);

        ctx.fillStyle = pal.bubbleBg;
        ctx.strokeStyle = pal.bubbleBorder;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.roundRect(bx, by, bw, bh, 15);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = pal.bubbleText;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(this.bubble.text, bx + bw / 2, by + bh / 2 + 0.5);
        ctx.restore();
      }
    }

    drawCurledNap(ctx, coat, pal, nowSec) {
      const breath = Math.sin(nowSec * 1.2) * 2.2;

      // Shadow
      ctx.fillStyle = 'rgba(0,0,0,0.28)';
      ctx.beginPath();
      ctx.ellipse(0, 7, 42, 7.5, 0, 0, Math.PI * 2);
      ctx.fill();

      // Curled loaf body
      ctx.fillStyle = coat.body;
      ctx.beginPath();
      ctx.ellipse(-2, -14 - breath * 0.5, 37, 22 + breath * 0.6, 0, 0, Math.PI * 2);
      ctx.fill();

      // Coat accents
      if (coat.pattern === 'calico') {
        ctx.fillStyle = coat.patchA;
        ctx.beginPath();
        ctx.ellipse(-16, -20 - breath * 0.4, 13, 10, -0.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = coat.patchB;
        ctx.beginPath();
        ctx.ellipse(12, -22 - breath * 0.4, 11, 9, 0.4, 0, Math.PI * 2);
        ctx.fill();
      } else if (coat.pattern === 'tabby') {
        ctx.strokeStyle = coat.stripe;
        ctx.lineWidth = 3;
        ctx.lineCap = 'round';
        for (const ox of [-14, -4, 6]) {
          ctx.beginPath();
          ctx.moveTo(ox, -32 - breath * 0.6);
          ctx.quadraticCurveTo(ox - 2, -20, ox + 2, -10);
          ctx.stroke();
        }
      }

      // Rim highlight on back
      ctx.strokeStyle = pal.catRimCss;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(-2, -14 - breath * 0.5, 36.2, 21.2 + breath * 0.6, 0, Math.PI * 1.12, Math.PI * 1.86);
      ctx.stroke();

      // Tail wrapped snugly around front
      ctx.strokeStyle = coat.body;
      ctx.lineWidth = 9.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(28, -4);
      ctx.quadraticCurveTo(22, 10, -14, 5);
      ctx.stroke();

      // Tucked sleeping head
      ctx.save();
      ctx.translate(-22, -12 - breath * 0.3);
      ctx.fillStyle = coat.body;
      ctx.beginPath();
      ctx.ellipse(0, 0, 17, 14, 0, 0, Math.PI * 2);
      ctx.fill();

      // Ears resting
      for (const dir of [-1, 1]) {
        ctx.fillStyle = coat.body;
        ctx.beginPath();
        ctx.moveTo(dir * 6, -9);
        ctx.lineTo(dir * 14, -22);
        ctx.lineTo(dir * 15, -6);
        ctx.closePath();
        ctx.fill();
      }

      // Peaceful closed eyes
      ctx.strokeStyle = coat.eye;
      ctx.lineWidth = 1.8;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(-6, 1, 3.6, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(6, 1, 3.6, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
      ctx.restore();
    }

    drawSeated(ctx, coat, pal, nowSec) {
      const breath = Math.sin(nowSec * 1.8) * 1.8;
      const happyFactor = Math.min(1, this.petHappy);
      const isPlayful = this.state === 'playful';
      const tailFreq = 1.45 + happyFactor * 2.2 + (isPlayful ? 2.6 : 0);
      const tailSwing = Math.sin(nowSec * tailFreq) * (16 + happyFactor * 9 + (isPlayful ? 10 : 0));
      const tailCurl = Math.cos(nowSec * tailFreq * 0.9) * 10;

      // Soft shadow on windowsill
      ctx.fillStyle = 'rgba(0,0,0,0.28)';
      ctx.beginPath();
      ctx.ellipse(-2, 7, 36, 7, 0, 0, Math.PI * 2);
      ctx.fill();

      // Lazy swaying tail hanging below sill
      ctx.save();
      ctx.strokeStyle = coat.body;
      ctx.lineWidth = 10.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(22, 0);
      ctx.bezierCurveTo(38, 12, 28 + tailSwing * 0.6, 36, 16 + tailSwing, 50 + tailCurl * 0.35);
      ctx.stroke();

      ctx.strokeStyle = pal.catRimCss;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(24, -1);
      ctx.bezierCurveTo(39, 11, 30 + tailSwing * 0.6, 35, 18 + tailSwing, 49 + tailCurl * 0.35);
      ctx.stroke();
      ctx.restore();

      // Seated torso
      ctx.fillStyle = coat.body;
      ctx.beginPath();
      ctx.moveTo(-29, 6);
      ctx.bezierCurveTo(-34, -22 - breath, -22, -52 - breath, -4, -54 - breath);
      ctx.bezierCurveTo(18, -54 - breath, 31, -24 - breath, 27, 6);
      ctx.closePath();
      ctx.fill();

      // Coat markings on torso
      if (coat.pattern === 'tuxedo') {
        ctx.fillStyle = coat.belly;
        ctx.beginPath();
        ctx.ellipse(-2, -16 - breath * 0.5, 11, 21, 0, 0, Math.PI * 2);
        ctx.fill();
      } else if (coat.pattern === 'tabby') {
        ctx.fillStyle = coat.belly;
        ctx.beginPath();
        ctx.ellipse(-2, -16 - breath * 0.5, 12, 20, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = coat.stripe;
        ctx.lineWidth = 2.6;
        ctx.lineCap = 'round';
        for (const oy of [-36, -24, -12]) {
          ctx.beginPath();
          ctx.moveTo(-25, oy - breath * 0.5);
          ctx.lineTo(-14, oy - 3 - breath * 0.5);
          ctx.moveTo(23, oy - breath * 0.5);
          ctx.lineTo(13, oy - 3 - breath * 0.5);
          ctx.stroke();
        }
      } else if (coat.pattern === 'calico') {
        ctx.fillStyle = coat.patchA;
        ctx.beginPath();
        ctx.ellipse(-16, -26 - breath * 0.6, 10, 14, 0.25, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = coat.patchB;
        ctx.beginPath();
        ctx.ellipse(15, -18 - breath * 0.4, 9, 13, -0.3, 0, Math.PI * 2);
        ctx.fill();
      }

      // Window rim highlight on back
      ctx.strokeStyle = pal.catRimCss;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-28, 3);
      ctx.bezierCurveTo(-32, -22 - breath, -21, -50 - breath, -5, -53 - breath);
      ctx.stroke();

      // Front paws (left paw reaches out to bat the firefly when playful!)
      const pawColor = coat.pattern === 'tuxedo' ? coat.belly : coat.body;
      ctx.fillStyle = pawColor;
      ctx.beginPath();
      ctx.ellipse(6, 5, 8.5, 5, 0, 0, Math.PI * 2);
      ctx.fill();

      if (this.pawReach > 0.08) {
        const batWave = Math.sin(nowSec * 9.5) * 6 * this.pawReach;
        const px = -10 + (this.pawTargetX + 10) * this.pawReach + batWave;
        const py = -10 + (this.pawTargetY - 22) * this.pawReach;
        ctx.strokeStyle = coat.body;
        ctx.lineWidth = 9;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-12, -28 - breath * 0.5);
        ctx.quadraticCurveTo(-18, -32, px, py);
        ctx.stroke();
        ctx.fillStyle = pawColor;
        ctx.beginPath();
        ctx.arc(px, py, 5.8, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = pawColor;
        ctx.beginPath();
        ctx.ellipse(-10, 5, 8.5, 5, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // Collar & bell
      ctx.strokeStyle = coat.collar;
      ctx.lineWidth = 3.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-15, -49 - breath * 0.7);
      ctx.quadraticCurveTo(-2, -43 - breath * 0.7, 11, -49 - breath * 0.7);
      ctx.stroke();

      ctx.fillStyle = coat.bell;
      ctx.beginPath();
      ctx.arc(-2, -43.5 - breath * 0.7, 3.6, 0, Math.PI * 2);
      ctx.fill();

      // Head
      ctx.save();
      ctx.translate(-3, -66 - breath * 0.85);
      const tilt = happyFactor * Math.sin(nowSec * 5.2) * 0.08 + this.lookX * 0.05;
      ctx.rotate(tilt);

      // Left ear
      ctx.save();
      ctx.translate(-14, -14);
      ctx.rotate(-this.earTwitch * 0.24 - (isPlayful ? 0.08 : 0));
      ctx.fillStyle = coat.pattern === 'calico' ? coat.patchA : coat.body;
      ctx.beginPath();
      ctx.moveTo(-8, 6);
      ctx.lineTo(-10, -18);
      ctx.lineTo(8, -4);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = coat.earInner;
      ctx.beginPath();
      ctx.moveTo(-5, 2);
      ctx.lineTo(-7, -11);
      ctx.lineTo(3, -3);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // Right ear
      ctx.save();
      ctx.translate(14, -14);
      ctx.rotate(isPlayful ? 0.08 : 0);
      ctx.fillStyle = coat.pattern === 'calico' ? coat.patchB : coat.body;
      ctx.beginPath();
      ctx.moveTo(8, 6);
      ctx.lineTo(10, -18);
      ctx.lineTo(-8, -4);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = coat.earInner;
      ctx.beginPath();
      ctx.moveTo(5, 2);
      ctx.lineTo(7, -11);
      ctx.lineTo(-3, -3);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // Head silhouette
      ctx.fillStyle = coat.body;
      ctx.beginPath();
      ctx.ellipse(0, 0, 22, 19, 0, 0, Math.PI * 2);
      ctx.fill();

      // Forehead tabby M stripes or calico ear patch
      if (coat.pattern === 'tabby') {
        ctx.strokeStyle = coat.stripe;
        ctx.lineWidth = 2;
        ctx.lineCap = 'round';
        for (const ox of [-5, 0, 5]) {
          ctx.beginPath();
          ctx.moveTo(ox, -15);
          ctx.lineTo(ox * 0.7, -9);
          ctx.stroke();
        }
      } else if (coat.pattern === 'calico') {
        ctx.fillStyle = coat.patchA;
        ctx.beginPath();
        ctx.arc(-11, -9, 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = coat.patchB;
        ctx.beginPath();
        ctx.arc(11, -10, 8, 0, Math.PI * 2);
        ctx.fill();
      } else if (coat.pattern === 'tuxedo') {
        ctx.fillStyle = coat.belly;
        ctx.beginPath();
        ctx.ellipse(0, 9, 10, 7, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // Rim highlight on head
      ctx.strokeStyle = pal.catRimCss;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(0, 0, 20.5, Math.PI * 0.72, Math.PI * 1.25);
      ctx.stroke();

      // Eyes
      const blinkClose = Math.sin(this.blinkProgress);
      const eyeY = -1;
      const leftEyeX = -8.5 + this.lookX * 1.8;
      const rightEyeX = 8.5 + this.lookX * 1.8;

      if (happyFactor > 0.15) {
        ctx.strokeStyle = coat.eye;
        ctx.lineWidth = 2.4;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(leftEyeX, eyeY + 2, 4.5, Math.PI * 1.15, Math.PI * 1.85);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(rightEyeX, eyeY + 2, 4.5, Math.PI * 1.15, Math.PI * 1.85);
        ctx.stroke();
      } else if (blinkClose > 0.65 && !isPlayful) {
        ctx.strokeStyle = coat.eye;
        ctx.lineWidth = 1.8;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(leftEyeX - 4, eyeY + 1);
        ctx.lineTo(leftEyeX + 4, eyeY + 1);
        ctx.moveTo(rightEyeX - 4, eyeY + 1);
        ctx.lineTo(rightEyeX + 4, eyeY + 1);
        ctx.stroke();
      } else {
        const eyeH = (isPlayful ? 4.9 : 4.2) * (1 - (isPlayful ? 0 : blinkClose * 0.75));
        ctx.fillStyle = coat.eye;
        ctx.beginPath();
        ctx.ellipse(leftEyeX, eyeY, isPlayful ? 4.7 : 4.2, eyeH, 0, 0, Math.PI * 2);
        ctx.ellipse(rightEyeX, eyeY, isPlayful ? 4.7 : 4.2, eyeH, 0, 0, Math.PI * 2);
        ctx.fill();

        // Dilated adorable pupils when chasing firefly!
        ctx.fillStyle = '#111218';
        const px = this.lookX * 1.25;
        const py = this.lookY * 0.95;
        const pw = isPlayful ? 3.2 : 1.6;
        const ph = isPlayful ? 3.5 : Math.max(1.2, eyeH * 0.78);
        ctx.beginPath();
        ctx.ellipse(leftEyeX + px, eyeY + py, pw, ph, 0, 0, Math.PI * 2);
        ctx.ellipse(rightEyeX + px, eyeY + py, pw, ph, 0, 0, Math.PI * 2);
        ctx.fill();

        // Sparkling eye catchlights
        ctx.fillStyle = 'rgba(255,255,255,0.9)';
        ctx.beginPath();
        ctx.arc(leftEyeX - 1.3, eyeY - 1.4, isPlayful ? 1.35 : 1.0, 0, Math.PI * 2);
        ctx.arc(rightEyeX - 1.3, eyeY - 1.4, isPlayful ? 1.35 : 1.0, 0, Math.PI * 2);
        ctx.fill();
      }

      // Nose & mouth
      ctx.fillStyle = coat.nose;
      ctx.beginPath();
      ctx.moveTo(-2, 4.5);
      ctx.lineTo(2, 4.5);
      ctx.lineTo(0, 6.8);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = 'rgba(212, 135, 144, 0.75)';
      ctx.lineWidth = 1.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(-2.4, 7.6, 2.3, 0, Math.PI * 0.85);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(2.4, 7.6, 2.3, Math.PI * 0.15, Math.PI);
      ctx.stroke();

      // Whiskers
      ctx.strokeStyle = coat.pattern === 'calico' ? 'rgba(90, 82, 78, 0.35)' : 'rgba(210, 218, 232, 0.38)';
      ctx.lineWidth = 1;
      for (const dir of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(dir * 13, 3);
        ctx.lineTo(dir * 27, 1);
        ctx.moveTo(dir * 13, 6);
        ctx.lineTo(dir * 26, 7.5);
        ctx.stroke();
      }

      ctx.restore();
    }
  }

  RD.CatCompanion = CatCompanion;
})();
