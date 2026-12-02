import * as THREE from 'three';
import { BIOMES, RUN_DISTANCE } from '../constants.js';
import { ParallaxForest } from './ParallaxForest.js';
import { GodRays } from './GodRays.js';
import { WaterMirror } from './WaterMirror.js';
import { Particles3D } from './Particles3D.js';

// 12 gameplay units = 1.0 3D scene unit (Naruto 13u body -> ~1.08u inside 1.92u pixel quad)
export const GAMEPLAY_TO_SCENE = 1 / 12;

function makeFallbackTex(w, h, drawFn) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  drawFn(ctx, w, h);
  const tex = new THREE.CanvasTexture(canvas);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createWorldFallbackTextures() {
  const root = makeFallbackTex(32, 28, (ctx) => {
    ctx.fillStyle = '#2b1508';
    ctx.fillRect(4, 14, 24, 12);
    ctx.fillRect(9, 6, 12, 14);
    ctx.fillStyle = '#6b3a19';
    ctx.fillRect(6, 15, 20, 9);
    ctx.fillRect(11, 8, 9, 10);
    ctx.fillStyle = '#9a5b2d';
    ctx.fillRect(12, 9, 4, 8);
  });

  const rock = makeFallbackTex(48, 40, (ctx) => {
    // Jagged twin-peak warm volcanic/rust-terracotta hazard crag (zero green moss!)
    ctx.fillStyle = '#140a0a';
    ctx.beginPath();
    ctx.moveTo(4, 37);
    ctx.lineTo(10, 16);
    ctx.lineTo(19, 4);
    ctx.lineTo(27, 17);
    ctx.lineTo(35, 7);
    ctx.lineTo(44, 37);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#4a2825';
    ctx.beginPath();
    ctx.moveTo(7, 35);
    ctx.lineTo(12, 17);
    ctx.lineTo(19, 7);
    ctx.lineTo(27, 19);
    ctx.lineTo(35, 10);
    ctx.lineTo(41, 35);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#7c4338';
    ctx.fillRect(12, 16, 14, 18);
    ctx.fillStyle = '#c26d53';
    ctx.fillRect(14, 11, 7, 14);
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(17, 8, 3, 7);
    ctx.fillRect(33, 11, 3, 6);
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(18, 7, 2, 3);
    ctx.fillRect(34, 10, 2, 2);
  });

  const flower = makeFallbackTex(24, 24, (ctx) => {
    ctx.fillStyle = '#16a34a';
    ctx.fillRect(11, 12, 2, 10);
    ctx.fillStyle = '#fb7185';
    ctx.fillRect(7, 5, 10, 10);
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(10, 8, 4, 4);
  });

  const glow = makeFallbackTex(32, 32, (ctx, w, h) => {
    const grad = ctx.createRadialGradient(w / 2, h / 2, 1, w / 2, h / 2, w / 2);
    grad.addColorStop(0, 'rgba(255, 250, 210, 0.9)');
    grad.addColorStop(0.5, 'rgba(255, 210, 150, 0.35)');
    grad.addColorStop(1, 'rgba(255, 210, 150, 0.0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
  });

  const shadow = makeFallbackTex(32, 16, (ctx, w, h) => {
    const grad = ctx.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, w / 2);
    grad.addColorStop(0, 'rgba(10, 15, 24, 0.68)');
    grad.addColorStop(0.65, 'rgba(10, 15, 24, 0.32)');
    grad.addColorStop(1, 'rgba(10, 15, 24, 0.0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
  });

  const frog = makeFallbackTex(36, 30, (ctx) => {
    ctx.fillStyle = '#14532d';
    ctx.fillRect(6, 12, 24, 15);
    ctx.fillStyle = '#22c55e';
    ctx.fillRect(8, 10, 20, 14);
    ctx.fillStyle = '#bbf7d0';
    ctx.fillRect(11, 16, 14, 7);
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(10, 7, 5, 5);
    ctx.fillRect(21, 7, 5, 5);
  });

  const bee = makeFallbackTex(32, 28, (ctx) => {
    ctx.fillStyle = '#e0f2fe';
    ctx.fillRect(9, 4, 6, 7);
    ctx.fillRect(17, 4, 6, 7);
    ctx.fillStyle = '#1c1917';
    ctx.fillRect(7, 11, 18, 12);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(9, 12, 4, 10);
    ctx.fillRect(17, 12, 4, 10);
  });

  const banana = makeFallbackTex(32, 22, (ctx) => {
    ctx.fillStyle = '#1c1917';
    ctx.fillRect(4, 11, 24, 8);
    ctx.fillRect(13, 4, 6, 9);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(6, 12, 20, 5);
    ctx.fillRect(14, 6, 4, 8);
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(8, 13, 15, 2);
  });

  return { root, rock, flower, glow, shadow, frog, bee, banana };
}

// Custom 3D Glossy Wet Mud Puddle Shader with expanding faceplant splash rings
const MUD_PUDDLE_VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const MUD_PUDDLE_FRAGMENT = /* glsl */ `
  uniform float uTime;
  uniform float uSplashAge;

  varying vec2 vUv;

  void main() {
    vec2 p = (vUv - 0.5) * 2.0;
    // Irregular organic pixel-quantized puddle shape
    vec2 qp = floor(p * 24.0) / 24.0;
    float angle = atan(qp.y, qp.x);
    float wobble = 0.86 + 0.09 * sin(angle * 3.0 + 0.8) + 0.06 * cos(angle * 5.0 - 0.4);
    float dist = length(qp * vec2(1.0, 1.15)) / wobble;

    if (dist > 1.0) discard;

    // Dark muddy rim -> glossy chocolate interior -> sky specular sheen
    vec3 rimCol = vec3(0.18, 0.10, 0.05);
    vec3 coreCol = vec3(0.32, 0.18, 0.09);
    vec3 specCol = vec3(0.62, 0.68, 0.72);

    vec3 col = mix(coreCol, rimCol, smoothstep(0.68, 0.98, dist));

    // Glossy wet sheen band (strict edge0 < edge1 for ANGLE/GLSL ES)
    float sheen = (1.0 - smoothstep(0.0, 0.25, abs(qp.y + 0.18 + sin(qp.x * 5.0 + uTime * 1.6) * 0.06)))
                * (1.0 - smoothstep(0.35, 0.82, abs(qp.x)));
    col = mix(col, specCol, sheen * 0.42);

    // Dynamic concentric mud waves when Naruto faceplants!
    if (uSplashAge >= 0.0 && uSplashAge < 1.5) {
      float ringR = uSplashAge * 1.35;
      float ring = exp(-pow((dist - ringR) * 7.0, 2.0)) * (1.0 - uSplashAge / 1.5);
      col += vec3(0.35, 0.22, 0.12) * ring * 0.9;
    }

    gl_FragColor = vec4(col, 0.97);
  }
`;

/**
 * Main Three.js HD-2D 2.5D Diorama World Scene.
 * Coordinates PerspectiveCamera framing/cutscene dolly, 3-biome atmospheric morphing,
 * ParallaxForest, GodRays, WaterMirror planar reflection, glossy 3D mud puddles,
 * pooled world obstacles & flowers, character sprites, and 3D particles.
 */
export class WorldScene {
  constructor({ container, spriteAtlas = null } = {}) {
    this.container = container || document.getElementById('app') || document.body;
    this.atlas = spriteAtlas;
    this.time = 0;

    // 1. WebGLRenderer setup (resilient in hardware GPU & headless SwiftShader)
    this.renderer = null;
    this.canvas = null;
    this._initRenderer();

    // 2. Scene, Fog & Cinematic PerspectiveCamera
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#162840');
    this.scene.fog = new THREE.FogExp2('#2c5f7d', 0.024);

    const initW = this.container.clientWidth || window.innerWidth || 1280;
    const initH = this.container.clientHeight || window.innerHeight || 720;

    this.camera = new THREE.PerspectiveCamera(38, initW / Math.max(1, initH), 0.1, 110);
    this.cameraPos = new THREE.Vector3(2.4, 2.26, 8.85);
    this.cameraLookAt = new THREE.Vector3(2.4, 2.18, 0.0);
    this.camera.position.copy(this.cameraPos);
    this.camera.lookAt(this.cameraLookAt);

    // Subtle lighting for depth cues
    this.ambientLight = new THREE.AmbientLight('#ffffff', 1.0);
    this.scene.add(this.ambientLight);

    // 3. Subsystems
    const lakeStartSceneX = BIOMES.lake.start * GAMEPLAY_TO_SCENE;
    const sasukeSceneX = RUN_DISTANCE * GAMEPLAY_TO_SCENE;
    this.waterY = -0.28;

    this.forest = new ParallaxForest(this.scene, { lakeStartSceneX, sasukeSceneX });
    this.godRays = new GodRays(this.scene);
    this.waterMirror = new WaterMirror(this.scene, {
      waterY: this.waterY,
      shoreZ: 0.16,
      lakeStartSceneX,
    });
    this.waterMirror.setSize(initW, initH);

    this.particles = new Particles3D(this.scene, this.atlas);
    this.fallbacks = createWorldFallbackTextures();

    // 4. Characters (Naruto, Sasuke, Ground Shadows, Handoff Bouquet)
    this._initActors(sasukeSceneX);

    // 5. Dynamic Obstacle, Mud Puddle & Collectible Flower Pools
    this.obstacleMeshes = new Map();
    this.puddleFloorMeshes = new Map();
    this.flowerMeshes = new Map();
    this._sharedUnitQuad = new THREE.PlaneGeometry(1, 1);
    this._sharedPuddleQuad = new THREE.PlaneGeometry(1, 1);
    this._sharedPuddleQuad.rotateX(-Math.PI / 2);

    // Camera shake state
    this._shakeTimeLeft = 0;
    this._shakeDuration = 0.3;
    this._shakeIntensity = 0;

    // Projection scratch vector
    this._projVec = new THREE.Vector3();

    this._onResize = () => this.resize();
    window.addEventListener('resize', this._onResize);
  }

  _initRenderer() {
    try {
      this.renderer = new THREE.WebGLRenderer({
        antialias: true,
        powerPreference: 'high-performance',
        alpha: false,
      });
      this.renderer.outputColorSpace = THREE.SRGBColorSpace;
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      const w = this.container.clientWidth || window.innerWidth || 1280;
      const h = this.container.clientHeight || window.innerHeight || 720;
      this.renderer.setSize(w, h);
      this.canvas = this.renderer.domElement;
      this.canvas.dataset.testid = 'game-canvas';
      // Insert canvas behind UI overlays
      this.container.insertBefore(this.canvas, this.container.firstChild);
    } catch {
      // Fallback placeholder canvas if WebGL is completely unavailable
      this.canvas = document.createElement('canvas');
      this.canvas.width = 1280;
      this.canvas.height = 720;
      this.container.insertBefore(this.canvas, this.container.firstChild);
    }
  }

  _initActors(sasukeSceneX) {
    this.actorGroup = new THREE.Group();
    this.actorGroup.name = 'ActorsGroup';
    this.scene.add(this.actorGroup);

    const charQuadSize = 1.92;
    this.charQuadSize = charQuadSize;
    const charGeom = new THREE.PlaneGeometry(charQuadSize, charQuadSize);

    // Naruto 3D Sprite
    this.narutoMat = new THREE.MeshBasicMaterial({
      transparent: true,
      alphaTest: 0.04,
      side: THREE.DoubleSide,
    });
    this.narutoMesh = new THREE.Mesh(charGeom, this.narutoMat);
    this.narutoMesh.position.set(0, 0.79, 0.24);
    this.narutoMesh.renderOrder = 14;
    this.actorGroup.add(this.narutoMesh);

    // Sasuke 3D Sprite waiting by the Mirror Lake
    this.sasukeMat = new THREE.MeshBasicMaterial({
      transparent: true,
      alphaTest: 0.04,
      side: THREE.DoubleSide,
    });
    this.sasukeMesh = new THREE.Mesh(charGeom, this.sasukeMat);
    this.sasukeMesh.position.set(sasukeSceneX, 0.79, 0.22);
    this.sasukeMesh.renderOrder = 13;
    this.actorGroup.add(this.sasukeMesh);

    // Auxiliary Held Bouquet Sprite for Sasuke during kiss/hand-hold after bouquet handoff
    this.sasukeBouquetMat = new THREE.MeshBasicMaterial({
      transparent: true,
      alphaTest: 0.04,
      side: THREE.DoubleSide,
    });
    this.sasukeBouquetMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.76, 0.76), this.sasukeBouquetMat);
    this.sasukeBouquetMesh.visible = false;
    this.sasukeBouquetMesh.renderOrder = 14;
    this.actorGroup.add(this.sasukeBouquetMesh);

    // Soft Ground Contact Oval Shadows
    const shadowGeom = new THREE.PlaneGeometry(1.05, 0.42);
    shadowGeom.rotateX(-Math.PI / 2);

    this.narutoShadowMat = new THREE.MeshBasicMaterial({
      map: this.fallbacks.shadow,
      transparent: true,
      depthWrite: false,
      opacity: 0.65,
    });
    this.narutoShadow = new THREE.Mesh(shadowGeom, this.narutoShadowMat);
    this.narutoShadow.position.set(0, 0.02, 0.22);
    this.narutoShadow.renderOrder = 11;
    this.actorGroup.add(this.narutoShadow);

    this.sasukeShadowMat = new THREE.MeshBasicMaterial({
      map: this.fallbacks.shadow,
      transparent: true,
      depthWrite: false,
      opacity: 0.65,
    });
    this.sasukeShadow = new THREE.Mesh(shadowGeom, this.sasukeShadowMat);
    this.sasukeShadow.position.set(sasukeSceneX, 0.02, 0.22);
    this.sasukeShadow.renderOrder = 11;
    this.actorGroup.add(this.sasukeShadow);
  }

  setAtlas(spriteAtlas) {
    this.atlas = spriteAtlas;
    this.particles.setAtlas(spriteAtlas);
  }

  resize() {
    const w = this.container.clientWidth || window.innerWidth || 1280;
    const h = this.container.clientHeight || window.innerHeight || 720;
    this.camera.aspect = w / Math.max(1, h);
    this.camera.updateProjectionMatrix();
    if (this.renderer) {
      this.renderer.setSize(w, h);
    }
    this.waterMirror.setSize(w, h);
  }

  triggerCameraShake(intensity = 0.24, duration = 0.34) {
    this._shakeIntensity = Math.max(this._shakeIntensity, intensity);
    this._shakeDuration = Math.max(0.05, duration);
    this._shakeTimeLeft = this._shakeDuration;
  }

  triggerMudSplashAt(gameplayX) {
    const sx = gameplayX * GAMEPLAY_TO_SCENE;
    this.particles.emitMudSplash(sx, 0.05, 0.28);
    this.triggerCameraShake(0.28, 0.38);

    // Trigger dynamic ripple shader on closest glossy mud puddle
    let closestEntry = null;
    let bestDist = Infinity;
    for (const entry of this.puddleFloorMeshes.values()) {
      const d = Math.abs(entry.mesh.position.x - sx);
      if (d < bestDist) {
        bestDist = d;
        closestEntry = entry;
      }
    }
    if (closestEntry && bestDist < 3.5) {
      closestEntry.splashStartTime = this.time;
    }
  }

  triggerDoubleJumpFx(gameplayX, gameplayY) {
    this.particles.emitDoubleJump(
      gameplayX * GAMEPLAY_TO_SCENE,
      gameplayY * GAMEPLAY_TO_SCENE + 0.35,
      0.26
    );
  }

  triggerFlowerPickupFx(gameplayX, gameplayY, flowerType) {
    this.particles.emitFlowerPickup(
      gameplayX * GAMEPLAY_TO_SCENE,
      gameplayY * GAMEPLAY_TO_SCENE + 0.35,
      0.25,
      flowerType
    );
  }

  triggerFlowerDropFx(gameplayX, gameplayY = 0, flowerType = 'sunflower') {
    this.particles.emitFlowerDrop(
      gameplayX * GAMEPLAY_TO_SCENE,
      gameplayY * GAMEPLAY_TO_SCENE + 0.35,
      0.28,
      flowerType
    );
    this.triggerCameraShake(0.15, 0.24);
  }

  triggerFrogBounceFx(gameplayX, gameplayY = 0) {
    this.particles.emitFrogBounce(
      gameplayX * GAMEPLAY_TO_SCENE,
      gameplayY * GAMEPLAY_TO_SCENE + 0.06,
      0.26
    );
  }

  triggerBeeStingFx(gameplayX, gameplayY = 0) {
    this.particles.emitBeeSting(
      gameplayX * GAMEPLAY_TO_SCENE,
      gameplayY * GAMEPLAY_TO_SCENE + 0.85,
      0.27
    );
  }

  triggerBananaSlipFx(gameplayX, gameplayY = 0) {
    this.particles.emitBananaSlip(
      gameplayX * GAMEPLAY_TO_SCENE,
      gameplayY * GAMEPLAY_TO_SCENE + 0.1,
      0.27
    );
  }

  triggerEndingParticles(kind = 'hearts', { count = 8 } = {}) {
    const midX = (this.narutoMesh.position.x + this.sasukeMesh.position.x) * 0.5;
    if (kind === 'sparkles' || kind === 'petals') {
      this.particles.emitSparkles(midX, 1.55, 0.28, count);
      if (kind === 'petals') {
        this.particles.emitFlowerPickup(midX, 1.35, 0.28, 'sakura');
      }
    } else if (kind === 'mud_drip') {
      this.particles.emitMudSplash(this.narutoMesh.position.x, 0.25, 0.28);
    } else {
      this.particles.emitHearts(midX, 1.65, 0.28, count);
    }
    this.waterMirror.triggerRipple(midX, 0.85);
  }

  /**
   * Projects Naruto or Sasuke head position to viewport percentages for UIManager speech bubbles.
   */
  getActorScreenPercent(actor = 'naruto') {
    const targetMesh = actor === 'sasuke' ? this.sasukeMesh : this.narutoMesh;
    this._projVec.set(targetMesh.position.x, targetMesh.position.y + 0.92, targetMesh.position.z);
    this._projVec.project(this.camera);

    const xPercent = THREE.MathUtils.clamp((this._projVec.x * 0.5 + 0.5) * 100, 14, 86);
    const yPercent = THREE.MathUtils.clamp((-this._projVec.y * 0.5 + 0.5) * 100, 16, 72);
    return { xPercent, yPercent };
  }

  _computeBiomeWeights(distance) {
    const d = Math.max(0, Number(distance) || 0);
    const b1End = BIOMES.thicket.end; // 1680
    const b2End = BIOMES.glade.end; // 3456
    const blendHalf = 210;

    const toGlade = THREE.MathUtils.smoothstep(d, b1End - blendHalf, b1End + blendHalf);
    const toLake = THREE.MathUtils.smoothstep(d, b2End - blendHalf, b2End + blendHalf);

    const thicket = 1.0 - toGlade;
    const glade = toGlade * (1.0 - toLake);
    const lake = toLake;
    return { thicket, glade, lake };
  }

  _getWorldItemTex(type, frame = 0, fallback) {
    if (this.atlas?.worldItems?.getTexture) {
      try {
        const t = this.atlas.worldItems.getTexture(type, frame);
        if (t) return t;
      } catch {
        // Use fallback
      }
    }
    return fallback;
  }

  _syncObstaclesAndFlowers(stateSnapshot) {
    const camX = this.cameraPos.x;
    const minVisX = camX - 14;
    const maxVisX = camX + 16;

    const obstacles = stateSnapshot.obstacles || [];
    const seenObsIds = new Set();

    for (let i = 0; i < obstacles.length; i++) {
      const obs = obstacles[i];
      const sx = obs.x * GAMEPLAY_TO_SCENE;
      if (sx < minVisX || sx > maxVisX) continue;

      // Banana peel disappears from ground once slipped on (emitBananaSlip kicks it flying!)
      if (obs.type === 'banana_peel' && obs.hit) {
        continue;
      }
      seenObsIds.add(obs.id);

      if (obs.type === 'puddle') {
        // 3D Glossy Wet Mud Puddle Shader Plane on ground
        let entry = this.puddleFloorMeshes.get(obs.id);
        if (!entry) {
          const mat = new THREE.ShaderMaterial({
            vertexShader: MUD_PUDDLE_VERTEX,
            fragmentShader: MUD_PUDDLE_FRAGMENT,
            transparent: true,
            depthWrite: false,
            uniforms: {
              uTime: { value: 0 },
              uSplashAge: { value: -1 },
            },
          });
          const mesh = new THREE.Mesh(this._sharedPuddleQuad, mat);
          mesh.scale.set(Math.max(1.85, (obs.width || 22) * GAMEPLAY_TO_SCENE * 1.12), 1, 0.82);
          mesh.position.set(sx, 0.025, 0.22);
          mesh.renderOrder = 11;
          this.scene.add(mesh);

          const rimMat = new THREE.MeshBasicMaterial({
            map: this._getWorldItemTex('puddle', 0, this.fallbacks.root),
            transparent: true,
            alphaTest: 0.05,
          });
          const rimMesh = new THREE.Mesh(this._sharedUnitQuad, rimMat);
          rimMesh.scale.set(Math.max(1.85, (obs.width || 22) * GAMEPLAY_TO_SCENE * 1.08), 0.36, 1);
          rimMesh.position.set(sx, 0.06, 0.29);
          rimMesh.renderOrder = 12;
          this.scene.add(rimMesh);

          entry = { mesh, mat, rimMesh, rimMat, splashStartTime: -999 };
          this.puddleFloorMeshes.set(obs.id, entry);
        }

        entry.mat.uniforms.uTime.value = this.time;
        entry.mat.uniforms.uSplashAge.value =
          entry.splashStartTime > -100 ? this.time - entry.splashStartTime : -1;
        entry.rimMat.map = this._getWorldItemTex('puddle', 0, this.fallbacks.root);
      } else {
        // Root, Jagged Rock, Frog Spring, Angry Bee, or Banana Peel 3D Billboard
        let entry = this.obstacleMeshes.get(obs.id);
        if (!entry) {
          const fallback =
            obs.type === 'rock'
              ? this.fallbacks.rock
              : obs.type === 'frog_spring'
                ? this.fallbacks.frog
                : obs.type === 'angry_bee'
                  ? this.fallbacks.bee
                  : obs.type === 'banana_peel'
                    ? this.fallbacks.banana
                    : this.fallbacks.root;

          const mat = new THREE.MeshBasicMaterial({
            map: this._getWorldItemTex(obs.type, 0, fallback),
            transparent: true,
            alphaTest: 0.05,
          });
          const mesh = new THREE.Mesh(this._sharedUnitQuad, mat);

          let w = 0.86;
          let h = 0.78;
          let zPos = 0.21;
          let order = 12;
          if (obs.type === 'rock') {
            w = 1.04;
            h = 0.92;
            zPos = 0.24;
            order = 14;
          } else if (obs.type === 'frog_spring') {
            w = 0.98;
            h = 0.82;
            zPos = 0.24;
            order = 13;
          } else if (obs.type === 'angry_bee') {
            w = 0.8;
            h = 0.72;
            zPos = 0.25;
            order = 14;
          } else if (obs.type === 'banana_peel') {
            w = 0.84;
            h = 0.56;
            zPos = 0.25;
            order = 14;
          }

          mesh.scale.set(w, h, 1);
          mesh.position.set(sx, h * 0.45, zPos);
          mesh.renderOrder = order;
          this.scene.add(mesh);

          let shadowMesh = null;
          if (obs.type === 'rock' || obs.type === 'frog_spring' || obs.type === 'banana_peel') {
            const shadowMat = new THREE.MeshBasicMaterial({
              map: this.fallbacks.shadow,
              transparent: true,
              depthWrite: false,
              opacity: 0.7,
            });
            shadowMesh = new THREE.Mesh(this._sharedPuddleQuad, shadowMat);
            const sw = obs.type === 'banana_peel' ? 0.8 : 1.02;
            const sd = obs.type === 'banana_peel' ? 0.34 : 0.42;
            shadowMesh.scale.set(sw, 1, sd);
            shadowMesh.position.set(sx, 0.02, 0.23);
            shadowMesh.renderOrder = 11;
            this.scene.add(shadowMesh);
          }

          let glowMesh = null;
          let glowMat = null;
          if (obs.type === 'angry_bee') {
            glowMat = new THREE.MeshBasicMaterial({
              map: this.fallbacks.glow,
              color: '#facc15',
              transparent: true,
              depthWrite: false,
              blending: THREE.AdditiveBlending,
              opacity: 0.4,
            });
            glowMesh = new THREE.Mesh(this._sharedUnitQuad, glowMat);
            glowMesh.scale.set(1.25, 1.25, 1);
            glowMesh.renderOrder = 13;
            this.scene.add(glowMesh);
          }

          entry = { mesh, mat, shadowMesh, glowMesh, glowMat, type: obs.type, w, h, seedIdx: i };
          this.obstacleMeshes.set(obs.id, entry);
        }

        const fallback =
          entry.type === 'rock'
            ? this.fallbacks.rock
            : entry.type === 'frog_spring'
              ? this.fallbacks.frog
              : entry.type === 'angry_bee'
                ? this.fallbacks.bee
                : entry.type === 'banana_peel'
                  ? this.fallbacks.banana
                  : this.fallbacks.root;

        let animFrame = 0;
        if (entry.type === 'frog_spring') {
          animFrame = Math.floor(this.time * 5 + entry.seedIdx) % 4;
          entry.mesh.position.set(sx, entry.h * 0.44, 0.24);
        } else if (entry.type === 'angry_bee') {
          animFrame = Math.floor(this.time * 16) % 4;
          const beeSy = (obs.y ?? 18) * GAMEPLAY_TO_SCENE + 0.34;
          entry.mesh.position.set(sx, beeSy, 0.25);
          if (entry.glowMesh) {
            entry.glowMesh.visible = true;
            entry.glowMesh.position.set(sx, beeSy, 0.22);
            entry.glowMat.opacity = 0.34 + 0.14 * Math.sin(this.time * 10 + entry.seedIdx);
          }
        } else if (entry.type === 'banana_peel') {
          entry.mesh.position.set(sx, 0.25, 0.25);
        } else {
          entry.mesh.position.set(sx, entry.h * 0.45, entry.type === 'rock' ? 0.24 : 0.21);
        }

        if (entry.shadowMesh) {
          entry.shadowMesh.position.x = sx;
        }
        entry.mat.map = this._getWorldItemTex(entry.type, animFrame, fallback);
      }
    }

    // Hide/recycle out-of-range obstacles
    for (const [id, entry] of this.obstacleMeshes.entries()) {
      const vis = seenObsIds.has(id);
      entry.mesh.visible = vis;
      if (entry.shadowMesh) {
        entry.shadowMesh.visible = vis;
      }
      if (entry.glowMesh) {
        entry.glowMesh.visible = vis;
      }
    }
    for (const [id, entry] of this.puddleFloorMeshes.entries()) {
      const vis = seenObsIds.has(id);
      entry.mesh.visible = vis;
      entry.rimMesh.visible = vis;
    }

    // Collectible Flowers + Luminous HD-2D Halos + High Branch Positions
    const flowers = stateSnapshot.flowers || [];
    const seenFlowerIds = new Set();
    const highFlowerPositions = [];
    const flowerAnimFrame = Math.floor(this.time * 5) % 4;

    for (let i = 0; i < flowers.length; i++) {
      const f = flowers[i];
      const sx = f.x * GAMEPLAY_TO_SCENE;
      const baseSy = f.y * GAMEPLAY_TO_SCENE + 0.34;
      const inWindow = sx >= minVisX && sx <= maxVisX;

      if (inWindow && (f.highBranch || f.y >= 34)) {
        highFlowerPositions.push({ x: sx, y: baseSy });
      }

      if (!inWindow || f.collected) continue;
      seenFlowerIds.add(f.id);

      let entry = this.flowerMeshes.get(f.id);
      if (!entry) {
        const mat = new THREE.MeshBasicMaterial({
          map: this._getWorldItemTex(f.type, 0, this.fallbacks.flower),
          transparent: true,
          alphaTest: 0.05,
        });
        const mesh = new THREE.Mesh(this._sharedUnitQuad, mat);
        const size = f.value >= 2 ? 0.72 : 0.6;
        mesh.scale.set(size, size, 1);
        mesh.renderOrder = 13;
        this.scene.add(mesh);

        const glowColor =
          f.type === 'sakura'
            ? '#fda4af'
            : f.type === 'uchiha_iris'
              ? '#818cf8'
              : '#fde047';
        const glowMat = new THREE.MeshBasicMaterial({
          map: this.fallbacks.glow,
          color: glowColor,
          transparent: true,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
          opacity: f.value >= 2 ? 0.72 : 0.42,
        });
        const glowMesh = new THREE.Mesh(this._sharedUnitQuad, glowMat);
        glowMesh.scale.set(size * 1.9, size * 1.9, 1);
        glowMesh.renderOrder = 12;
        this.scene.add(glowMesh);

        entry = { mesh, mat, glowMesh, glowMat, type: f.type, phase: i * 0.9 };
        this.flowerMeshes.set(f.id, entry);
      }

      const bob = Math.sin(this.time * 3.6 + entry.phase) * 0.07;
      entry.mesh.visible = true;
      entry.mesh.position.set(sx, baseSy + bob, 0.22);
      entry.mat.map = this._getWorldItemTex(entry.type, flowerAnimFrame, this.fallbacks.flower);

      entry.glowMesh.visible = true;
      entry.glowMesh.position.set(sx, baseSy + bob, 0.19);
      entry.glowMat.opacity = (f.value >= 2 ? 0.58 : 0.34) + 0.16 * Math.sin(this.time * 4.2 + entry.phase);
    }

    for (const [id, entry] of this.flowerMeshes.entries()) {
      if (!seenFlowerIds.has(id)) {
        entry.mesh.visible = false;
        entry.glowMesh.visible = false;
      }
    }

    return highFlowerPositions;
  }

  _updateActorsAndCamera(dt, stateSnapshot, cutsceneFrame) {
    const sasukeBaseX = (stateSnapshot.sasukeWorldX || RUN_DISTANCE) * GAMEPLAY_TO_SCENE;
    // Anchor cutscene center at sasukeBaseX + 2.3 so Naruto at RUN_DISTANCE (offset -2.3) has zero snap!
    const meetingAnchorX = sasukeBaseX + 2.3;
    const inCutscene =
      (stateSnapshot.phase === 'cutscene' || stateSnapshot.phase === 'ended') && Boolean(cutsceneFrame);

    let narutoX = stateSnapshot.distance * GAMEPLAY_TO_SCENE;
    let narutoY = stateSnapshot.narutoY * GAMEPLAY_TO_SCENE;
    let sasukeX = meetingAnchorX + 0.8;

    let narutoPose = stateSnapshot.animState || 'idle';
    let narutoFrame = stateSnapshot.animFrame || 0;
    let sasukePose = 'idle_wait';
    let sasukeFrame = Math.floor(this.time * 3) % 4;
    let bouquetOnSasuke = false;
    let cheekWiped = false;
    let cameraZoom = 1.0;

    if (inCutscene) {
      narutoPose = cutsceneFrame.narutoPose || 'idle';
      narutoFrame = cutsceneFrame.narutoFrame ?? 0;
      sasukePose = cutsceneFrame.sasukePose || 'idle_wait';
      sasukeFrame = cutsceneFrame.sasukeFrame ?? 0;
      bouquetOnSasuke = Boolean(cutsceneFrame.bouquetOnSasuke);
      cheekWiped = Boolean(cutsceneFrame.cheekWiped);
      cameraZoom = Number(cutsceneFrame.cameraZoom) || 1.15;

      const nOff = Number(cutsceneFrame.narutoOffsetX ?? -0.6);
      const sOff = Number(cutsceneFrame.sasukeOffsetX ?? 0.6);
      narutoX = meetingAnchorX + nOff;
      sasukeX = meetingAnchorX + sOff;
      narutoY = 0;
    }

    // Apply character positions (0.79 aligns row-58 sandals cleanly onto grass at y = 0.0)
    const verticalPoseDip = narutoPose === 'faceplant' ? -0.1 : 0;
    this.narutoMesh.position.set(narutoX, narutoY + 0.79 + verticalPoseDip, 0.25);
    this.sasukeMesh.position.set(sasukeX, 0.79, 0.23);

    // Contact shadows scale down as character jumps
    const shadowScale = THREE.MathUtils.clamp(1.0 - narutoY * 0.22, 0.35, 1.05);
    this.narutoShadow.position.set(narutoX, 0.02, 0.22);
    this.narutoShadow.scale.set(shadowScale, 1, shadowScale);
    this.narutoShadowMat.opacity = 0.65 * shadowScale;
    this.sasukeShadow.position.set(sasukeX, 0.02, 0.22);

    // Update crisp pixel-art character textures from SpriteAtlas
    const dirt = stateSnapshot.dirtLevel || 0;
    const bStage = stateSnapshot.bouquetStage || 0;
    if (this.atlas?.naruto?.getTexture) {
      const narutoHeldStage = bouquetOnSasuke ? 0 : bStage;
      const nTex = this.atlas.naruto.getTexture(narutoPose, narutoFrame, dirt, narutoHeldStage, {
        cheekWiped,
      });
      if (nTex && this.narutoMat.map !== nTex) {
        this.narutoMat.map = nTex;
        this.narutoMat.needsUpdate = true;
      }
    }

    if (this.atlas?.sasuke?.getTexture) {
      const sasukeHeldStage = bouquetOnSasuke ? bStage : 0;
      const sTex = this.atlas.sasuke.getTexture(sasukePose, sasukeFrame, sasukeHeldStage);
      if (sTex && this.sasukeMat.map !== sTex) {
        this.sasukeMat.map = sTex;
        this.sasukeMat.needsUpdate = true;
      }
    }

    // Sasuke's held bouquet is now rendered directly in Sasuke's hand inside sasukeSprites.js
    this.sasukeBouquetMesh.visible = false;

    // Cinematic PerspectiveCamera framing:
    // - Biomes 1 & 2 (lakeWeight ≈ 0): keeps grass shoreline cleanly near bottom ~12% of viewport
    //   (no giant brown underground wall!) while keeping high-branch +2 flowers below the top HUD.
    // - Biome 3 (lakeWeight -> 1): smoothly reveals the foreground Mirror Lake planar reflection!
    const aspect = this.camera.aspect || 16 / 9;
    const narrowZScale = Math.max(0.42, Math.min(1.0, aspect / 1.35));
    const narrowLeadScale = Math.max(0.35, Math.min(1.0, aspect / 1.3));
    const lakeReveal = THREE.MathUtils.smoothstep(
      stateSnapshot.distance,
      BIOMES.glade.end - 180,
      BIOMES.glade.end + 260
    );

    let targetCamX;
    let targetCamY;
    let targetCamZ;
    let targetLookY;

    if (stateSnapshot.phase === 'idle') {
      const idleLead = 2.35 * narrowLeadScale;
      targetCamX = narutoX + idleLead + Math.sin(this.time * 0.45) * 0.3;
      targetCamY = 2.26 + Math.sin(this.time * 0.7) * 0.04;
      targetCamZ = 8.85 / narrowZScale;
      targetLookY = 2.18;
    } else if (inCutscene || stateSnapshot.phase === 'cutscene' || stateSnapshot.phase === 'ended') {
      // Frame Naruto & Sasuke + full glassy Lake Reflection below them!
      const centerPairX = (narutoX + sasukeX) * 0.5;
      targetCamX = centerPairX;
      targetCamY = 1.48;
      targetCamZ = THREE.MathUtils.clamp(8.4 / Math.max(0.85, cameraZoom), 6.2, 8.8) / narrowZScale;
      targetLookY = 0.62;
    } else {
      // Runner framing: lead ahead of Naruto, smoothly transitioning to Mirror Lake framing in Biome 3
      const approachSasuke = THREE.MathUtils.smoothstep(
        stateSnapshot.distance,
        RUN_DISTANCE - 320,
        RUN_DISTANCE
      );
      const baseLead = THREE.MathUtils.lerp(2.85, 1.1, approachSasuke) * narrowLeadScale;
      targetCamX = narutoX + baseLead;

      const forestCamY = 2.28 + narutoY * 0.18;
      const lakeCamY = THREE.MathUtils.lerp(1.82 + narutoY * 0.18, 1.54, approachSasuke);
      targetCamY = THREE.MathUtils.lerp(forestCamY, lakeCamY, lakeReveal);

      const forestLookY = 2.20 + narutoY * 0.14;
      const lakeLookY = THREE.MathUtils.lerp(1.32 + narutoY * 0.14, 0.78, approachSasuke);
      targetLookY = THREE.MathUtils.lerp(forestLookY, lakeLookY, lakeReveal);

      const baseCamZ = THREE.MathUtils.lerp(8.85, 8.35, lakeReveal);
      targetCamZ = baseCamZ / narrowZScale;
    }

    // Snap immediately if camera jumped a huge distance (e.g. forceFinishWith or restart!)
    const jumpDist = Math.abs(targetCamX - this.cameraPos.x);
    const lerpAlpha = jumpDist > 12 ? 1.0 : 1.0 - Math.exp(-Math.min(dt, 0.1) * 7.5);

    this.cameraPos.x = THREE.MathUtils.lerp(this.cameraPos.x, targetCamX, lerpAlpha);
    this.cameraPos.y = THREE.MathUtils.lerp(this.cameraPos.y, targetCamY, lerpAlpha);
    this.cameraPos.z = THREE.MathUtils.lerp(this.cameraPos.z, targetCamZ, lerpAlpha);

    this.cameraLookAt.x = THREE.MathUtils.lerp(this.cameraLookAt.x, targetCamX, lerpAlpha);
    this.cameraLookAt.y = THREE.MathUtils.lerp(this.cameraLookAt.y, targetLookY, lerpAlpha);
    this.cameraLookAt.z = 0;

    // Apply subtle damped camera shake on mud faceplant / rock toe-stub
    let shakeX = 0;
    let shakeY = 0;
    if (this._shakeTimeLeft > 0) {
      this._shakeTimeLeft = Math.max(0, this._shakeTimeLeft - dt);
      const decay = this._shakeTimeLeft / this._shakeDuration;
      const mag = this._shakeIntensity * decay * decay;
      shakeX = Math.sin(this.time * 58) * mag;
      shakeY = Math.cos(this.time * 71) * mag * 0.85;
    }

    this.camera.position.set(
      this.cameraPos.x + shakeX,
      this.cameraPos.y + shakeY,
      this.cameraPos.z
    );
    this.camera.lookAt(
      this.cameraLookAt.x + shakeX * 0.5,
      this.cameraLookAt.y + shakeY * 0.5,
      this.cameraLookAt.z
    );
  }

  /**
   * Main per-frame world update & render.
   */
  update(dt, stateSnapshot, cutsceneFrame = null) {
    const safeDt = Math.min(Math.max(0, Number(dt) || 0), 0.1);
    this.time += safeDt;

    const biomeWeights = this._computeBiomeWeights(stateSnapshot.distance);
    this._updateActorsAndCamera(safeDt, stateSnapshot, cutsceneFrame);

    const highFlowerPositions = this._syncObstaclesAndFlowers(stateSnapshot);

    this.forest.update({
      time: this.time,
      cameraX: this.cameraPos.x,
      biomeWeights,
      highFlowerPositions,
    });

    this.godRays.update({
      time: this.time,
      cameraX: this.cameraPos.x,
      biomeWeights,
    });

    this.particles.update({
      dt: safeDt,
      time: this.time,
      cameraX: this.cameraPos.x,
      biomeWeights,
      narutoPos: this.narutoMesh.position,
      bouquetStage: stateSnapshot.bouquetStage || 0,
      isRunning:
        stateSnapshot.phase === 'running' ||
        stateSnapshot.phase === 'stumbling' ||
        stateSnapshot.phase === 'sliding',
    });

    if (!this.renderer) return;

    // Biome 3 Planar Reflection Pass -> WaterMirror GLSL ripple shader -> Main Pass
    this.waterMirror.updateAndRenderReflection({
      renderer: this.renderer,
      camera: this.camera,
      cameraLookAt: this.cameraLookAt,
      time: this.time,
      lakeWeight: biomeWeights.lake,
      hideDuringReflection: this.forest.getSubmergedMeshes(),
    });

    this.renderer.render(this.scene, this.camera);
  }

  dispose() {
    window.removeEventListener('resize', this._onResize);
    this.forest.dispose();
    this.godRays.dispose();
    this.waterMirror.dispose();
    this.particles.dispose();
    if (this.renderer) {
      this.renderer.dispose();
    }
  }
}
