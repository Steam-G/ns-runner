import * as THREE from 'three';

const GOD_RAYS_VERTEX = /* glsl */ `
  varying vec2 vUv;
  varying float vWorldY;

  void main() {
    vUv = uv;
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vWorldY = worldPos.y;
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

const GOD_RAYS_FRAGMENT = /* glsl */ `
  uniform float uTime;
  uniform vec3 uColor;
  uniform float uIntensity;
  uniform float uSeed;

  varying vec2 vUv;
  varying float vWorldY;

  void main() {
    // Soft bell-curve across beam width
    float edgeFade = sin(clamp(vUv.x, 0.0, 1.0) * 3.14159265);
    edgeFade = pow(max(edgeFade, 0.0), 1.65);

    // Subtle multi-shaft internal streaks (canopy leaf gaps)
    float streakA = 0.65 + 0.35 * sin(vUv.x * 16.0 + uSeed * 6.28 + uTime * 0.45);
    float streakB = 0.78 + 0.22 * sin(vUv.x * 29.0 - uSeed * 3.7 + uTime * 0.8);

    // Fade gently at canopy top and near ground path (strict edge0 < edge1 for ANGLE/GLSL ES)
    float topFade = 1.0 - smoothstep(0.72, 1.0, vUv.y);
    float bottomFade = smoothstep(0.0, 0.28, vUv.y);

    // Subtle HD-2D stepped light banding for pixel-art harmony
    float rawAlpha = edgeFade * streakA * streakB * topFade * bottomFade;
    float banded = mix(rawAlpha, floor(rawAlpha * 14.0) / 14.0, 0.22);

    float shimmer = 0.9 + 0.1 * sin(uTime * 1.3 + uSeed * 10.0);
    float alpha = banded * uIntensity * shimmer;

    if (alpha < 0.004) discard;
    gl_FragColor = vec4(uColor, alpha);
  }
`;

/**
 * Volumetric additive light shafts swaying through the forest canopy.
 * Morphs color & intensity across Thicket (cool cyan shafts),
 * Glade (rich golden Konoha sunbeams), and Lake (serene twilight glow).
 */
export class GodRays {
  constructor(scene) {
    this.group = new THREE.Group();
    this.group.name = 'GodRaysGroup';
    scene.add(this.group);

    this.beams = [];
    this._tmpColor = new THREE.Color();
    this._colorThicket = new THREE.Color('#74d8f7');
    this._colorGlade = new THREE.Color('#ffe47a');
    this._colorLake = new THREE.Color('#b8f2d8');

    // Create repeating pool of angled light cones spanning the visible camera window
    const beamConfigs = [
      { offsetX: -8.5, z: -5.2, width: 2.9, height: 11.5, angle: -0.44, weight: 0.85, seed: 0.13 },
      { offsetX: -4.2, z: -2.1, width: 2.3, height: 10.8, angle: -0.41, weight: 1.05, seed: 0.37 },
      { offsetX: -0.6, z: -4.6, width: 3.4, height: 11.6, angle: -0.43, weight: 0.95, seed: 0.61 },
      { offsetX: 3.1, z: -1.8, width: 2.6, height: 10.6, angle: -0.40, weight: 1.15, seed: 0.83 },
      { offsetX: 6.8, z: +0.45, width: 2.1, height: 10.2, angle: -0.42, weight: 0.72, seed: 0.29 },
      { offsetX: 10.4, z: -3.2, width: 3.1, height: 11.2, angle: -0.44, weight: 0.90, seed: 0.52 },
    ];

    this.spanWidth = 22.0;

    for (const cfg of beamConfigs) {
      const geom = new THREE.PlaneGeometry(cfg.width, cfg.height, 1, 1);
      const mat = new THREE.ShaderMaterial({
        vertexShader: GOD_RAYS_VERTEX,
        fragmentShader: GOD_RAYS_FRAGMENT,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        uniforms: {
          uTime: { value: 0 },
          uColor: { value: new THREE.Color('#ffe47a') },
          uIntensity: { value: 0.25 },
          uSeed: { value: cfg.seed },
        },
      });

      const mesh = new THREE.Mesh(geom, mat);
      mesh.position.set(cfg.offsetX, 3.6, cfg.z);
      mesh.rotation.z = cfg.angle;
      mesh.renderOrder = cfg.z > 0 ? 18 : 4;
      // Put foreground beams on layer 0 only; reflection camera also sees layer 0
      this.group.add(mesh);
      this.beams.push({ mesh, mat, cfg });
    }
  }

  /**
   * @param {object} params
   * @param {number} params.time - elapsed time in seconds
   * @param {number} params.cameraX - 3D camera X position
   * @param {{ thicket: number, glade: number, lake: number }} params.biomeWeights
   */
  update({ time, cameraX, biomeWeights }) {
    const wT = biomeWeights.thicket;
    const wG = biomeWeights.glade;
    const wL = biomeWeights.lake;

    this._tmpColor.setRGB(
      this._colorThicket.r * wT + this._colorGlade.r * wG + this._colorLake.r * wL,
      this._colorThicket.g * wT + this._colorGlade.g * wG + this._colorLake.g * wL,
      this._colorThicket.b * wT + this._colorGlade.b * wG + this._colorLake.b * wL
    );

    // Glade has dramatic golden sunbeams; Thicket has misty shafts; Lake has soft romantic rays
    const baseIntensity = wT * 0.17 + wG * 0.36 + wL * 0.15;

    for (let i = 0; i < this.beams.length; i++) {
      const b = this.beams[i];
      const parallaxFactor = b.cfg.z < -3 ? 0.65 : b.cfg.z < 0 ? 0.85 : 1.02;

      // Wrap beam horizontally around cameraX for infinite seamless forest coverage
      const rel = ((b.cfg.offsetX - cameraX * (1.0 - parallaxFactor)) % this.spanWidth + this.spanWidth) % this.spanWidth;
      const worldX = cameraX + rel - this.spanWidth * 0.5;

      b.mesh.position.x = worldX;
      b.mesh.rotation.z = b.cfg.angle + Math.sin(time * 0.55 + b.cfg.seed * 8.0) * 0.032;

      b.mat.uniforms.uTime.value = time;
      b.mat.uniforms.uColor.value.copy(this._tmpColor);
      b.mat.uniforms.uIntensity.value = baseIntensity * b.cfg.weight;
    }
  }

  dispose() {
    for (const b of this.beams) {
      b.mesh.geometry.dispose();
      b.mat.dispose();
    }
  }
}
