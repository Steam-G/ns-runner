import * as THREE from 'three';

const WATER_VERTEX = /* glsl */ `
  varying vec4 vClipPos;
  varying vec3 vWorldPos;
  varying vec2 vUv;

  void main() {
    vUv = uv;
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vWorldPos = worldPos.xyz;
    vClipPos = projectionMatrix * viewMatrix * worldPos;
    gl_Position = vClipPos;
  }
`;

const WATER_FRAGMENT = /* glsl */ `
  uniform sampler2D uReflectionMap;
  uniform float uTime;
  uniform float uOpacity;
  uniform float uShoreZ;
  uniform vec3 uDeepTint;
  uniform vec3 uShallowTint;
  uniform vec2 uRippleCenter;
  uniform float uRippleAge;

  varying vec4 vClipPos;
  varying vec3 vWorldPos;
  varying vec2 vUv;

  // Crisp hash for subtle pixel-shimmer glints
  float hash21(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }

  void main() {
    if (uOpacity <= 0.005) discard;

    // Distance forward from shoreline (z = uShoreZ .. uShoreZ + 9.0)
    float distFromShore = max(0.0, vWorldPos.z - uShoreZ);
    float shoreNorm = clamp(distFromShore / 5.5, 0.0, 1.0);

    // Project fragment to screen NDC; mirror camera shares X and flips Y across plane y = WATER_Y
    vec2 ndc = vClipPos.xy / max(0.0001, vClipPos.w);
    vec2 reflUv = vec2(0.5 + 0.5 * ndc.x, 0.5 - 0.5 * ndc.y);

    // Kingdom Two Crowns style horizontal pixel-stepped water ripples
    float quantizedZ = floor(distFromShore * 28.0) / 28.0;
    float wave1 = sin(quantizedZ * 26.0 - uTime * 2.8 + vWorldPos.x * 1.4);
    float wave2 = sin(quantizedZ * 48.0 + uTime * 1.9 - vWorldPos.x * 2.3);
    float rippleStrength = (0.0025 + 0.011 * shoreNorm);

    // Optional interactive ring ripple (e.g. step / heart sparkle near lake)
    float ringDist = length(vWorldPos.xz - uRippleCenter);
    float ringWave = 0.0;
    if (uRippleAge >= 0.0 && uRippleAge < 2.5) {
      float radius = uRippleAge * 2.4;
      float band = exp(-pow((ringDist - radius) * 4.5, 2.0));
      ringWave = sin((ringDist - radius) * 22.0) * band * (1.0 - uRippleAge / 2.5) * 0.014;
    }

    reflUv.x += (wave1 * 0.65 + wave2 * 0.35) * rippleStrength + ringWave;
    reflUv.y += wave1 * rippleStrength * 0.32 + ringWave * 0.5;
    reflUv = clamp(reflUv, vec2(0.004), vec2(0.996));

    vec4 reflSample = texture2D(uReflectionMap, reflUv);

    // Blend mirrored image with serene forest lake tint while keeping Naruto/Sasuke/hearts vivid
    vec3 waterTint = mix(uShallowTint, uDeepTint, pow(shoreNorm, 0.78));
    float reflectivity = mix(0.84, 0.62, shoreNorm);
    vec3 col = mix(waterTint, reflSample.rgb * vec3(0.92, 0.98, 1.04), reflectivity);

    // Horizontal dark/light water ripple bands like 50326b7b...jpg
    float bandShade = sin(quantizedZ * 34.0 - uTime * 2.2 + sin(vWorldPos.x * 2.0) * 0.6);
    col += vec3(0.04, 0.07, 0.08) * step(0.72, bandShade) * (0.35 + 0.65 * shoreNorm);

    // Shoreline mossy reflection edge & crisp pixel foam line right against the grass bank
    float shoreLine = 1.0 - smoothstep(0.0, 0.14, distFromShore);
    float foamPattern = step(0.35, 0.6 + 0.4 * sin(vWorldPos.x * 9.0 + uTime * 2.0));
    col = mix(col, vec3(0.55, 0.76, 0.72), shoreLine * 0.38 * foamPattern);

    // Subtle pixel-art starlight/sunlight glints on lake surface
    vec2 glintCell = floor(vec2(vWorldPos.x * 10.0 + uTime * 0.6, distFromShore * 14.0));
    float glint = step(0.986, hash21(glintCell)) * (0.5 + 0.5 * sin(uTime * 5.0 + glintCell.x));
    col += vec3(0.75, 0.92, 0.95) * glint * 0.45;

    // Smooth fade-in along world X where Biome 3 lake begins
    gl_FragColor = vec4(col, uOpacity);
  }
`;

/**
 * Biome 3 Foreground Reflective Lake ("Зеркальное озеро").
 * Renders a real planar reflection pass into an offscreen WebGLRenderTarget
 * and composites upside-down mirrored trees, sky, grass bank, Naruto, Sasuke,
 * bouquet, and floating hearts with pixel-stepped water ripples.
 */
export class WaterMirror {
  /**
   * @param {THREE.Scene} scene
   * @param {object} opts
   * @param {number} [opts.waterY=-0.28]
   * @param {number} [opts.shoreZ=0.18]
   * @param {number} [opts.lakeStartSceneX=148]
   */
  constructor(scene, { waterY = -0.28, shoreZ = 0.18, lakeStartSceneX = 148 } = {}) {
    this.scene = scene;
    this.waterY = waterY;
    this.shoreZ = shoreZ;
    this.lakeStartSceneX = lakeStartSceneX;

    this.renderTarget = new THREE.WebGLRenderTarget(640, 360, {
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      format: THREE.RGBAFormat,
      depthBuffer: true,
      stencilBuffer: false,
    });
    this.renderTarget.texture.colorSpace = THREE.SRGBColorSpace;

    this.mirrorCamera = new THREE.PerspectiveCamera(38, 16 / 9, 0.1, 120);
    this._lookTarget = new THREE.Vector3();
    this._mirroredTarget = new THREE.Vector3();

    const depthSpan = 9.5;
    const widthSpan = 90.0;
    const geom = new THREE.PlaneGeometry(widthSpan, depthSpan, 1, 1);
    geom.rotateX(-Math.PI / 2);

    this.material = new THREE.ShaderMaterial({
      vertexShader: WATER_VERTEX,
      fragmentShader: WATER_FRAGMENT,
      transparent: true,
      depthWrite: true,
      uniforms: {
        uReflectionMap: { value: this.renderTarget.texture },
        uTime: { value: 0 },
        uOpacity: { value: 0 },
        uShoreZ: { value: this.shoreZ },
        uShallowTint: { value: new THREE.Color('#163840') },
        uDeepTint: { value: new THREE.Color('#0b1f2c') },
        uRippleCenter: { value: new THREE.Vector2(0, 1.0) },
        uRippleAge: { value: -1.0 },
      },
    });

    this.mesh = new THREE.Mesh(geom, this.material);
    this.mesh.name = 'LakeWaterMirror';
    this.mesh.position.set(lakeStartSceneX + widthSpan * 0.35, this.waterY, this.shoreZ + depthSpan * 0.5);
    this.mesh.renderOrder = 12;
    this.scene.add(this.mesh);

    this._rippleStartTime = -999;
    this._currentTime = 0;
  }

  setSize(width, height) {
    const rtW = Math.max(320, Math.min(960, Math.floor(width * 0.65)));
    const rtH = Math.max(180, Math.min(540, Math.floor(height * 0.65)));
    this.renderTarget.setSize(rtW, rtH);
  }

  triggerRipple(worldX, worldZ = 0.9) {
    this.material.uniforms.uRippleCenter.value.set(worldX, worldZ);
    this._rippleStartTime = this._currentTime;
  }

  /**
   * Updates lake visibility/position and renders planar reflection when visible.
   * @param {object} params
   * @param {THREE.WebGLRenderer} params.renderer
   * @param {THREE.PerspectiveCamera} params.camera
   * @param {THREE.Vector3} params.cameraLookAt
   * @param {number} params.time
   * @param {number} params.lakeWeight - 0..1 blend weight for Biome 3
   * @param {THREE.Object3D[]} [params.hideDuringReflection] - meshes below water to hide
   */
  updateAndRenderReflection({
    renderer,
    camera,
    cameraLookAt,
    time,
    lakeWeight,
    hideDuringReflection = [],
  }) {
    this._currentTime = time;
    const opacity = THREE.MathUtils.smoothstep(lakeWeight, 0.05, 0.55);
    this.material.uniforms.uOpacity.value = opacity;
    this.material.uniforms.uTime.value = time;

    if (this._rippleStartTime > -100) {
      this.material.uniforms.uRippleAge.value = time - this._rippleStartTime;
    } else {
      this.material.uniforms.uRippleAge.value = -1.0;
    }

    this.mesh.visible = opacity > 0.008;
    if (!this.mesh.visible || !renderer) return;

    // Keep water plane centered around camera X once in Lake biome
    this.mesh.position.x = camera.position.x;

    // Configure planar mirror camera across horizontal plane y = this.waterY
    this.mirrorCamera.fov = camera.fov;
    this.mirrorCamera.aspect = camera.aspect;
    this.mirrorCamera.near = camera.near;
    this.mirrorCamera.far = camera.far;
    this.mirrorCamera.position.set(
      camera.position.x,
      2.0 * this.waterY - camera.position.y,
      camera.position.z
    );

    this._mirroredTarget.set(
      cameraLookAt.x,
      2.0 * this.waterY - cameraLookAt.y,
      cameraLookAt.z
    );
    this.mirrorCamera.up.set(0, 1, 0);
    this.mirrorCamera.lookAt(this._mirroredTarget);
    this.mirrorCamera.updateProjectionMatrix();
    this.mirrorCamera.updateMatrixWorld();

    // Hide water mesh itself & submerged foreground skirts during reflection render
    this.mesh.visible = false;
    const prevVis = hideDuringReflection.map((obj) => {
      const v = obj ? obj.visible : false;
      if (obj) obj.visible = false;
      return v;
    });

    const prevTarget = renderer.getRenderTarget();
    renderer.setRenderTarget(this.renderTarget);
    renderer.clear();
    renderer.render(this.scene, this.mirrorCamera);
    renderer.setRenderTarget(prevTarget);

    for (let i = 0; i < hideDuringReflection.length; i++) {
      if (hideDuringReflection[i]) hideDuringReflection[i].visible = prevVis[i];
    }
    this.mesh.visible = true;
  }

  dispose() {
    this.renderTarget.dispose();
    this.mesh.geometry.dispose();
    this.material.dispose();
  }
}
