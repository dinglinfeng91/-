(() => {
  const RD = (window.RainyDash = window.RainyDash || {});

  function hexToRgb(hex) {
    const h = hex.replace('#', '');
    const n = parseInt(h.length === 3 ? h.split('').map((c) => c + c).join('') : h, 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }

  function lerpColor(hexA, hexB, t) {
    const a = hexToRgb(hexA);
    const b = hexToRgb(hexB);
    const r = Math.round(a[0] + (b[0] - a[0]) * t);
    const g = Math.round(a[1] + (b[1] - a[1]) * t);
    const bl = Math.round(a[2] + (b[2] - a[2]) * t);
    return `rgb(${r}, ${g}, ${bl})`;
  }

  function lerpRgba(rgbaA, rgbaB, t) {
    const r = Math.round(rgbaA[0] + (rgbaB[0] - rgbaA[0]) * t);
    const g = Math.round(rgbaA[1] + (rgbaB[1] - rgbaA[1]) * t);
    const b = Math.round(rgbaA[2] + (rgbaB[2] - rgbaA[2]) * t);
    const a = +(rgbaA[3] + (rgbaB[3] - rgbaA[3]) * t).toFixed(3);
    return `rgba(${r}, ${g}, ${b}, ${a})`;
  }

  const MOODS = {
    night: {
      id: 'night',
      label: '夜雨',
      weatherType: 'rain',
      skyTop: '#090e21',
      skyMid: '#131d3d',
      skyBot: '#25315b',
      moon: '#fff3d4',
      moonGlow: [255, 232, 180, 0.24],
      moonAlpha: 0.94,
      starsAlpha: 0.45,
      farBuilding: '#0c1328',
      midBuilding: '#0a0f22',
      nearBuilding: '#070b1a',
      bridgeColor: '#050814',
      trainBody: '#151c33',
      trainWindow: '#ffd884',
      windowLights: ['#ffd27d', '#ffad70', '#8be4ff', '#ffe9a8', '#c6b6ff'],
      windowLightAlpha: 0.78,
      bokeh: [
        [255, 198, 122, 0.28],
        [130, 196, 255, 0.24],
        [255, 145, 168, 0.21]
      ],
      rainFar: [175, 206, 255, 0.16],
      rainNear: [208, 228, 255, 0.36],
      mistAlpha: 0.22,
      frameDark: '#191418',
      frameMid: '#292126',
      frameLight: '#41353a',
      sillTop: '#3c2d2c',
      sillFront: '#201718',
      deskSurface: '#181214',
      lampGlow: [255, 194, 118, 0.24],
      catRim: [165, 198, 255, 0.36],
      chimeGlass: [200, 226, 255, 0.38],
      chimeHighlight: [255, 250, 240, 0.85],
      mugBody: '#d9cfc5',
      mugShade: '#b3a598',
      steam: [245, 242, 238, 0.34],
      plantPot: '#8c5340',
      plantLeaf: '#3b6656',
      plantLeafLight: '#4e826d',
      bubbleBg: 'rgba(14, 20, 40, 0.88)',
      bubbleBorder: 'rgba(190, 212, 255, 0.34)',
      bubbleText: '#f2f5ff',
      accent: '#f3c46b',
      scaleName: 'Dm9 · 夜雨',
      scale: [293.66, 329.63, 349.23, 440.0, 523.25, 587.33, 659.25, 783.99, 880.0],
      chords: [
        [146.83, 220.0, 261.63, 329.63, 349.23],
        [116.54, 174.61, 220.0, 261.63, 329.63],
        [130.81, 196.0, 246.94, 293.66, 329.63],
        [110.0, 164.81, 220.0, 261.63, 329.63]
      ]
    },
    dusk: {
      id: 'dusk',
      label: '暮云',
      weatherType: 'rain',
      skyTop: '#241b44',
      skyMid: '#763e60',
      skyBot: '#e5906d',
      moon: '#ffe6bd',
      moonGlow: [255, 192, 138, 0.34],
      moonAlpha: 0.9,
      starsAlpha: 0.16,
      farBuilding: '#3d2747',
      midBuilding: '#2d1c3a',
      nearBuilding: '#21142d',
      bridgeColor: '#190f24',
      trainBody: '#2b1b36',
      trainWindow: '#ffe7a0',
      windowLights: ['#ffe3a1', '#ffb873', '#ffd0d8', '#fff0c4', '#ffca99'],
      windowLightAlpha: 0.72,
      bokeh: [
        [255, 200, 130, 0.3],
        [255, 150, 165, 0.25],
        [196, 172, 255, 0.22]
      ],
      rainFar: [255, 224, 206, 0.18],
      rainNear: [255, 236, 220, 0.38],
      mistAlpha: 0.19,
      frameDark: '#261a1b',
      frameMid: '#3d2b2a',
      frameLight: '#5a413d',
      sillTop: '#563b34',
      sillFront: '#2e1e1c',
      deskSurface: '#211616',
      lampGlow: [255, 186, 118, 0.26],
      catRim: [255, 196, 156, 0.42],
      chimeGlass: [255, 226, 208, 0.4],
      chimeHighlight: [255, 248, 236, 0.88],
      mugBody: '#ece0d4',
      mugShade: '#cbb9a8',
      steam: [255, 245, 235, 0.38],
      plantPot: '#a85f46',
      plantLeaf: '#486e5c',
      plantLeafLight: '#608c75',
      bubbleBg: 'rgba(42, 24, 48, 0.88)',
      bubbleBorder: 'rgba(255, 208, 178, 0.38)',
      bubbleText: '#fff5ec',
      accent: '#ffb982',
      scaleName: 'Fmaj9 · 暮云',
      scale: [349.23, 392.0, 440.0, 523.25, 587.33, 659.25, 783.99, 880.0, 1046.5],
      chords: [
        [174.61, 220.0, 261.63, 329.63, 392.0],
        [146.83, 220.0, 261.63, 329.63, 349.23],
        [196.0, 246.94, 293.66, 349.23, 440.0],
        [130.81, 196.0, 246.94, 293.66, 329.63]
      ]
    },
    mist: {
      id: 'mist',
      label: '晨雾',
      weatherType: 'rain',
      skyTop: '#87a2b6',
      skyMid: '#b5cad5',
      skyBot: '#e1eae8',
      moon: '#fffdf5',
      moonGlow: [255, 253, 240, 0.46],
      moonAlpha: 0.62,
      starsAlpha: 0.0,
      farBuilding: '#8ea3b1',
      midBuilding: '#7a909f',
      nearBuilding: '#657b8a',
      bridgeColor: '#546876',
      trainBody: '#4d606d',
      trainWindow: '#fff6d8',
      windowLights: ['#fff6d6', '#ffffff', '#e6f4f1', '#ffe8be', '#f2faf7'],
      windowLightAlpha: 0.42,
      bokeh: [
        [255, 252, 238, 0.36],
        [182, 222, 230, 0.3],
        [255, 224, 186, 0.24]
      ],
      rainFar: [255, 255, 255, 0.28],
      rainNear: [245, 252, 255, 0.52],
      mistAlpha: 0.32,
      frameDark: '#5b4b41',
      frameMid: '#786355',
      frameLight: '#9c8372',
      sillTop: '#9e8470',
      sillFront: '#6e5848',
      deskSurface: '#544338',
      lampGlow: [255, 242, 206, 0.24],
      catRim: [240, 250, 255, 0.52],
      chimeGlass: [232, 246, 250, 0.52],
      chimeHighlight: [255, 255, 255, 0.92],
      mugBody: '#f7f3ee',
      mugShade: '#dad0c5',
      steam: [255, 255, 255, 0.52],
      plantPot: '#ba7359',
      plantLeaf: '#528068',
      plantLeafLight: '#6fa387',
      bubbleBg: 'rgba(255, 255, 255, 0.92)',
      bubbleBorder: 'rgba(104, 126, 141, 0.30)',
      bubbleText: '#23303a',
      accent: '#78cbb5',
      scaleName: 'Gmaj9 · 晨雾',
      scale: [392.0, 440.0, 493.88, 587.33, 659.25, 783.99, 880.0, 987.77, 1174.66],
      chords: [
        [196.0, 246.94, 293.66, 369.99, 440.0],
        [164.81, 246.94, 293.66, 369.99, 392.0],
        [130.81, 196.0, 246.94, 293.66, 329.63],
        [146.83, 220.0, 261.63, 329.63, 392.0]
      ]
    },
    snow: {
      id: 'snow',
      label: '初雪',
      weatherType: 'snow',
      skyTop: '#0b1829',
      skyMid: '#16314a',
      skyBot: '#315472',
      moon: '#f2f9ff',
      moonGlow: [178, 232, 255, 0.28],
      moonAlpha: 0.96,
      starsAlpha: 0.65,
      farBuilding: '#14263b',
      midBuilding: '#102033',
      nearBuilding: '#0b1726',
      bridgeColor: '#08121f',
      trainBody: '#17283d',
      trainWindow: '#ffdfa0',
      windowLights: ['#ffe3a6', '#c9f1ff', '#fff5dc', '#a9e2ff', '#ffd5b8'],
      windowLightAlpha: 0.82,
      bokeh: [
        [184, 234, 255, 0.3],
        [255, 220, 166, 0.26],
        [165, 245, 225, 0.22]
      ],
      rainFar: [224, 242, 255, 0.45],
      rainNear: [248, 252, 255, 0.82],
      mistAlpha: 0.28,
      frameDark: '#1b2029',
      frameMid: '#2a323f',
      frameLight: '#455164',
      sillTop: '#3e373a',
      sillFront: '#221f24',
      deskSurface: '#18171c',
      lampGlow: [255, 204, 138, 0.28],
      catRim: [195, 232, 255, 0.45],
      chimeGlass: [216, 244, 255, 0.48],
      chimeHighlight: [255, 255, 255, 0.95],
      mugBody: '#ece6df',
      mugShade: '#c6bcb2',
      steam: [245, 252, 255, 0.44],
      plantPot: '#965c4b',
      plantLeaf: '#3f6d63',
      plantLeafLight: '#598f82',
      bubbleBg: 'rgba(13, 28, 46, 0.88)',
      bubbleBorder: 'rgba(182, 230, 255, 0.38)',
      bubbleText: '#eff9ff',
      accent: '#9bd8ff',
      scaleName: 'Cmaj9 · 初雪',
      scale: [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25, 783.99],
      chords: [
        [130.81, 196.0, 246.94, 293.66, 329.63],
        [174.61, 220.0, 261.63, 329.63, 392.0],
        [164.81, 246.94, 293.66, 329.63, 392.0],
        [146.83, 220.0, 261.63, 329.63, 392.0]
      ]
    }
  };

  const CAT_COATS = {
    black: {
      id: 'black',
      label: '小黑猫',
      body: '#14141d',
      belly: '#1b1b26',
      earInner: '#4e3743',
      eye: '#ffd26b',
      nose: '#d48790',
      collar: '#d96b6b',
      bell: '#f5cb69',
      pattern: 'solid'
    },
    ginger: {
      id: 'ginger',
      label: '小橘猫',
      body: '#cf7d42',
      belly: '#e9be8d',
      stripe: '#9e5321',
      earInner: '#e09a8e',
      eye: '#87c979',
      nose: '#e08982',
      collar: '#4d8b7a',
      bell: '#f7d56e',
      pattern: 'tabby'
    },
    calico: {
      id: 'calico',
      label: '三花猫',
      body: '#efeae2',
      belly: '#f7f4ee',
      patchA: '#d47c42',
      patchB: '#282630',
      earInner: '#e2a3a5',
      eye: '#e5b24e',
      nose: '#df949b',
      collar: '#d9707c',
      bell: '#f5d068',
      pattern: 'calico'
    },
    tuxedo: {
      id: 'tuxedo',
      label: '奶牛猫',
      body: '#1a1c24',
      belly: '#eef1f5',
      earInner: '#6b4d57',
      eye: '#7fd1c2',
      nose: '#e298a1',
      collar: '#e06d53',
      bell: '#f7d470',
      pattern: 'tuxedo'
    },
    russian: {
      id: 'russian',
      label: '蓝猫',
      body: '#5b6678',
      belly: '#7c889b',
      earInner: '#8a737f',
      eye: '#f2c864',
      nose: '#555b66',
      collar: '#c9886b',
      bell: '#f5d784',
      pattern: 'solid'
    }
  };

  function blendMoods(fromId, toId, t) {
    const a = MOODS[fromId] || MOODS.night;
    const b = MOODS[toId] || MOODS.night;
    const k = Math.max(0, Math.min(1, t));
    if (k >= 1) {
      return {
        ...b,
        moonGlowCss: `rgba(${b.moonGlow.join(',')})`,
        bokehCss: b.bokeh.map((c) => `rgba(${c.join(',')})`),
        rainFarCss: `rgba(${b.rainFar.join(',')})`,
        rainNearCss: `rgba(${b.rainNear.join(',')})`,
        lampGlowCss: `rgba(${b.lampGlow.join(',')})`,
        catRimCss: `rgba(${b.catRim.join(',')})`,
        chimeGlassCss: `rgba(${b.chimeGlass.join(',')})`,
        chimeHighlightCss: `rgba(${b.chimeHighlight.join(',')})`,
        steamCss: `rgba(${b.steam.join(',')})`
      };
    }

    const mix = (key) => lerpColor(a[key], b[key], k);
    return {
      ...b,
      skyTop: mix('skyTop'),
      skyMid: mix('skyMid'),
      skyBot: mix('skyBot'),
      moon: mix('moon'),
      moonGlowCss: lerpRgba(a.moonGlow, b.moonGlow, k),
      moonAlpha: a.moonAlpha + (b.moonAlpha - a.moonAlpha) * k,
      starsAlpha: a.starsAlpha + (b.starsAlpha - a.starsAlpha) * k,
      farBuilding: mix('farBuilding'),
      midBuilding: mix('midBuilding'),
      nearBuilding: mix('nearBuilding'),
      bridgeColor: mix('bridgeColor'),
      trainBody: mix('trainBody'),
      trainWindow: mix('trainWindow'),
      windowLightAlpha: a.windowLightAlpha + (b.windowLightAlpha - a.windowLightAlpha) * k,
      bokehCss: b.bokeh.map((c, i) => lerpRgba(a.bokeh[i], c, k)),
      rainFarCss: lerpRgba(a.rainFar, b.rainFar, k),
      rainNearCss: lerpRgba(a.rainNear, b.rainNear, k),
      mistAlpha: a.mistAlpha + (b.mistAlpha - a.mistAlpha) * k,
      frameDark: mix('frameDark'),
      frameMid: mix('frameMid'),
      frameLight: mix('frameLight'),
      sillTop: mix('sillTop'),
      sillFront: mix('sillFront'),
      deskSurface: mix('deskSurface'),
      lampGlowCss: lerpRgba(a.lampGlow, b.lampGlow, k),
      catRimCss: lerpRgba(a.catRim, b.catRim, k),
      chimeGlassCss: lerpRgba(a.chimeGlass, b.chimeGlass, k),
      chimeHighlightCss: lerpRgba(a.chimeHighlight, b.chimeHighlight, k),
      mugBody: mix('mugBody'),
      mugShade: mix('mugShade'),
      steamCss: lerpRgba(a.steam, b.steam, k),
      plantPot: mix('plantPot'),
      plantLeaf: mix('plantLeaf'),
      plantLeafLight: mix('plantLeafLight')
    };
  }

  RD.MOODS = MOODS;
  RD.CAT_COATS = CAT_COATS;
  RD.blendMoods = blendMoods;
})();
