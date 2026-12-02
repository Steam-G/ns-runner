import * as THREE from 'three';

function makePixelTexture(size, drawFn) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  drawFn(ctx, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createFallbackParticleTextures() {
  const mud = makePixelTexture(12, (ctx) => {
    ctx.fillStyle = '#3b2010';
    ctx.fillRect(3, 2, 6, 8);
    ctx.fillRect(2, 4, 8, 5);
    ctx.fillStyle = '#5c341c';
    ctx.fillRect(4, 3, 4, 5);
    ctx.fillStyle = '#8b5a36';
    ctx.fillRect(4, 3, 2, 2);
  });

  const smoke = makePixelTexture(16, (ctx) => {
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(3, 5, 10, 7);
    ctx.fillRect(5, 3, 6, 10);
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(4, 4, 8, 7);
    ctx.fillStyle = '#93c5fd';
    ctx.fillRect(6, 6, 3, 2);
  });

  const leaf = makePixelTexture(12, (ctx) => {
    ctx.fillStyle = '#166534';
    ctx.fillRect(3, 4, 6, 4);
    ctx.fillStyle = '#4ade80';
    ctx.fillRect(2, 3, 6, 4);
    ctx.fillStyle = '#bbf7d0';
    ctx.fillRect(4, 4, 3, 1);
  });

  const petal = makePixelTexture(12, (ctx) => {
    ctx.fillStyle = '#f43f5e';
    ctx.fillRect(4, 4, 5, 5);
    ctx.fillStyle = '#fda4af';
    ctx.fillRect(3, 3, 5, 5);
    ctx.fillStyle = '#ffe4e6';
    ctx.fillRect(4, 4, 2, 2);
  });

  const flower = makePixelTexture(20, (ctx) => {
    ctx.fillStyle = '#15803d';
    ctx.fillRect(9, 11, 2, 7);
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(4, 3, 12, 10);
    ctx.fillStyle = '#fde047';
    ctx.fillRect(5, 4, 10, 8);
    ctx.fillStyle = '#78350f';
    ctx.fillRect(8, 6, 4, 4);
  });

  const dew = makePixelTexture(12, (ctx) => {
    ctx.fillStyle = '#06b6d4';
    ctx.fillRect(4, 2, 4, 8);
    ctx.fillRect(3, 4, 6, 5);
    ctx.fillStyle = '#a5f3fc';
    ctx.fillRect(4, 3, 3, 4);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(5, 3, 1, 2);
  });

  const banana = makePixelTexture(20, (ctx) => {
    ctx.fillStyle = '#1c1917';
    ctx.fillRect(8, 2, 4, 3);
    ctx.fillStyle = '#eab308';
    ctx.fillRect(3, 8, 14, 6);
    ctx.fillRect(7, 4, 6, 7);
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(5, 9, 10, 3);
  });

  const heart = makePixelTexture(16, (ctx) => {
    const rows = [
      '..111..111..',
      '.1222112221.',
      '123322222221',
      '123222222221',
      '122222222221',
      '.1222222221.',
      '..12222221..',
      '...122221...',
      '....1221....',
      '.....11.....',
    ];
    const palette = { '1': '#9f1239', '2': '#fb7185', '3': '#ffe4e6' };
    rows.forEach((row, y) => {
      for (let x = 0; x < row.length; x++) {
        const ch = row[x];
        if (palette[ch]) {
          ctx.fillStyle = palette[ch];
          ctx.fillRect(x + 2, y + 3, 1, 1);
        }
      }
    });
  });

  const sparkle = makePixelTexture(12, (ctx) => {
    ctx.fillStyle = '#facc15';
    ctx.fillRect(5, 1, 2, 10);
    ctx.fillRect(1, 5, 10, 2);
    ctx.fillStyle = '#fef9c3';
    ctx.fillRect(4, 4, 4, 4);
  });

  const butterflyA = makePixelTexture(16, (ctx) => {
    ctx.fillStyle = '#f472b6';
    ctx.fillRect(2, 3, 5, 5);
    ctx.fillRect(9, 3, 5, 5);
    ctx.fillStyle = '#fbcfe8';
    ctx.fillRect(3, 4, 3, 3);
    ctx.fillRect(10, 4, 3, 3);
    ctx.fillStyle = '#ec4899';
    ctx.fillRect(3, 8, 4, 4);
    ctx.fillRect(9, 8, 4, 4);
    ctx.fillStyle = '#312e81';
    ctx.fillRect(7, 4, 2, 7);
  });

  const butterflyB = makePixelTexture(16, (ctx) => {
    ctx.fillStyle = '#f472b6';
    ctx.fillRect(5, 3, 2, 5);
    ctx.fillRect(9, 3, 2, 5);
    ctx.fillStyle = '#fbcfe8';
    ctx.fillRect(5, 4, 2, 3);
    ctx.fillRect(9, 4, 2, 3);
    ctx.fillStyle = '#312e81';
    ctx.fillRect(7, 4, 2, 7);
  });

  return {
    mud,
    smoke,
    leaf,
    petal,
    flower,
    dew,
    banana,
    heart,
    sparkle,
    butterflyFrames: [butterflyA, butterflyB],
  };
}

/**
 * 3D HD-2D Particle System:
 * - Mud droplet bursts & expanding ground ring on faceplant
 * - White chakra smoke puff + swirling Konoha leaves on double jump
 * - Sakura petal trail & 3D orbiting pixel butterfly when bouquetStage === 5
 * - Flower pickup sparkles & blinking parabolic dropped flower sprite
 * - Frog bounce dew splash, angry bee sting sparks & kicked banana peel projectile
 * - Crimson/pink pixel hearts & golden sparkles during lake endings (reflected in WaterMirror!)
 * - Ambient biome dust motes / glowing spores / leaves
 */
export class Particles3D {
  constructor(scene, spriteAtlas = null) {
    this.scene = scene;
    this.atlas = spriteAtlas;
    this.group = new THREE.Group();
    this.group.name = 'Particles3DGroup';
    scene.add(this.group);

    this.tex = createFallbackParticleTextures();
    this.planeGeom = new THREE.PlaneGeometry(1, 1);

    // Expanding ground chakra/mud/frog rings
    this.ringGeom = new THREE.RingGeometry(0.25, 0.42, 20);
    this.ringGeom.rotateX(-Math.PI / 2);

    this.pool = [];
    this.active = [];
    this.rings = [];

    // Ambient floating forest motes (38 persistent sprites wrapping around camera)
    this.ambientMotes = [];
    this._moteColorThicket = new THREE.Color('#7dd3fc');
    this._moteColorGlade = new THREE.Color('#fde047');
    this._moteColorLake = new THREE.Color('#a7f3d0');
    this._tmpMoteColor = new THREE.Color();
    this._initAmbientMotes();

    // Stage-5 Bouquet orbiting 3D butterfly
    const bfMat = new THREE.MeshBasicMaterial({
      map: this.tex.butterflyFrames[0],
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    this.butterflyMesh = new THREE.Mesh(this.planeGeom, bfMat);
    this.butterflyMesh.scale.set(0.42, 0.42, 1);
    this.butterflyMesh.visible = false;
    this.butterflyMesh.renderOrder = 16;
    this.group.add(this.butterflyMesh);

    this._petalSpawnAccum = 0;
  }

  setAtlas(spriteAtlas) {
    this.atlas = spriteAtlas;
  }

  _getWorldTex(name, fallback, frame = 0) {
    if (this.atlas && this.atlas.worldItems && typeof this.atlas.worldItems.getTexture === 'function') {
      try {
        const t = this.atlas.worldItems.getTexture(name, frame);
        if (t) return t;
      } catch {
        // Fallback to built-in crisp pixel texture
      }
    }
    return fallback;
  }

  _initAmbientMotes() {
    for (let i = 0; i < 38; i++) {
      const mat = new THREE.MeshBasicMaterial({
        map: i % 4 === 0 ? this.tex.leaf : this.tex.sparkle,
        transparent: true,
        depthWrite: false,
        blending: i % 4 === 0 ? THREE.NormalBlending : THREE.AdditiveBlending,
        opacity: 0.65,
      });
      const mesh = new THREE.Mesh(this.planeGeom, mat);
      const z = -6.5 + (i / 38) * 8.2;
      const scale = i % 4 === 0 ? 0.22 : 0.11 + (i % 3) * 0.04;
      mesh.scale.set(scale, scale, 1);
      mesh.renderOrder = z > 0 ? 17 : 8;
      this.group.add(mesh);

      this.ambientMotes.push({
        mesh,
        mat,
        isLeaf: i % 4 === 0,
        baseX: (i - 19) * 0.95,
        baseY: 0.45 + ((i * 37) % 100) * 0.045,
        z,
        phase: i * 1.37,
        speedX: i % 4 === 0 ? -0.65 : 0.18,
      });
    }
  }

  _spawnParticle({
    x,
    y,
    z = 0.25,
    vx = 0,
    vy = 1,
    vz = 0,
    gravity = -9.5,
    size = 0.28,
    endSize = null,
    life = 0.75,
    texture,
    color = '#ffffff',
    spin = 0,
    additive = false,
    blink = false,
    allowBelowGround = false,
  }) {
    let item = this.pool.pop();
    if (!item) {
      const mat = new THREE.MeshBasicMaterial({
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      const mesh = new THREE.Mesh(this.planeGeom, mat);
      mesh.renderOrder = 15;
      item = { mesh, mat };
    }

    item.mat.map = texture;
    item.mat.color.set(color);
    item.mat.opacity = 1;
    item.mat.blending = additive ? THREE.AdditiveBlending : THREE.NormalBlending;
    item.mat.needsUpdate = true;

    item.mesh.position.set(x, y, z);
    item.mesh.rotation.set(0, 0, Math.random() * 0.5);
    item.mesh.scale.set(size, size, 1);
    item.mesh.visible = true;
    this.group.add(item.mesh);

    this.active.push({
      ...item,
      vx,
      vy,
      vz,
      gravity,
      size,
      endSize: endSize !== null ? endSize : size * 0.5,
      age: 0,
      life,
      spin,
      blink: Boolean(blink),
      allowBelowGround: Boolean(allowBelowGround),
    });
  }

  _spawnGroundRing(x, y, z, colorHex, maxScale = 2.2, life = 0.55) {
    const mat = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      depthWrite: false,
      opacity: 0.85,
      side: THREE.DoubleSide,
    });
    const mesh = new THREE.Mesh(this.ringGeom, mat);
    mesh.position.set(x, y + 0.03, z);
    mesh.scale.set(0.3, 1, 0.3);
    mesh.renderOrder = 11;
    this.group.add(mesh);
    this.rings.push({ mesh, mat, age: 0, life, maxScale });
  }

  /**
   * Juicy 3D mud burst + splash ring when Naruto faceplants in a puddle!
   */
  emitMudSplash(x, y = 0.05, z = 0.2) {
    this._spawnGroundRing(x, y, z, '#784421', 2.8, 0.65);
    this._spawnGroundRing(x, y, z, '#b07246', 1.9, 0.45);

    for (let i = 0; i < 26; i++) {
      const angle = (i / 26) * Math.PI * 2 + (Math.random() - 0.5) * 0.3;
      const speed = 1.4 + Math.random() * 3.4;
      this._spawnParticle({
        x: x + (Math.random() - 0.5) * 0.5,
        y: y + 0.12 + Math.random() * 0.18,
        z: z + Math.sin(angle) * 0.25,
        vx: Math.cos(angle) * speed,
        vy: 2.6 + Math.random() * 4.0,
        vz: Math.sin(angle) * speed * 0.45,
        gravity: -13.5,
        size: 0.18 + Math.random() * 0.16,
        endSize: 0.08,
        life: 0.55 + Math.random() * 0.35,
        texture: this.tex.mud,
        color: i % 3 === 0 ? '#8c5530' : '#4a2914',
        spin: (Math.random() - 0.5) * 8,
      });
    }
  }

  /**
   * White chakra smoke puff + swirling Konoha leaves on double jump!
   */
  emitDoubleJump(x, y, z = 0.2) {
    const puffTex = this._getWorldTex('chakra_puff', this.tex.smoke);
    this._spawnGroundRing(x, y - 0.1, z, '#bae6fd', 2.1, 0.42);

    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      this._spawnParticle({
        x: x + Math.cos(a) * 0.22,
        y: y + (Math.random() - 0.5) * 0.15,
        z: z + Math.sin(a) * 0.18,
        vx: Math.cos(a) * (1.2 + Math.random() * 1.1),
        vy: -0.4 + Math.random() * 1.1,
        vz: Math.sin(a) * 0.8,
        gravity: 1.2,
        size: 0.38 + Math.random() * 0.18,
        endSize: 0.72,
        life: 0.42 + Math.random() * 0.18,
        texture: puffTex,
        color: '#ffffff',
        spin: (Math.random() - 0.5) * 4,
      });
    }

    for (let i = 0; i < 12; i++) {
      const isSpark = i % 2 === 0;
      this._spawnParticle({
        x: x + (Math.random() - 0.5) * 0.4,
        y: y + (Math.random() - 0.5) * 0.2,
        z: z + (Math.random() - 0.5) * 0.3,
        vx: -1.8 + (Math.random() - 0.5) * 2.8,
        vy: 0.8 + Math.random() * 2.4,
        vz: (Math.random() - 0.5) * 1.4,
        gravity: -4.2,
        size: isSpark ? 0.18 : 0.24,
        endSize: 0.06,
        life: 0.55 + Math.random() * 0.25,
        texture: isSpark ? this.tex.sparkle : this.tex.leaf,
        color: isSpark ? '#7dd3fc' : '#86efac',
        spin: (Math.random() - 0.5) * 10,
        additive: isSpark,
      });
    }
  }

  /**
   * Sparkle burst on flower pickup.
   */
  emitFlowerPickup(x, y, z = 0.2, flowerType = 'wildflower') {
    const colorMap = {
      wildflower: '#fef08a',
      sunflower: '#facc15',
      sakura: '#fda4af',
      uchiha_iris: '#818cf8',
    };
    const col = colorMap[flowerType] || '#fde047';
    const petalTex = this._getWorldTex('petal', this.tex.petal);

    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      this._spawnParticle({
        x,
        y,
        z,
        vx: Math.cos(a) * (1.1 + Math.random() * 1.4),
        vy: Math.sin(a) * 1.2 + 1.4,
        vz: (Math.random() - 0.5) * 0.9,
        gravity: -3.5,
        size: i % 2 === 0 ? 0.22 : 0.18,
        endSize: 0.04,
        life: 0.48 + Math.random() * 0.2,
        texture: i % 2 === 0 ? this.tex.sparkle : petalTex,
        color: col,
        spin: (Math.random() - 0.5) * 8,
        additive: i % 2 === 0,
      });
    }
  }

  /**
   * Large spinning, blinking dropped flower sprite + petals flying backward along a parabolic arc!
   */
  emitFlowerDrop(x, y, z = 0.25, flowerType = 'wildflower') {
    const flowerTex = this._getWorldTex(flowerType || 'sunflower', this.tex.flower);
    const petalTex = this._getWorldTex('petal', this.tex.petal);

    // Hero visible dropped flower sprite arcing backward
    this._spawnParticle({
      x: x - 0.15,
      y: y + 0.62,
      z: z + 0.05,
      vx: -3.2,
      vy: 4.6,
      vz: 0.08,
      gravity: -11.5,
      size: 0.54,
      endSize: 0.46,
      life: 1.05,
      texture: flowerTex,
      color: '#ffffff',
      spin: 9.5,
      blink: true,
      allowBelowGround: true,
    });

    for (let i = 0; i < 8; i++) {
      this._spawnParticle({
        x,
        y: y + 0.5,
        z,
        vx: -2.2 - Math.random() * 1.8,
        vy: 2.2 + Math.random() * 2.0,
        vz: (Math.random() - 0.5) * 1.0,
        gravity: -8.5,
        size: 0.22,
        endSize: 0.1,
        life: 0.75,
        texture: petalTex,
        color: i % 2 === 0 ? '#fb7185' : '#fde047',
        spin: 7.0,
      });
    }
  }

  /**
   * Mount Myoboku Frog Spring launch: emerald/cyan dew splash + spring rings!
   */
  emitFrogBounce(x, y = 0.05, z = 0.25) {
    this._spawnGroundRing(x, y, z, '#4ade80', 2.5, 0.52);
    this._spawnGroundRing(x, y + 0.04, z, '#67e8f9', 1.7, 0.38);

    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      const isLeaf = i % 3 === 0;
      const speed = 1.2 + Math.random() * 2.2;
      this._spawnParticle({
        x: x + Math.cos(a) * 0.25,
        y: y + 0.18 + Math.random() * 0.15,
        z: z + Math.sin(a) * 0.18,
        vx: Math.cos(a) * speed,
        vy: 2.4 + Math.random() * 3.4,
        vz: Math.sin(a) * speed * 0.4,
        gravity: -9.8,
        size: isLeaf ? 0.24 : 0.2,
        endSize: 0.07,
        life: 0.52 + Math.random() * 0.25,
        texture: isLeaf ? this.tex.leaf : this.tex.dew,
        color: isLeaf ? '#86efac' : '#a5f3fc',
        spin: (Math.random() - 0.5) * 8,
        additive: !isLeaf,
      });
    }
  }

  /**
   * Angry Bee Sting: sharp comic amber/crimson zap sparks!
   */
  emitBeeSting(x, y = 0.85, z = 0.25) {
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2 + (Math.random() - 0.5) * 0.2;
      const speed = 1.6 + Math.random() * 2.8;
      this._spawnParticle({
        x: x + (Math.random() - 0.5) * 0.25,
        y: y + (Math.random() - 0.5) * 0.25,
        z,
        vx: Math.cos(a) * speed,
        vy: Math.sin(a) * speed + 0.8,
        vz: (Math.random() - 0.5) * 0.8,
        gravity: -3.2,
        size: 0.26 + (i % 2) * 0.08,
        endSize: 0.05,
        life: 0.42 + Math.random() * 0.2,
        texture: this.tex.sparkle,
        color: i % 3 === 0 ? '#ef4444' : i % 2 === 0 ? '#facc15' : '#fef08a',
        spin: (Math.random() - 0.5) * 14,
        additive: true,
      });
    }
  }

  /**
   * Slipped Banana Peel: kicks spinning banana_peel flying backward + skid dust puffs!
   */
  emitBananaSlip(x, y = 0.08, z = 0.25) {
    const peelTex = this._getWorldTex('banana_peel', this.tex.banana);
    const puffTex = this._getWorldTex('chakra_puff', this.tex.smoke);

    // Kicked spinning banana peel projectile
    this._spawnParticle({
      x: x - 0.1,
      y: y + 0.22,
      z: z + 0.05,
      vx: -4.1,
      vy: 4.8,
      vz: 0.1,
      gravity: -12.5,
      size: 0.58,
      endSize: 0.48,
      life: 0.95,
      texture: peelTex,
      color: '#ffffff',
      spin: -14.0,
      allowBelowGround: true,
    });

    // Sandal skid dust puffs
    for (let i = 0; i < 8; i++) {
      this._spawnParticle({
        x: x + (Math.random() - 0.5) * 0.35,
        y: y + 0.08 + Math.random() * 0.1,
        z,
        vx: -1.4 - Math.random() * 1.6,
        vy: 0.5 + Math.random() * 1.1,
        vz: (Math.random() - 0.5) * 0.5,
        gravity: 0.8,
        size: 0.28 + Math.random() * 0.12,
        endSize: 0.52,
        life: 0.38 + Math.random() * 0.16,
        texture: puffTex,
        color: '#fef3c7',
        spin: (Math.random() - 0.5) * 5,
      });
    }
  }

  /**
   * Crimson/pink pixel hearts & golden sparkles during lake endings!
   * Rendered in 3D above WATER_Y so WaterMirror reflects them upside-down!
   */
  emitHearts(x, y = 1.6, z = 0.25, count = 8) {
    const heartTex = this._getWorldTex('heart', this.tex.heart);
    for (let i = 0; i < count; i++) {
      this._spawnParticle({
        x: x + (Math.random() - 0.5) * 1.3,
        y: y + Math.random() * 0.5,
        z: z + (Math.random() - 0.5) * 0.3,
        vx: (Math.random() - 0.5) * 0.75,
        vy: 0.95 + Math.random() * 1.15,
        vz: (Math.random() - 0.5) * 0.25,
        gravity: -0.15,
        size: 0.34 + Math.random() * 0.18,
        endSize: 0.22,
        life: 1.6 + Math.random() * 0.9,
        texture: heartTex,
        color: i % 3 === 0 ? '#fda4af' : '#ffffff',
        spin: (Math.random() - 0.5) * 0.6,
      });
    }
    this.emitSparkles(x, y, z, Math.max(4, Math.floor(count * 0.8)));
  }

  emitSparkles(x, y = 1.5, z = 0.2, count = 8) {
    for (let i = 0; i < count; i++) {
      this._spawnParticle({
        x: x + (Math.random() - 0.5) * 1.6,
        y: y + (Math.random() - 0.5) * 0.8,
        z: z + (Math.random() - 0.5) * 0.4,
        vx: (Math.random() - 0.5) * 1.1,
        vy: 0.5 + Math.random() * 1.2,
        vz: (Math.random() - 0.5) * 0.4,
        gravity: -0.4,
        size: 0.22 + Math.random() * 0.12,
        endSize: 0.03,
        life: 0.9 + Math.random() * 0.6,
        texture: this.tex.sparkle,
        color: i % 2 === 0 ? '#fef08a' : '#fbcfe8',
        spin: 3.5,
        additive: true,
      });
    }
  }

  /**
   * Updates all active bursts, stage-5 sakura trail + orbiting butterfly, and ambient motes.
   */
  update({
    dt,
    time,
    cameraX,
    biomeWeights,
    narutoPos,
    bouquetStage = 0,
    isRunning = false,
  }) {
    const clampedDt = Math.min(dt, 0.05);

    // 1. Update active burst particles
    for (let i = this.active.length - 1; i >= 0; i--) {
      const p = this.active[i];
      p.age += clampedDt;
      if (p.age >= p.life) {
        p.mesh.visible = false;
        this.group.remove(p.mesh);
        this.pool.push({ mesh: p.mesh, mat: p.mat });
        this.active.splice(i, 1);
        continue;
      }

      const t = p.age / p.life;
      p.vy += p.gravity * clampedDt;
      p.mesh.position.x += p.vx * clampedDt;
      p.mesh.position.y += p.vy * clampedDt;
      p.mesh.position.z += p.vz * clampedDt;

      // Prevent mud droplets from falling infinitely below ground (while letting arc projectiles bounce/arc cleanly)
      if (!p.allowBelowGround && p.gravity < -8 && p.mesh.position.y < 0.04) {
        p.mesh.position.y = 0.04;
        p.vx *= 0.6;
        p.vy = 0;
      } else if (p.allowBelowGround && p.mesh.position.y < 0.12 && p.vy < 0) {
        p.mesh.position.y = 0.12;
        p.vy = Math.abs(p.vy) * 0.42;
      }

      p.mesh.rotation.z += p.spin * clampedDt;
      const s = THREE.MathUtils.lerp(p.size, p.endSize, t);
      p.mesh.scale.set(s, s, 1);

      const fade = t < 0.74 ? 1.0 : 1.0 - (t - 0.74) / 0.26;
      const blinkFactor = p.blink ? (Math.floor(p.age * 22) % 2 === 0 ? 1.0 : 0.42) : 1.0;
      p.mat.opacity = fade * blinkFactor;
    }

    // 2. Update expanding ground rings
    for (let i = this.rings.length - 1; i >= 0; i--) {
      const r = this.rings[i];
      r.age += clampedDt;
      if (r.age >= r.life) {
        this.group.remove(r.mesh);
        r.mat.dispose();
        this.rings.splice(i, 1);
        continue;
      }
      const t = r.age / r.life;
      const s = THREE.MathUtils.lerp(0.35, r.maxScale, 1 - Math.pow(1 - t, 2));
      r.mesh.scale.set(s, 1, s);
      r.mat.opacity = (1 - t) * 0.78;
    }

    // 3. Stage 5 Master Bouquet: Sakura Petal Wake + 3D Orbiting Pixel Butterfly!
    if (bouquetStage >= 5 && narutoPos) {
      this.butterflyMesh.visible = true;
      const frame = Math.floor(time * 12) % 2;
      const bfTex = this._getWorldTex('butterfly', this.tex.butterflyFrames[frame], frame);
      if (this.butterflyMesh.material.map !== bfTex) {
        this.butterflyMesh.material.map = bfTex;
        this.butterflyMesh.material.needsUpdate = true;
      }
      const orbitX = narutoPos.x + 0.55 + Math.cos(time * 3.4) * 0.48;
      const orbitY = narutoPos.y + 1.25 + Math.sin(time * 5.2) * 0.28;
      const orbitZ = 0.35 + Math.sin(time * 3.4) * 0.22;
      this.butterflyMesh.position.set(orbitX, orbitY, orbitZ);
      this.butterflyMesh.rotation.z = Math.sin(time * 3.4) * 0.22;

      this._petalSpawnAccum += clampedDt * (isRunning ? 14 : 4.5);
      while (this._petalSpawnAccum >= 1) {
        this._petalSpawnAccum -= 1;
        const petalTex = this._getWorldTex('petal', this.tex.petal);
        this._spawnParticle({
          x: narutoPos.x + 0.25 + (Math.random() - 0.5) * 0.35,
          y: narutoPos.y + 0.85 + Math.random() * 0.55,
          z: 0.22 + (Math.random() - 0.5) * 0.25,
          vx: (isRunning ? -2.2 : -0.3) + (Math.random() - 0.5) * 0.8,
          vy: 0.25 + (Math.random() - 0.5) * 0.6,
          vz: (Math.random() - 0.5) * 0.4,
          gravity: -1.1,
          size: 0.2,
          endSize: 0.1,
          life: 0.95 + Math.random() * 0.35,
          texture: petalTex,
          color: Math.random() > 0.3 ? '#fda4af' : '#fef08a',
          spin: (Math.random() - 0.5) * 5.0,
        });
      }
    } else {
      this.butterflyMesh.visible = false;
    }

    // 4. Ambient biome forest motes & drifting leaves
    const span = 24.0;
    const moteColor = this._tmpMoteColor.setRGB(
      this._moteColorThicket.r * biomeWeights.thicket +
        this._moteColorGlade.r * biomeWeights.glade +
        this._moteColorLake.r * biomeWeights.lake,
      this._moteColorThicket.g * biomeWeights.thicket +
        this._moteColorGlade.g * biomeWeights.glade +
        this._moteColorLake.g * biomeWeights.lake,
      this._moteColorThicket.b * biomeWeights.thicket +
        this._moteColorGlade.b * biomeWeights.glade +
        this._moteColorLake.b * biomeWeights.lake
    );

    for (let i = 0; i < this.ambientMotes.length; i++) {
      const m = this.ambientMotes[i];
      const driftX = m.baseX + time * m.speedX + Math.sin(time * 0.9 + m.phase) * 0.45;
      const wrapped = ((driftX - cameraX) % span + span) % span;
      m.mesh.position.x = cameraX + wrapped - span * 0.5;
      m.mesh.position.y = m.baseY + Math.sin(time * 1.4 + m.phase) * 0.28;
      m.mesh.position.z = m.z;

      if (m.isLeaf) {
        m.mesh.rotation.z = time * 1.8 + m.phase;
        m.mat.opacity = 0.25 + biomeWeights.glade * 0.55 + biomeWeights.lake * 0.2;
      } else {
        m.mat.color.copy(moteColor);
        m.mat.opacity = (0.35 + 0.35 * Math.sin(time * 2.6 + m.phase)) * (0.65 + biomeWeights.glade * 0.35);
      }
    }
  }

  dispose() {
    this.planeGeom.dispose();
    this.ringGeom.dispose();
    Object.values(this.tex).forEach((v) => {
      if (Array.isArray(v)) v.forEach((t) => t.dispose());
      else if (v && v.dispose) v.dispose();
    });
  }
}
