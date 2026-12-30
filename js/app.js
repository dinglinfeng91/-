(() => {
  const RD = window.RainyDash;

  const canvas = document.getElementById('scene');
  const ctx = canvas.getContext('2d');

  // Controls
  const audioBtn = document.getElementById('audioBtn');
  const audioIcon = document.getElementById('audioIcon');
  const audioLabel = document.getElementById('audioLabel');
  const moodButtons = Array.from(document.querySelectorAll('.mood-btn'));
  const rainSlider = document.getElementById('rainSlider');
  const coatBtn = document.getElementById('coatBtn');
  const fireflyBtn = document.getElementById('fireflyBtn');
  const lanternBtn = document.getElementById('lanternBtn');
  const mixerBtn = document.getElementById('mixerBtn');
  const scaleTag = document.getElementById('scaleTag');
  const toastEl = document.getElementById('toast');

  // Popovers
  const mixerPopover = document.getElementById('mixerPopover');
  const mixerClose = document.getElementById('mixerClose');
  const lanternPopover = document.getElementById('lanternPopover');
  const lanternClose = document.getElementById('lanternClose');
  const lanternForm = document.getElementById('lanternForm');
  const lanternInput = document.getElementById('lanternInput');
  const fogBtn = document.getElementById('fogBtn');

  // Mixer faders
  const mixWeather = document.getElementById('mixWeather');
  const mixKeys = document.getElementById('mixKeys');
  const mixVinyl = document.getElementById('mixVinyl');
  const mixWorld = document.getElementById('mixWorld');

  // Condensation offscreen canvas
  const mistCanvas = document.createElement('canvas');
  const mistCtx = mistCanvas.getContext('2d');

  const sound = new RD.SoundEngine();
  const world = new RD.WorldEntities();
  const cat = new RD.CatCompanion();

  let W = window.innerWidth;
  let H = window.innerHeight;
  let dpr = Math.min(window.devicePixelRatio || 1, 2);

  // Smooth mood transition state
  let fromMood = 'night';
  let currentMood = 'night';
  let moodTransition = 1;
  let rainIntensity = 0.52;

  const pointer = {
    down: false,
    x: -100,
    y: -100,
    lastX: -100,
    lastY: -100,
    moved: false
  };

  let toastTimer = null;
  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2200);
  }

  function getLayout() {
    const framePad = Math.max(10, Math.min(34, Math.min(W, H) * 0.036));
    const sillY = Math.round(H * 0.77);
    const glass = {
      x: framePad,
      y: framePad,
      w: W - framePad * 2,
      h: sillY - framePad
    };
    const compact = W < 620;
    const scale = Math.max(0.66, Math.min(1.55, Math.min(W / (compact ? 430 : 720), H / 440)));
    const hudBottom = hudEl ? Math.round(hudEl.getBoundingClientRect().bottom) : 0;
    const crossY = compact
      ? Math.max(hudBottom + 14, Math.round(glass.y + glass.h * 0.24))
      : Math.round(glass.y + glass.h * 0.34);

    return {
      framePad,
      sillY,
      glass,
      scale,
      crossY,
      chimes: {
        x: glass.x + (compact ? 24 : 48) * scale,
        y: compact ? crossY + 4 : glass.y + 4,
        spacing: (compact ? 19 : 23) * scale
      },
      lamp: {
        x: W * (compact ? 0.11 : 0.12),
        y: sillY + 4,
        scale: scale * 0.94
      },
      vinyl: {
        x: W * (compact ? 0.30 : 0.27),
        y: sillY + 5,
        scale: scale * 0.90
      },
      mug: {
        x: W * (compact ? 0.49 : 0.43),
        y: sillY + 3,
        scale: scale * 0.90
      },
      cat: {
        x: W * (compact ? 0.72 : 0.67),
        y: sillY + 5,
        scale
      },
      plant: {
        x: W * (compact ? 0.91 : 0.88),
        y: sillY + 3,
        scale: scale * 0.92
      }
    };
  }

  function initMist(alpha = 0.34) {
    mistCanvas.width = Math.max(1, Math.floor(W * 0.45));
    mistCanvas.height = Math.max(1, Math.floor(H * 0.45));
    mistCtx.clearRect(0, 0, mistCanvas.width, mistCanvas.height);
    mistCtx.fillStyle = `rgba(255,255,255,${alpha})`;
    mistCtx.fillRect(0, 0, mistCanvas.width, mistCanvas.height);
  }

  const hudEl = document.querySelector('.hud');
  function positionPopover(el) {
    if (!hudEl || !el) return;
    const rect = hudEl.getBoundingClientRect();
    el.style.top = `${Math.round(rect.bottom + 10)}px`;
  }

  function breatheFog() {
    mistCtx.fillStyle = 'rgba(255,255,255,0.42)';
    mistCtx.fillRect(0, 0, mistCanvas.width, mistCanvas.height);
    showToast('呵出一团温暖的雾气，可以在玻璃上画画啦');
  }

  function wipeMist(cx, cy, radius) {
    const sx = (cx / W) * mistCanvas.width;
    const sy = (cy / H) * mistCanvas.height;
    const sr = (radius / W) * mistCanvas.width;
    mistCtx.save();
    mistCtx.globalCompositeOperation = 'destination-out';
    const grad = mistCtx.createRadialGradient(sx, sy, sr * 0.15, sx, sy, sr);
    grad.addColorStop(0, 'rgba(0,0,0,0.85)');
    grad.addColorStop(0.65, 'rgba(0,0,0,0.45)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    mistCtx.fillStyle = grad;
    mistCtx.beginPath();
    mistCtx.arc(sx, sy, sr, 0, Math.PI * 2);
    mistCtx.fill();
    mistCtx.restore();
  }

  function resize() {
    const rect = canvas.getBoundingClientRect();
    const nextW = Math.round(rect.width || window.innerWidth || document.documentElement.clientWidth || 390);
    const nextH = Math.round(rect.height || window.innerHeight || document.documentElement.clientHeight || 680);
    if (nextW < 50 || nextH < 50) return;
    W = nextW;
    H = nextH;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    initMist();
    positionPopover(mixerPopover);
    positionPopover(lanternPopover);
  }

  function setMood(moodId) {
    if (!RD.MOODS[moodId] || moodId === currentMood) return;
    fromMood = currentMood;
    currentMood = moodId;
    moodTransition = 0;
    sound.setMood(moodId);
    document.documentElement.style.setProperty('--accent', RD.MOODS[moodId].accent);
    moodButtons.forEach((b) => b.classList.toggle('active', b.dataset.mood === moodId));
    scaleTag.textContent = sound.enabled ? RD.MOODS[moodId].scaleName : '静谧中';
  }

  function toggleAudio() {
    const on = sound.toggle();
    audioBtn.classList.toggle('active', on);
    audioBtn.setAttribute('aria-pressed', String(on));
    audioIcon.textContent = on ? '♫' : '♪';
    audioLabel.textContent = on ? '雨声中' : '开启声音';
    scaleTag.textContent = on ? RD.MOODS[currentMood].scaleName : '静谧中';
  }

  function toggleFirefly(force) {
    const next = typeof force === 'boolean' ? force : !world.firefly.active;
    world.firefly.active = next;
    fireflyBtn.classList.toggle('active', next);
    fireflyBtn.setAttribute('aria-pressed', String(next));
    if (next) {
      const layout = getLayout();
      world.firefly.x = world.firefly.tx = layout.cat.x - 95 * layout.scale;
      world.firefly.y = world.firefly.ty = layout.cat.y - 95 * layout.scale;
      showToast('移动鼠标/手指逗猫玩吧 ✦');
    }
  }

  // UI listeners
  audioBtn.addEventListener('click', toggleAudio);

  moodButtons.forEach((btn) => {
    btn.addEventListener('click', () => setMood(btn.dataset.mood));
  });

  rainSlider.addEventListener('input', () => {
    rainIntensity = Number(rainSlider.value) / 100;
    sound.setRainIntensity(rainIntensity);
  });

  coatBtn.addEventListener('click', () => {
    const coat = cat.nextCoat();
    coatBtn.textContent = `🐱 ${coat.label}`;
    sound.playLeafRustle();
  });

  fireflyBtn.addEventListener('click', () => toggleFirefly());

  mixerBtn.addEventListener('click', () => {
    lanternPopover.hidden = true;
    mixerPopover.hidden = !mixerPopover.hidden;
    if (!mixerPopover.hidden) positionPopover(mixerPopover);
  });
  mixerClose.addEventListener('click', () => { mixerPopover.hidden = true; });

  lanternBtn.addEventListener('click', () => {
    mixerPopover.hidden = true;
    lanternPopover.hidden = !lanternPopover.hidden;
    if (!lanternPopover.hidden) {
      positionPopover(lanternPopover);
      setTimeout(() => lanternInput.focus(), 40);
    }
  });
  lanternClose.addEventListener('click', () => { lanternPopover.hidden = true; });

  fogBtn.addEventListener('click', () => {
    breatheFog();
    mixerPopover.hidden = true;
  });

  lanternForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const val = lanternInput.value.trim();
    const layout = getLayout();
    world.releaseLantern(val || '今晚也要好好发呆', layout, sound);
    lanternInput.value = '';
    lanternPopover.hidden = true;
    showToast('纸灯飞进雨夜里去了 ✦');
  });

  mixWeather.addEventListener('input', () => sound.setLevel('weather', Number(mixWeather.value) / 100));
  mixKeys.addEventListener('input', () => sound.setLevel('keys', Number(mixKeys.value) / 100));
  mixVinyl.addEventListener('input', () => sound.setLevel('vinyl', Number(mixVinyl.value) / 100));
  mixWorld.addEventListener('input', () => sound.setLevel('world', Number(mixWorld.value) / 100));

  // Hit tests for interactive room objects
  function hitCircle(px, py, cx, cy, r) {
    return Math.hypot(px - cx, py - cy) <= r;
  }

  function hitLamp(px, py, layout) {
    return hitCircle(px, py, layout.lamp.x + 8 * layout.lamp.scale, layout.lamp.y - 32 * layout.lamp.scale, 34 * layout.lamp.scale);
  }

  function hitVinyl(px, py, layout) {
    return Math.abs(px - layout.vinyl.x) < 38 * layout.vinyl.scale && Math.abs(py - (layout.vinyl.y - 10 * layout.vinyl.scale)) < 24 * layout.vinyl.scale;
  }

  function hitMug(px, py, layout) {
    return Math.abs(px - layout.mug.x) < 25 * layout.mug.scale && Math.abs(py - (layout.mug.y - 14 * layout.mug.scale)) < 25 * layout.mug.scale;
  }

  function hitPlant(px, py, layout) {
    return Math.abs(px - layout.plant.x) < 26 * layout.plant.scale && Math.abs(py - (layout.plant.y - 24 * layout.plant.scale)) < 34 * layout.plant.scale;
  }

  function checkChimeBrush(px, py, vx, layout) {
    const s = layout.scale;
    for (const ch of world.chimes) {
      const tip = world.getChimeTip(ch, layout);
      if (Math.hypot(px - tip.tx, py - (tip.ty + 10 * s)) < 18 * s) {
        const impulse = Math.max(-4.5, Math.min(4.5, (vx || (Math.random() < 0.5 ? 2.8 : -2.8)) * 0.25));
        world.triggerChime(ch.index, impulse || 2.6, sound);
      }
    }
  }

  function inGlass(px, py, layout) {
    const g = layout.glass;
    return px > g.x && px < g.x + g.w && py > g.y && py < g.y + g.h;
  }

  canvas.addEventListener('pointerdown', (e) => {
    // Dismiss open popovers when interacting with room
    mixerPopover.hidden = true;
    lanternPopover.hidden = true;

    canvas.setPointerCapture(e.pointerId);
    const pt = { x: e.clientX, y: e.clientY };
    pointer.down = true;
    pointer.x = pointer.lastX = pt.x;
    pointer.y = pointer.lastY = pt.y;
    pointer.moved = false;

    const layout = getLayout();

    if (world.firefly.active) {
      world.firefly.tx = pt.x;
      world.firefly.ty = pt.y;
    }

    if (cat.hitTest(pt.x, pt.y, layout)) {
      cat.pet(world, layout, sound);
      return;
    }

    if (hitLamp(pt.x, pt.y, layout)) {
      world.lampOn = !world.lampOn;
      world.lampPull = 1;
      sound.playLampClick(world.lampOn);
      showToast(world.lampOn ? '暖黄台灯亮起来了' : '关掉台灯，窗外夜景更清楚了');
      return;
    }

    if (hitVinyl(pt.x, pt.y, layout)) {
      if (e.shiftKey) {
        world.vinylSpinning = !world.vinylSpinning;
        sound.setVinylSpinning(world.vinylSpinning);
        showToast(world.vinylSpinning ? '黑胶唱片继续旋转 ♫' : '黑胶唱针抬起，只听窗外雨声');
      } else if (!world.vinylSpinning) {
        world.vinylSpinning = true;
        sound.setVinylSpinning(true);
        showToast('黑胶唱片重新开始旋转 ♫');
      } else {
        sound.nextProgression();
        world.spawnParticles(layout.vinyl.x, layout.vinyl.y - 26 * layout.vinyl.scale, ['♫', '✦']);
        showToast('换了一段新的和弦进行（Shift+点唱片可启停）');
      }
      return;
    }

    if (hitMug(pt.x, pt.y, layout)) {
      world.spawnSteamBurst(layout.mug.x, layout.mug.y, layout.mug.scale, 8);
      world.spawnParticles(layout.mug.x, layout.mug.y - 34 * layout.mug.scale, ['✦']);
      sound.playCeramicClink();
      return;
    }

    if (hitPlant(pt.x, pt.y, layout)) {
      world.nudgePlant(sound);
      world.spawnParticles(layout.plant.x, layout.plant.y - 38 * layout.plant.scale, ['·', '✦'], '#9de0be');
      return;
    }

    checkChimeBrush(pt.x, pt.y, 12, layout);

    if (inGlass(pt.x, pt.y, layout)) {
      // Clicking near the distant viaduct summons the night train!
      const bridgeY = layout.glass.y + layout.glass.h * 0.79;
      if (Math.abs(pt.y - bridgeY) < 16 && !world.train.active) {
        world.launchTrain(sound);
        showToast('远处的高架桥驶来一班晚班电车');
      }
      wipeMist(pt.x, pt.y, 26);
    }
  });

  canvas.addEventListener('pointermove', (e) => {
    const pt = { x: e.clientX, y: e.clientY };
    const layout = getLayout();
    const dx = pt.x - pointer.lastX;
    const dy = pt.y - pointer.lastY;
    const dist = Math.hypot(dx, dy);

    pointer.x = pt.x;
    pointer.y = pt.y;

    if (world.firefly.active) {
      world.firefly.tx = pt.x;
      world.firefly.ty = pt.y;
    }

    // Gently brushing wind chimes even without dragging!
    if (dist > 2) {
      checkChimeBrush(pt.x, pt.y, dx, layout);
    }

    if (pointer.down && dist > 3) {
      pointer.moved = true;
      if (inGlass(pt.x, pt.y, layout) && !cat.hitTest(pt.x, pt.y, layout)) {
        const steps = Math.max(1, Math.ceil(dist / 9));
        for (let s = 1; s <= steps; s++) {
          wipeMist(
            pointer.lastX + ((pt.x - pointer.lastX) * s) / steps,
            pointer.lastY + ((pt.y - pointer.lastY) * s) / steps,
            25
          );
        }
      }
      pointer.lastX = pt.x;
      pointer.lastY = pt.y;
    }
  });

  canvas.addEventListener('pointerup', (e) => {
    const pt = { x: e.clientX, y: e.clientY };
    const layout = getLayout();
    if (
      pointer.down &&
      !pointer.moved &&
      !cat.hitTest(pt.x, pt.y, layout) &&
      !hitLamp(pt.x, pt.y, layout) &&
      !hitVinyl(pt.x, pt.y, layout) &&
      !hitMug(pt.x, pt.y, layout) &&
      !hitPlant(pt.x, pt.y, layout) &&
      inGlass(pt.x, pt.y, layout)
    ) {
      world.glassDrops.push({
        x: pt.x,
        y: pt.y,
        r: 3.6 + Math.random() * 1.5,
        vy: 30 + Math.random() * 22,
        wobble: Math.random() * Math.PI * 2,
        static: false
      });
      sound.playWaterDrop((pt.x - layout.glass.x) / layout.glass.w);
    }
    pointer.down = false;
  });

  canvas.addEventListener('pointercancel', () => {
    pointer.down = false;
  });

  // Playable keyboard Rhodes keys & cozy shortcuts
  const KEY_SCALE = ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l'];
  window.addEventListener('keydown', (e) => {
    if (document.activeElement === lanternInput) return;
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const key = e.key.toLowerCase();
    const layout = getLayout();

    if (key >= '1' && key <= '5') {
      const idx = Number(key) - 1;
      world.triggerChime(idx, (idx % 2 === 0 ? 1 : -1) * 3.4, sound);
      return;
    }

    const scaleIdx = KEY_SCALE.indexOf(key);
    if (scaleIdx !== -1) {
      if (!sound.enabled) toggleAudio();
      sound.playScaleDegree(scaleIdx);
      const sx = layout.glass.x + ((scaleIdx + 0.5) / KEY_SCALE.length) * layout.glass.w;
      const sy = layout.glass.y + layout.glass.h * 0.45;
      world.spawnParticles(sx, sy, ['♪'], RD.MOODS[currentMood].accent);
      return;
    }

    if (key === ' ') {
      e.preventDefault();
      toggleAudio();
    } else if (key === 'n') {
      e.preventDefault();
      lanternPopover.hidden = false;
      mixerPopover.hidden = true;
      setTimeout(() => lanternInput.focus(), 30);
    } else if (key === 'm') {
      breatheFog();
    } else if (key === 't') {
      world.launchTrain(sound);
    } else if (key === 'c') {
      const coat = cat.nextCoat();
      coatBtn.textContent = `🐱 ${coat.label}`;
    } else if (key === 'e') {
      toggleFirefly();
    }
  });

  // Main render loop
  let lastTime = performance.now();
  let mistRegenAccum = 0;

  function drawWindowFrameAndDesk(layout, pal) {
    const { glass, sillY, crossY } = layout;

    // Mullions
    const midX = Math.round(glass.x + glass.w * 0.52);

    ctx.fillStyle = pal.frameMid;
    ctx.fillRect(midX - 6, glass.y, 12, glass.h);
    ctx.fillRect(glass.x, crossY - 5, glass.w, 10);
    ctx.fillStyle = pal.frameLight;
    ctx.fillRect(midX - 6, glass.y, 2, glass.h);
    ctx.fillRect(glass.x, crossY - 5, glass.w, 2);

    // Outer frame border
    ctx.fillStyle = pal.frameDark;
    ctx.fillRect(0, 0, W, glass.y);
    ctx.fillRect(0, 0, glass.x, sillY);
    ctx.fillRect(W - glass.x, 0, glass.x, sillY);

    ctx.strokeStyle = pal.frameLight;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(glass.x - 0.5, glass.y - 0.5, glass.w + 1, glass.h + 1);

    // Wooden windowsill & indoor desk depth
    const sillGrad = ctx.createLinearGradient(0, sillY, 0, sillY + 26);
    sillGrad.addColorStop(0, pal.sillTop);
    sillGrad.addColorStop(1, pal.frameMid);
    ctx.fillStyle = sillGrad;
    ctx.fillRect(0, sillY, W, 24);

    ctx.fillStyle = pal.sillFront;
    ctx.fillRect(0, sillY + 24, W, 14);

    ctx.fillStyle = pal.deskSurface;
    ctx.fillRect(0, sillY + 38, W, H - (sillY + 38));

    // Rim highlight on top edge of windowsill
    ctx.fillStyle = pal.frameLight;
    ctx.fillRect(0, sillY, W, 2);

    // If lamp is off, cast a gentle atmospheric dim veil over the indoor wall/sill
    if (!world.lampOn) {
      ctx.fillStyle = 'rgba(4, 7, 16, 0.36)';
      ctx.fillRect(0, sillY, W, H - sillY);
    }
  }

  function loop(nowMs) {
    const rect = canvas.getBoundingClientRect();
    const curW = Math.round(rect.width || window.innerWidth || 0);
    const curH = Math.round(rect.height || window.innerHeight || 0);
    if (curW >= 50 && curH >= 50 && (Math.abs(curW - W) > 2 || Math.abs(curH - H) > 2 || canvas.width === 0)) {
      resize();
    }

    const dt = Math.min(0.05, (nowMs - lastTime) / 1000);
    lastTime = nowMs;
    const nowSec = nowMs / 1000;

    if (moodTransition < 1) {
      moodTransition = Math.min(1, moodTransition + dt * 0.9);
    }
    const pal = RD.blendMoods(fromMood, currentMood, moodTransition);
    const layout = getLayout();

    // Slowly regenerate condensation mist
    mistRegenAccum += dt;
    if (mistRegenAccum > 0.16) {
      mistRegenAccum = 0;
      mistCtx.fillStyle = `rgba(255,255,255,${0.007 + rainIntensity * 0.005})`;
      mistCtx.fillRect(0, 0, mistCanvas.width, mistCanvas.height);
    }

    world.update(dt, nowSec, W, H, layout, pal, rainIntensity, wipeMist, sound);
    cat.update(dt, nowSec, layout, pointer, world);

    // Render scene
    ctx.clearRect(0, 0, W, H);
    world.drawExterior(ctx, nowSec, W, H, layout, pal, rainIntensity, mistCanvas);
    drawWindowFrameAndDesk(layout, pal);
    world.drawChimes(ctx, layout, pal);
    world.drawLamp(ctx, layout, pal);
    world.drawVinyl(ctx, layout);
    world.drawMug(ctx, layout, pal);
    world.drawPlant(ctx, layout, pal, nowSec);
    cat.draw(ctx, layout, pal, nowSec, W);
    world.drawOverlays(ctx, pal, cat.getCoat().eye);

    requestAnimationFrame(loop);
  }

  // Boot
  resize();
  world.seed(W, H);
  window.addEventListener('resize', resize);
  if (typeof ResizeObserver !== 'undefined') {
    const ro = new ResizeObserver(() => resize());
    ro.observe(canvas);
  }
  setTimeout(resize, 120);
  requestAnimationFrame(loop);
})();
