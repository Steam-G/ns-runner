import * as THREE from 'three';

/**
 * Draws crisp low-res pixel art onto (w x h), then upscales 4x onto an offscreen canvas
 * with nearest-neighbor sampling and configures LinearFilter on the Three.js texture.
 * Preserves sharp pixel-art texel blocks while eliminating 1px sub-pixel shimmer during motion!
 */
function createPixelCanvas(w, h, drawFn, repeatX = false) {
  const lowCanvas = document.createElement('canvas');
  lowCanvas.width = w;
  lowCanvas.height = h;
  const lowCtx = lowCanvas.getContext('2d');
  lowCtx.imageSmoothingEnabled = false;
  drawFn(lowCtx, w, h);

  const scale = 4;
  const hiCanvas = document.createElement('canvas');
  hiCanvas.width = w * scale;
  hiCanvas.height = h * scale;
  const hiCtx = hiCanvas.getContext('2d');
  hiCtx.imageSmoothingEnabled = false;
  if (typeof hiCtx.drawImage === 'function') {
    hiCtx.drawImage(lowCanvas, 0, 0, w * scale, h * scale);
  }

  const tex = new THREE.CanvasTexture(hiCanvas);
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearFilter;
  tex.generateMipmaps = false;
  tex.colorSpace = THREE.SRGBColorSpace;
  if (repeatX) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
  }
  tex.needsUpdate = true;
  return tex;
}

// Deterministic pseudo-random helper for crisp procedural pixel art
function mulberry32(seed) {
  let a = seed >>> 0;
  return function rand() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function drawLeafCluster(ctx, cx, cy, rx, ry, colors, rng) {
  for (let i = 0; i < colors.length; i++) {
    ctx.fillStyle = colors[i];
    const scale = 1 - i * 0.22;
    const ox = i * -1.2;
    const oy = i * -1.4;
    const w = Math.max(2, Math.round(rx * scale));
    const h = Math.max(2, Math.round(ry * scale));
    for (let py = -h; py <= h; py++) {
      for (let px = -w; px <= w; px++) {
        const d = (px * px) / (w * w) + (py * py) / (h * h);
        if (d <= 0.92 + (rng() - 0.5) * 0.38) {
          ctx.fillRect(Math.round(cx + ox + px), Math.round(cy + oy + py), 1, 1);
        }
      }
    }
  }
}

function buildForestTextures() {
  const rng = mulberry32(1337);

  // 1. Far silhouette forest + misty hills (repeating 256x128 pixel strip)
  const farSilTex = createPixelCanvas(256, 128, (ctx, w, h) => {
    const hills = [
      { x: 42, w: 68, h: 48 },
      { x: 176, w: 76, h: 54 },
    ];
    for (const c of hills) {
      for (let y = h - c.h; y < h; y++) {
        const t = (y - (h - c.h)) / c.h;
        const halfW = Math.round((c.w * 0.5) * Math.pow(Math.sin(Math.min(1, t * 1.15) * Math.PI * 0.5), 0.65));
        ctx.fillStyle = '#4e6c86';
        ctx.fillRect(c.x - halfW, y, halfW * 2, 1);
      }
    }

    const trunks = [16, 62, 108, 152, 198, 240];
    for (const tx of trunks) {
      const tw = 10 + Math.floor(rng() * 7);
      ctx.fillStyle = '#476580';
      ctx.fillRect(tx - Math.floor(tw / 2), 0, tw, h);
      ctx.fillStyle = '#567692';
      ctx.fillRect(tx - Math.floor(tw / 2) + 2, 0, Math.max(2, Math.floor(tw * 0.45)), h);
    }

    for (let x = 0; x < w; x += 12) {
      const bh = 18 + Math.floor(rng() * 14);
      drawLeafCluster(ctx, x + 6, h - bh * 0.4, 10, bh * 0.6, ['#3a5670', '#4b6b88'], rng);
    }
  }, true);

  // 2. Mid-forest trunks & dense foliage wall (repeating 256x144)
  const midForestTex = createPixelCanvas(256, 144, (ctx, w, h) => {
    const trunks = [28, 92, 158, 222];
    for (const tx of trunks) {
      for (let y = 0; y < h; y++) {
        const flare = y > h - 26 ? Math.pow((y - (h - 26)) / 26, 1.8) * 9 : 0;
        const halfW = Math.round(8 + flare + Math.sin(y * 0.08 + tx) * 1.1);
        ctx.fillStyle = '#264459';
        ctx.fillRect(tx - halfW, y, halfW * 2, 1);
        ctx.fillStyle = '#365e78';
        ctx.fillRect(tx - halfW + 2, y, Math.max(3, Math.round(halfW * 0.78)), 1);
      }
      drawLeafCluster(ctx, tx, 18, 34, 22, ['#1d394d', '#2b536b', '#3b6c85'], rng);
    }

    for (let x = 0; x < w; x += 14) {
      drawLeafCluster(ctx, x + 7, h - 14, 12, 15, ['#1a3c48', '#275963', '#367372'], rng);
    }
  }, true);

  // 3A. Hero Giant Gnarled Oak Tree (softened bark grain for smooth anti-shimmer motion)
  const heroOakTex = createPixelCanvas(128, 160, (ctx, w, h) => {
    const cx = 64;
    for (let y = 26; y < h; y++) {
      const rootFlare = y > 122 ? Math.pow((y - 122) / 38, 1.85) * 22 : 0;
      const crownFlare = y < 56 ? Math.pow((56 - y) / 30, 1.5) * 14 : 0;
      const curve = Math.sin(y * 0.05) * 2.2;
      const halfW = Math.round(13 + rootFlare + crownFlare);
      const x0 = Math.round(cx + curve - halfW);
      const totalW = halfW * 2;

      ctx.fillStyle = '#341c10';
      ctx.fillRect(x0, y, totalW, 1);
      ctx.fillStyle = '#542f1a';
      ctx.fillRect(x0 + 1, y, Math.max(1, totalW - 3), 1);
      ctx.fillStyle = '#784421';
      ctx.fillRect(x0 + 2, y, Math.max(1, Math.round(totalW * 0.62)), 1);
      ctx.fillStyle = '#9c5f34';
      ctx.fillRect(x0 + 3, y, Math.max(1, Math.round(totalW * 0.3)), 1);

      // Soft warm bark crevices (#5c3419 instead of harsh 1px black lines)
      for (let b = 7; b < totalW - 6; b += 7) {
        if ((y + b * 3) % 14 < 8) {
          ctx.fillStyle = '#5c3419';
          ctx.fillRect(x0 + b, y, 2, 1);
        }
      }
    }

    for (let s = 0; s < 22; s++) {
      const bx = cx - 12 - s;
      const by = 82 - Math.floor(s * 0.65);
      ctx.fillStyle = '#402212';
      ctx.fillRect(bx, by, 4, 5);
      ctx.fillStyle = '#854e29';
      ctx.fillRect(bx, by, 3, 3);
    }
    drawLeafCluster(ctx, cx - 34, 66, 15, 10, ['#1e2436', '#28593a', '#57a646', '#8fd654'], rng);

    drawLeafCluster(ctx, cx - 22, 26, 34, 24, ['#1f1d30', '#254d38', '#488f3e', '#86cc4e'], rng);
    drawLeafCluster(ctx, cx + 22, 28, 34, 23, ['#1f1d30', '#234734', '#43853b', '#7ac246'], rng);
    drawLeafCluster(ctx, cx, 18, 40, 22, ['#1b192b', '#2a593e', '#56a345', '#95d957'], rng);

    drawLeafCluster(ctx, cx - 24, 155, 9, 5, ['#1c452d', '#3e8a47', '#72c752'], rng);
    drawLeafCluster(ctx, cx + 20, 156, 8, 4, ['#1c452d', '#3e8a47'], rng);
  });

  // 3B. Hero Pale Silver-Birch / Spirit Tree
  const heroBirchTex = createPixelCanvas(128, 160, (ctx, w, h) => {
    const cx = 64;
    for (let y = 26; y < h; y++) {
      const rootFlare = y > 120 ? Math.pow((y - 120) / 40, 1.85) * 20 : 0;
      const crownFlare = y < 56 ? Math.pow((56 - y) / 30, 1.5) * 15 : 0;
      const halfW = Math.round(12 + rootFlare + crownFlare);
      const x0 = cx - halfW;
      const totalW = halfW * 2;

      ctx.fillStyle = '#3f3854';
      ctx.fillRect(x0, y, totalW, 1);
      ctx.fillStyle = '#7b7094';
      ctx.fillRect(x0 + 1, y, Math.max(1, totalW - 3), 1);
      ctx.fillStyle = '#b4a9cc';
      ctx.fillRect(x0 + 2, y, Math.max(1, Math.round(totalW * 0.65)), 1);
      ctx.fillStyle = '#d6cfe8';
      ctx.fillRect(x0 + 3, y, Math.max(1, Math.round(totalW * 0.34)), 1);

      if ((y * 7) % 21 === 0) {
        ctx.fillStyle = '#63587a';
        ctx.fillRect(x0 + 5 + (y % 7), y, 4, 2);
      }
    }
    drawLeafCluster(ctx, cx - 20, 25, 34, 23, ['#231f38', '#2a5244', '#4d9954', '#86d665'], rng);
    drawLeafCluster(ctx, cx + 20, 27, 34, 22, ['#231f38', '#264a3e', '#468c4d', '#7cc95d'], rng);
    drawLeafCluster(ctx, cx, 17, 38, 20, ['#1e1a30', '#2e5c4b', '#57ab5c', '#96e070'], rng);
  });

  // 4. Overhead Continuous Leafy Canopy Strip (repeating 256x64)
  const canopyStripTex = createPixelCanvas(256, 64, (ctx, w) => {
    ctx.fillStyle = '#1b192b';
    ctx.fillRect(0, 0, w, 24);
    for (let x = 0; x < w; x += 22) {
      const dip = 22 + Math.floor(rng() * 18);
      drawLeafCluster(
        ctx,
        x + 11,
        dip,
        18,
        18,
        ['#1b192b', '#233b30', '#39733d', '#64ad44', '#92d154'],
        rng
      );
    }
  }, true);

  // 5. Red Spotted Mushroom Cluster + Fern Prop (48x36)
  const mushroomClusterTex = createPixelCanvas(48, 36, (ctx) => {
    drawLeafCluster(ctx, 24, 28, 16, 7, ['#173d2b', '#2b6e44', '#4ea352'], rng);
    const caps = [
      { x: 15, y: 20, r: 6, h: 12 },
      { x: 25, y: 15, r: 8, h: 17 },
      { x: 34, y: 22, r: 5, h: 10 },
    ];
    for (const m of caps) {
      ctx.fillStyle = '#d6ccc2';
      ctx.fillRect(m.x - 2, m.y, 4, m.h);
      ctx.fillStyle = '#f5ebe0';
      ctx.fillRect(m.x - 1, m.y, 2, m.h);
      ctx.fillStyle = '#991b1b';
      ctx.fillRect(m.x - m.r, m.y - 3, m.r * 2, 5);
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(m.x - m.r + 1, m.y - 6, m.r * 2 - 2, 6);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(m.x - m.r + 2, m.y - 8, m.r * 2 - 4, 4);
      ctx.fillStyle = '#fef3c7';
      ctx.fillRect(m.x - Math.floor(m.r * 0.5), m.y - 5, 2, 2);
      ctx.fillRect(m.x + Math.floor(m.r * 0.25), m.y - 6, 2, 2);
      ctx.fillRect(m.x - 1, m.y - 3, 2, 1);
    }
  });

  // 6. Pure Woodland Fern & Berry Bush Prop (ZERO stones so obstacles are 100% unmistakable!)
  const bushStoneTex = createPixelCanvas(64, 40, (ctx) => {
    // Lush dark-green woodland bush
    drawLeafCluster(ctx, 24, 25, 21, 13, ['#122b22', '#1d4734', '#2f6e49', '#4f9c56'], rng);
    drawLeafCluster(ctx, 44, 28, 16, 10, ['#122b22', '#1f4d38', '#357a4e', '#5cb062'], rng);

    // Arching forest fern fronds on right
    for (let f = 0; f < 5; f++) {
      const angle = -0.9 + f * 0.38;
      for (let s = 2; s < 13; s++) {
        const fx = Math.round(44 + Math.sin(angle) * s * 1.15);
        const fy = Math.round(33 - Math.cos(angle) * s * 0.9);
        ctx.fillStyle = s % 2 === 0 ? '#3d8c52' : '#68c266';
        ctx.fillRect(fx, fy, 2, 2);
      }
    }

    // Tiny woodland berries on the bush
    const berries = [
      [16, 22],
      [25, 19],
      [31, 25],
      [41, 24],
      [48, 29],
    ];
    for (const [bx, by] of berries) {
      ctx.fillStyle = '#9f1239';
      ctx.fillRect(bx, by, 2, 2);
      ctx.fillStyle = '#fb7185';
      ctx.fillRect(bx, by, 1, 1);
    }
  });

  // 7. Elevated Tree Branch for High Chakra Double-Jump Flowers (96x32)
  const highBranchTex = createPixelCanvas(96, 32, (ctx) => {
    for (let x = 4; x < 88; x++) {
      const y = 16 + Math.round(Math.sin(x * 0.09) * 2.5);
      const thick = x < 24 || x > 74 ? 4 : 6;
      ctx.fillStyle = '#2b160c';
      ctx.fillRect(x, y, 1, thick + 2);
      ctx.fillStyle = '#6e3f22';
      ctx.fillRect(x, y + 1, 1, thick);
      ctx.fillStyle = '#9c5f34';
      ctx.fillRect(x, y + 1, 1, 2);
    }
    drawLeafCluster(ctx, 16, 14, 12, 8, ['#1e3a2b', '#3f8c45', '#7ecf52'], rng);
    drawLeafCluster(ctx, 78, 15, 13, 8, ['#1e3a2b', '#3f8c45', '#fda4af'], rng);
  });

  // 8. Shoreline Grass & Earth Bank Strip ABOVE water (soft cohesive grass clusters without 1px strobing)
  const grassBankTex = createPixelCanvas(256, 40, (ctx, w) => {
    // Rich earthy root bank (rows 16..39)
    ctx.fillStyle = '#241815';
    ctx.fillRect(0, 16, w, 24);
    for (let x = 0; x < w; x += 12) {
      ctx.fillStyle = '#36241f';
      ctx.fillRect(x + 1, 17, 10, 16);
      ctx.fillStyle = '#4a332a';
      ctx.fillRect(x + 2, 17, 7, 7);
    }

    // Smooth layered Konoha meadow turf (rows 4..18)
    ctx.fillStyle = '#1e4d2b';
    ctx.fillRect(0, 11, w, 8);
    ctx.fillStyle = '#347d39';
    ctx.fillRect(0, 8, w, 6);
    ctx.fillStyle = '#52a346';
    ctx.fillRect(0, 6, w, 5);

    // Wide, gentle grass tufts (4-6px wide low-contrast clusters so scrolling ground never shimmers)
    for (let x = 0; x < w; x += 6) {
      const tuftH = 2 + ((x * 7) % 3);
      ctx.fillStyle = x % 12 === 0 ? '#6ec255' : '#59ad49';
      ctx.fillRect(x, 6 - tuftH, 4, tuftH + 2);

      const hang = 2 + ((x * 5) % 4);
      ctx.fillStyle = '#255c32';
      ctx.fillRect(x + 1, 16, 4, hang);
    }
  }, true);

  // 9. Deep Sub-Soil Strip BELOW water level (dark shadowed forest moss/earth, never a bright brown wall)
  const subSoilTex = createPixelCanvas(128, 64, (ctx, w, h) => {
    ctx.fillStyle = '#0f1714';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 60; i++) {
      const px = Math.floor(rng() * (w - 8));
      const py = Math.floor(rng() * (h - 6));
      ctx.fillStyle = i % 3 === 0 ? '#18241e' : '#141c18';
      ctx.fillRect(px, py, 6 + (i % 4), 3 + (i % 3));
    }
  }, true);

  // 10. Soft Foreground Silhouette Framing Bush
  const fgSilhouetteTex = createPixelCanvas(96, 48, (ctx) => {
    drawLeafCluster(ctx, 28, 38, 26, 14, ['#0b1320', '#122030'], rng);
    drawLeafCluster(ctx, 64, 39, 28, 13, ['#0b1320', '#152636'], rng);
  });

  return {
    farSilTex,
    midForestTex,
    heroOakTex,
    heroBirchTex,
    canopyStripTex,
    mushroomClusterTex,
    bushStoneTex,
    highBranchTex,
    grassBankTex,
    subSoilTex,
    fgSilhouetteTex,
  };
}

const SKY_VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const SKY_FRAGMENT = /* glsl */ `
  uniform vec3 uTopColor;
  uniform vec3 uMidColor;
  uniform vec3 uHorizonColor;
  uniform vec3 uSunColor;
  uniform float uTime;

  varying vec2 vUv;

  void main() {
    float y = clamp(vUv.y, 0.0, 1.0);
    vec3 col = mix(uHorizonColor, uMidColor, smoothstep(0.08, 0.55, y));
    col = mix(col, uTopColor, smoothstep(0.52, 0.96, y));

    vec2 sunCenter = vec2(0.66, 0.64);
    float d = length((vUv - sunCenter) * vec2(1.35, 1.0));
    float glow = exp(-d * 3.2) * 0.55;
    col += uSunColor * glow;

    col = mix(col, floor(col * 36.0) / 36.0, 0.14);
    gl_FragColor = vec4(col, 1.0);
  }
`;

/**
 * Multi-plane 3D Pixel-Art Parallax Forest (z = -16.5 to z = +2.15).
 * Uses calm parallax lag groups and 4x upscaled anti-shimmer pixel textures.
 */
export class ParallaxForest {
  constructor(scene, { lakeStartSceneX = 288, sasukeSceneX = 400 } = {}) {
    this.scene = scene;
    this.lakeStartSceneX = lakeStartSceneX;
    this.sasukeSceneX = sasukeSceneX;

    this.group = new THREE.Group();
    this.group.name = 'ParallaxForestGroup';
    scene.add(this.group);

    this.textures = buildForestTextures();

    // Sky backdrop (follows camera X, sits at z = -16.5)
    this.skyMat = new THREE.ShaderMaterial({
      vertexShader: SKY_VERTEX,
      fragmentShader: SKY_FRAGMENT,
      depthWrite: false,
      uniforms: {
        uTopColor: { value: new THREE.Color('#182c44') },
        uMidColor: { value: new THREE.Color('#3b7ea1') },
        uHorizonColor: { value: new THREE.Color('#80dce8') },
        uSunColor: { value: new THREE.Color('#9be7ff') },
        uTime: { value: 0 },
      },
    });
    this.skyMesh = new THREE.Mesh(new THREE.PlaneGeometry(68, 34), this.skyMat);
    this.skyMesh.position.set(0, 3.2, -16.5);
    this.skyMesh.renderOrder = -10;
    this.group.add(this.skyMesh);

    // Repeating distant parallax backdrop bands
    const bandWidth = 72;
    this.farBandMat = new THREE.MeshBasicMaterial({
      map: this.textures.farSilTex,
      transparent: true,
      color: new THREE.Color('#8ad8eb'),
    });
    this.textures.farSilTex.repeat.set(5, 1);
    this.farBandMesh = new THREE.Mesh(new THREE.PlaneGeometry(bandWidth, 12.5), this.farBandMat);
    this.farBandMesh.position.set(0, 5.4, -11.5);
    this.group.add(this.farBandMesh);

    this.midBandMat = new THREE.MeshBasicMaterial({
      map: this.textures.midForestTex,
      transparent: true,
      color: new THREE.Color('#74bfd4'),
    });
    this.textures.midForestTex.repeat.set(5.5, 1);
    this.midBandMesh = new THREE.Mesh(new THREE.PlaneGeometry(bandWidth, 11.2), this.midBandMat);
    this.midBandMesh.position.set(0, 4.9, -7.6);
    this.group.add(this.midBandMesh);

    // Overhead Leafy Canopy Strip at z = -3.1 (drifts gently)
    this.canopyMat = new THREE.MeshBasicMaterial({
      map: this.textures.canopyStripTex,
      transparent: true,
      color: new THREE.Color('#ffffff'),
    });
    this.textures.canopyStripTex.repeat.set(7.5, 1);
    this.canopyMesh = new THREE.Mesh(new THREE.PlaneGeometry(46, 3.2), this.canopyMat);
    this.canopyMesh.position.set(0, 6.0, -3.1);
    this.group.add(this.canopyMesh);

    // Dedicated calm parallax groups so background trees & props never whip across the screen!
    // treeParallaxGroup moves with cameraX * 0.62 -> drifts across viewport at only 38% of ground speed.
    this.treeParallaxGroup = new THREE.Group();
    this.treeParallaxGroup.name = 'TreeParallaxGroup';
    this.group.add(this.treeParallaxGroup);

    // midPropParallaxGroup moves with cameraX * 0.48 -> drifts at 52% of ground speed at z = -2.1.
    this.midPropParallaxGroup = new THREE.Group();
    this.midPropParallaxGroup.name = 'MidPropParallaxGroup';
    this.group.add(this.midPropParallaxGroup);

    this.heroTrees = [];
    this.midProps = [];
    this._buildWorldTreesAndProps();

    // Elevated tree branches pool (synced 1:1 under high-altitude sakura/iris flowers)
    this.branchPool = [];
    const branchGeom = new THREE.PlaneGeometry(2.5, 0.85);
    for (let i = 0; i < 10; i++) {
      const mat = new THREE.MeshBasicMaterial({
        map: this.textures.highBranchTex,
        transparent: true,
        alphaTest: 0.05,
      });
      const mesh = new THREE.Mesh(branchGeom, mat);
      mesh.visible = false;
      mesh.position.z = -0.32;
      this.group.add(mesh);
      this.branchPool.push(mesh);
    }

    // Runner Grass & Earth Shoreline Bank (z = 0.12, y = +0.14 .. -0.28, ABOVE waterY = -0.28)
    this.textures.grassBankTex.repeat.set(14, 1);
    this.grassBankMat = new THREE.MeshBasicMaterial({
      map: this.textures.grassBankTex,
      transparent: true,
      alphaTest: 0.05,
    });
    this.grassBankMesh = new THREE.Mesh(new THREE.PlaneGeometry(42, 0.44), this.grassBankMat);
    this.grassBankMesh.position.set(0, -0.07, 0.12);
    this.grassBankMesh.renderOrder = 10;
    this.group.add(this.grassBankMesh);

    // Deep Earthy Sub-Soil Strip below y = -0.28 (hidden in Biome 3 / Reflection!)
    this.textures.subSoilTex.repeat.set(12, 1);
    this.subSoilMat = new THREE.MeshBasicMaterial({
      map: this.textures.subSoilTex,
      transparent: true,
      opacity: 1,
    });
    this.subSoilMesh = new THREE.Mesh(new THREE.PlaneGeometry(42, 3.6), this.subSoilMat);
    this.subSoilMesh.position.set(0, -2.08, 0.15);
    this.subSoilMesh.renderOrder = 9;
    this.group.add(this.subSoilMesh);

    // Gentle Foreground Silhouette Framing Bushes at z = +2.15
    this.fgSprites = [];
    const fgGeom = new THREE.PlaneGeometry(3.4, 1.5);
    for (let i = 0; i < 6; i++) {
      const mat = new THREE.MeshBasicMaterial({
        map: this.textures.fgSilhouetteTex,
        transparent: true,
        opacity: 0.5,
      });
      const mesh = new THREE.Mesh(fgGeom, mat);
      mesh.position.set((i - 2.5) * 4.2, -0.72, 2.15);
      mesh.renderOrder = 20;
      this.group.add(mesh);
      this.fgSprites.push({ mesh, mat, baseOffset: (i - 2.5) * 4.2, phase: i * 1.1 });
    }

    this._palettes = {
      thicket: {
        skyTop: new THREE.Color('#162840'),
        skyMid: new THREE.Color('#3985ab'),
        skyHor: new THREE.Color('#8be8f5'),
        sun: new THREE.Color('#7de2ff'),
        farTint: new THREE.Color('#6dc4de'),
        midTint: new THREE.Color('#539ab8'),
        treeTint: new THREE.Color('#dceeff'),
        fogColor: new THREE.Color('#2c5f7d'),
      },
      glade: {
        skyTop: new THREE.Color('#2c82c9'),
        skyMid: new THREE.Color('#82d173'),
        skyHor: new THREE.Color('#fff099'),
        sun: new THREE.Color('#ffe169'),
        farTint: new THREE.Color('#a4d479'),
        midTint: new THREE.Color('#6bb35b'),
        treeTint: new THREE.Color('#fff7e0'),
        fogColor: new THREE.Color('#6aa85e'),
      },
      lake: {
        skyTop: new THREE.Color('#162c3d'),
        skyMid: new THREE.Color('#3d7a8a'),
        skyHor: new THREE.Color('#9ad4c6'),
        sun: new THREE.Color('#ffd6a5'),
        farTint: new THREE.Color('#6aa8b8'),
        midTint: new THREE.Color('#4a878c'),
        treeTint: new THREE.Color('#eef7f5'),
        fogColor: new THREE.Color('#244c5c'),
      },
    };
  }

  _buildWorldTreesAndProps() {
    const rng = mulberry32(2026);
    const treeGeom = new THREE.PlaneGeometry(5.2, 6.6);
    const oakMatThicket = new THREE.MeshBasicMaterial({
      map: this.textures.heroOakTex,
      transparent: true,
      alphaTest: 0.08,
    });
    const birchMat = new THREE.MeshBasicMaterial({
      map: this.textures.heroBirchTex,
      transparent: true,
      alphaTest: 0.08,
    });

    const mushGeom = new THREE.PlaneGeometry(1.15, 0.88);
    const mushMat = new THREE.MeshBasicMaterial({
      map: this.textures.mushroomClusterTex,
      transparent: true,
      alphaTest: 0.08,
    });

    const bushGeom = new THREE.PlaneGeometry(1.85, 1.15);
    const bushMat = new THREE.MeshBasicMaterial({
      map: this.textures.bushStoneTex,
      transparent: true,
      alphaTest: 0.08,
    });

    this.sharedMaterials = [oakMatThicket, birchMat, mushMat, bushMat];

    // 1. Calm Parallax Hero Trees (local space inside treeParallaxGroup where group.x = cameraX * 0.62)
    const treeLagFactor = 0.38; // 1.0 - 0.62
    const maxTreeLocalX = this.sasukeSceneX * treeLagFactor + 24;
    const biome1TreeEnd = this.lakeStartSceneX * 0.48 * treeLagFactor;
    const treeClearMin = this.sasukeSceneX * treeLagFactor - 3.8;
    const treeClearMax = this.sasukeSceneX * treeLagFactor + 6.4;

    let tx = -12.0;
    let tIdx = 0;
    while (tx < maxTreeLocalX) {
      if (tx > treeClearMin && tx < treeClearMax) {
        tx = treeClearMax + 0.8;
      }
      const useBirch = tx < biome1TreeEnd && tIdx % 2 === 1;
      const mesh = new THREE.Mesh(treeGeom, useBirch ? birchMat : oakMatThicket);
      const z = tIdx % 3 === 0 ? -4.5 : -3.6;
      const scale = 0.94 + rng() * 0.16;
      mesh.scale.set(tIdx % 2 === 0 ? scale : -scale, scale, 1);
      mesh.position.set(tx, 3.05 * scale - 0.15, z);
      this.treeParallaxGroup.add(mesh);
      this.heroTrees.push(mesh);

      tx += 7.8 + rng() * 2.8;
      tIdx++;
    }

    // 2. Calm Midground Fern/Berry Bushes & Mushrooms at z = -2.1 (inside midPropParallaxGroup where group.x = cameraX * 0.48)
    const propLagFactor = 0.52; // 1.0 - 0.48
    const maxPropLocalX = this.sasukeSceneX * propLagFactor + 24;
    const biome1PropEnd = this.lakeStartSceneX * 0.55 * propLagFactor;
    const propClearMin = this.sasukeSceneX * propLagFactor - 3.6;
    const propClearMax = this.sasukeSceneX * propLagFactor + 6.4;

    let px = -10.0;
    let pIdx = 0;
    while (px < maxPropLocalX) {
      if (px > propClearMin && px < propClearMax) {
        px = propClearMax + 0.8;
      }

      if (px < biome1PropEnd && pIdx % 2 === 0) {
        const m = new THREE.Mesh(mushGeom, mushMat);
        m.position.set(px, 0.34, -2.05);
        this.midPropParallaxGroup.add(m);
        this.midProps.push(m);
      }

      const b = new THREE.Mesh(bushGeom, bushMat);
      b.position.set(px + 2.8, 0.40, -2.15);
      if (pIdx % 2 === 1) b.scale.x = -1;
      this.midPropParallaxGroup.add(b);
      this.midProps.push(b);

      px += 6.8 + rng() * 2.4;
      pIdx++;
    }

    // 3. Two world-anchored Guardian Oak Trees directly in this.group framing Sasuke at the Mirror Lake!
    const leftOak = new THREE.Mesh(treeGeom, oakMatThicket);
    leftOak.scale.set(1.08, 1.08, 1);
    leftOak.position.set(this.sasukeSceneX - 2.6, 3.15, -3.5);
    this.group.add(leftOak);

    const rightOak = new THREE.Mesh(treeGeom, oakMatThicket);
    rightOak.scale.set(-1.08, 1.08, 1);
    rightOak.position.set(this.sasukeSceneX + 6.0, 3.15, -3.5);
    this.group.add(rightOak);
  }

  _blendColor(target, key, w) {
    const cT = this._palettes.thicket[key];
    const cG = this._palettes.glade[key];
    const cL = this._palettes.lake[key];
    target.setRGB(
      cT.r * w.thicket + cG.r * w.glade + cL.r * w.lake,
      cT.g * w.thicket + cG.g * w.glade + cL.g * w.lake,
      cT.b * w.thicket + cG.b * w.glade + cL.b * w.lake
    );
    return target;
  }

  getSubmergedMeshes() {
    const list = [this.subSoilMesh];
    for (const fg of this.fgSprites) list.push(fg.mesh);
    return list;
  }

  update({ time, cameraX, biomeWeights, highFlowerPositions = [] }) {
    // 1. Blend sky & atmospheric layer tints smoothly across the 3 biomes
    this._blendColor(this.skyMat.uniforms.uTopColor.value, 'skyTop', biomeWeights);
    this._blendColor(this.skyMat.uniforms.uMidColor.value, 'skyMid', biomeWeights);
    this._blendColor(this.skyMat.uniforms.uHorizonColor.value, 'skyHor', biomeWeights);
    this._blendColor(this.skyMat.uniforms.uSunColor.value, 'sun', biomeWeights);
    this.skyMat.uniforms.uTime.value = time;
    this.skyMesh.position.x = cameraX;

    this._blendColor(this.farBandMat.color, 'farTint', biomeWeights);
    this._blendColor(this.midBandMat.color, 'midTint', biomeWeights);
    this._blendColor(this.canopyMat.color, 'treeTint', biomeWeights);

    if (this.scene.fog) {
      this._blendColor(this.scene.fog.color, 'fogColor', biomeWeights);
    }

    // 2. Calm, gentle UV scroll & true parallax lag on trees and forest props
    this.farBandMesh.position.x = cameraX;
    this.textures.farSilTex.offset.x = cameraX * 0.006;

    this.midBandMesh.position.x = cameraX;
    this.textures.midForestTex.offset.x = cameraX * 0.012;

    this.canopyMesh.position.x = cameraX;
    this.textures.canopyStripTex.offset.x = cameraX * 0.042;

    this.treeParallaxGroup.position.x = cameraX * 0.62;
    this.midPropParallaxGroup.position.x = cameraX * 0.48;

    // 3. Scroll runner grass shoreline bank cleanly at ground speed
    const grassTileWorldW = 42 / 14; // 3.0 scene units per repeat
    this.grassBankMesh.position.x = cameraX;
    this.textures.grassBankTex.offset.x = cameraX / grassTileWorldW;

    this.subSoilMesh.position.x = cameraX;
    this.textures.subSoilTex.offset.x = cameraX / (42 / 12);
    const lakeVis = THREE.MathUtils.smoothstep(biomeWeights.lake, 0.05, 0.45);
    this.subSoilMat.opacity = 1.0 - lakeVis;
    this.subSoilMesh.visible = this.subSoilMat.opacity > 0.01;

    // 4. Soft foreground silhouette bushes drift subtly (-cameraX * 0.06) without visual whip
    const fgSpan = 25.2;
    for (let i = 0; i < this.fgSprites.length; i++) {
      const fg = this.fgSprites[i];
      const wrapped = ((fg.baseOffset - cameraX * 0.06) % fgSpan + fgSpan) % fgSpan;
      fg.mesh.position.x = cameraX + wrapped - fgSpan * 0.5;
      fg.mesh.position.y = -0.72 - lakeVis * 1.6 + Math.sin(time * 1.2 + fg.phase) * 0.02;
      fg.mat.opacity = 0.5 * (1.0 - lakeVis);
      fg.mesh.visible = fg.mat.opacity > 0.02;
    }

    // 5. Place elevated wooden branches directly beneath visible high-branch flowers
    for (let i = 0; i < this.branchPool.length; i++) {
      const branch = this.branchPool[i];
      if (i < highFlowerPositions.length) {
        const fp = highFlowerPositions[i];
        branch.visible = true;
        branch.position.set(fp.x, fp.y - 0.34, -0.32);
      } else {
        branch.visible = false;
      }
    }
  }

  dispose() {
    Object.values(this.textures).forEach((t) => t && t.dispose && t.dispose());
    this.skyMat.dispose();
    this.farBandMat.dispose();
    this.midBandMat.dispose();
    this.canopyMat.dispose();
    this.grassBankMat.dispose();
    this.subSoilMat.dispose();
    for (const m of this.sharedMaterials) m.dispose();
  }
}
