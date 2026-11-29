import * as THREE from 'three';

/**
 * Shared Part 1 Classic Era Naruto & Sasuke palettes + mud & floral tones.
 */
export const PALETTE = {
  outline: '#141019',
  outlineSoft: '#241c2c',

  // Naruto hair (Part 1 bright spiky yellow-gold)
  narutoHairLight: '#fff066',
  narutoHair: '#facc15',
  narutoHairShade: '#eab308',
  narutoHairDark: '#ca8a04',

  // Naruto skin
  narutoSkinLight: '#ffe4c4',
  narutoSkin: '#f7c191',
  narutoSkinShade: '#d99164',
  whisker: '#7c4a2d',
  blushSoft: '#fb7185',
  blushDeep: '#f43f5e',

  // Konoha headband & metal plate
  headbandBlueLight: '#2563eb',
  headbandBlue: '#1d4ed8',
  headbandBlueDark: '#172554',
  metalLight: '#f8fafc',
  metalMid: '#cbd5e1',
  metalDark: '#64748b',
  leafSymbol: '#334155',

  // Naruto Part 1 Classic jumpsuit (orange body, blue shoulders & waist, fluffy white collar)
  collarLight: '#ffffff',
  collarMid: '#e2e8f0',
  collarShade: '#94a3b8',
  orangeLight: '#ff9429',
  orangeMid: '#f97316',
  orangeShade: '#c2410c',
  orangeDark: '#9a3412',
  konohaBlueLight: '#3b82f6',
  konohaBlue: '#1e40af',
  konohaBlueDark: '#172554',

  // Sasuke Part 1 Classic (spiky black/navy Uchiha hair, high-collar blue shirt, white shorts & warmers)
  sasukeHairBlack: '#0b0f1a',
  sasukeHairDark: '#162038',
  sasukeHairMid: '#233559',
  sasukeHairHi: '#395585',
  sasukeSkinLight: '#fff0e5',
  sasukeSkin: '#f5ccb0',
  sasukeSkinShade: '#cfa082',
  uchihaBlueLight: '#2563eb',
  uchihaBlue: '#1d3b8b',
  uchihaBlueDark: '#10204d',
  uchihaRed: '#dc2626',
  uchihaWhite: '#f8fafc',
  shortsLight: '#ffffff',
  shortsMid: '#e2e8f0',
  shortsShade: '#94a3b8',

  // Eyes & teeth
  narutoEyeLight: '#7dd3fc',
  narutoEye: '#0284c7',
  narutoEyeDark: '#0c4a6e',
  sasukeEye: '#0f172a',
  white: '#ffffff',
  pouchDark: '#1e293b',
  sandalBlue: '#1e3a8a',
  sandalBlueLight: '#2563eb',
  sandalSole: '#334155',

  // Mud / dirt overlays (4 stages)
  mudLight: '#855231',
  mudMid: '#633a1f',
  mudDark: '#422512',
  mudDeep: '#2b170a',
  mudWetGlint: '#a66d46',

  // Chakra & FX
  chakraLight: '#e0f2fe',
  chakraMid: '#7dd3fc',
  chakraBlue: '#38bdf8',
};

const COLOR_CACHE = new Map();

export function parseColor(color) {
  if (!color) return [0, 0, 0, 0];
  if (COLOR_CACHE.has(color)) return COLOR_CACHE.get(color);

  let r = 0;
  let g = 0;
  let b = 0;
  let a = 255;

  if (color.startsWith('#')) {
    const hex = color.slice(1);
    if (hex.length === 3) {
      r = parseInt(hex[0] + hex[0], 16);
      g = parseInt(hex[1] + hex[1], 16);
      b = parseInt(hex[2] + hex[2], 16);
    } else if (hex.length === 6) {
      r = parseInt(hex.slice(0, 2), 16);
      g = parseInt(hex.slice(2, 4), 16);
      b = parseInt(hex.slice(4, 6), 16);
    } else if (hex.length === 8) {
      r = parseInt(hex.slice(0, 2), 16);
      g = parseInt(hex.slice(2, 4), 16);
      b = parseInt(hex.slice(4, 6), 16);
      a = parseInt(hex.slice(6, 8), 16);
    }
  } else if (color.startsWith('rgba')) {
    const parts = color.match(/[\d.]+/g) || [0, 0, 0, 1];
    r = Math.round(Number(parts[0]));
    g = Math.round(Number(parts[1]));
    b = Math.round(Number(parts[2]));
    a = Math.round(Number(parts[3]) * 255);
  }

  const parsed = [r, g, b, a];
  COLOR_CACHE.set(color, parsed);
  return parsed;
}

/**
 * Create an HTMLCanvasElement or lightweight fallback mock in headless Node tests.
 */
export function createSurfaceCanvas(width, height) {
  if (typeof document !== 'undefined' && typeof document.createElement === 'function') {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    return canvas;
  }
  if (typeof OffscreenCanvas !== 'undefined') {
    return new OffscreenCanvas(width, height);
  }
  // Minimal Node/Vitest fallback so unit tests never crash without DOM
  return {
    width,
    height,
    _buffer: new Uint8ClampedArray(width * height * 4),
    getContext() {
      return {
        imageSmoothingEnabled: false,
        clearRect: () => {},
        fillRect: () => {},
        drawImage: () => {},
        putImageData: () => {},
        createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4), width: w, height: h }),
      };
    },
    toDataURL() {
      return 'data:image/png;base64,';
    },
  };
}

/**
 * Crisp integer-grid pixel art buffer with polygon, line, ellipse, auto-outline,
 * and integer nearest-neighbor upscaling to Canvas & THREE.CanvasTexture.
 */
export class PixelGrid {
  constructor(width, height) {
    this.width = width;
    this.height = height;
    this.data = new Uint8ClampedArray(width * height * 4);
  }

  clear() {
    this.data.fill(0);
    return this;
  }

  clone() {
    const copy = new PixelGrid(this.width, this.height);
    copy.data.set(this.data);
    return copy;
  }

  inBounds(x, y) {
    return x >= 0 && x < this.width && y >= 0 && y < this.height;
  }

  setPixel(x, y, color) {
    const ix = Math.round(x);
    const iy = Math.round(y);
    if (!this.inBounds(ix, iy) || !color) return;
    const [r, g, b, a] = typeof color === 'string' ? parseColor(color) : color;
    const idx = (iy * this.width + ix) * 4;
    if (a === 255 || this.data[idx + 3] === 0) {
      this.data[idx] = r;
      this.data[idx + 1] = g;
      this.data[idx + 2] = b;
      this.data[idx + 3] = a;
    } else if (a > 0) {
      const srcA = a / 255;
      const dstA = this.data[idx + 3] / 255;
      const outA = srcA + dstA * (1 - srcA);
      this.data[idx] = Math.round((r * srcA + this.data[idx] * dstA * (1 - srcA)) / outA);
      this.data[idx + 1] = Math.round((g * srcA + this.data[idx + 1] * dstA * (1 - srcA)) / outA);
      this.data[idx + 2] = Math.round((b * srcA + this.data[idx + 2] * dstA * (1 - srcA)) / outA);
      this.data[idx + 3] = Math.round(outA * 255);
    }
  }

  isOpaque(x, y) {
    const ix = Math.round(x);
    const iy = Math.round(y);
    if (!this.inBounds(ix, iy)) return false;
    return this.data[(iy * this.width + ix) * 4 + 3] > 20;
  }

  getRGBA(x, y) {
    const ix = Math.round(x);
    const iy = Math.round(y);
    if (!this.inBounds(ix, iy)) return [0, 0, 0, 0];
    const idx = (iy * this.width + ix) * 4;
    return [this.data[idx], this.data[idx + 1], this.data[idx + 2], this.data[idx + 3]];
  }

  clearPixel(x, y) {
    const ix = Math.round(x);
    const iy = Math.round(y);
    if (!this.inBounds(ix, iy)) return;
    const idx = (iy * this.width + ix) * 4;
    this.data[idx] = 0;
    this.data[idx + 1] = 0;
    this.data[idx + 2] = 0;
    this.data[idx + 3] = 0;
  }

  fillRect(x, y, w, h, color) {
    const x0 = Math.round(x);
    const y0 = Math.round(y);
    const x1 = Math.round(x + w);
    const y1 = Math.round(y + h);
    for (let py = y0; py < y1; py++) {
      for (let px = x0; px < x1; px++) {
        this.setPixel(px, py, color);
      }
    }
    return this;
  }

  fillEllipse(cx, cy, rx, ry, color) {
    const minX = Math.floor(cx - rx - 1);
    const maxX = Math.ceil(cx + rx + 1);
    const minY = Math.floor(cy - ry - 1);
    const maxY = Math.ceil(cy + ry + 1);
    const invRx2 = 1 / Math.max(0.25, rx * rx);
    const invRy2 = 1 / Math.max(0.25, ry * ry);
    for (let py = minY; py <= maxY; py++) {
      for (let px = minX; px <= maxX; px++) {
        const dx = px - cx;
        const dy = py - cy;
        if (dx * dx * invRx2 + dy * dy * invRy2 <= 1.02) {
          this.setPixel(px, py, color);
        }
      }
    }
    return this;
  }

  fillCircle(cx, cy, r, color) {
    return this.fillEllipse(cx, cy, r, r, color);
  }

  drawLine(x0, y0, x1, y1, color, thickness = 1) {
    let ix0 = Math.round(x0);
    let iy0 = Math.round(y0);
    const ix1 = Math.round(x1);
    const iy1 = Math.round(y1);
    const dx = Math.abs(ix1 - ix0);
    const dy = Math.abs(iy1 - iy0);
    const sx = ix0 < ix1 ? 1 : -1;
    const sy = iy0 < iy1 ? 1 : -1;
    let err = dx - dy;
    const r = Math.max(0, (thickness - 1) / 2);

    while (true) {
      if (thickness <= 1) {
        this.setPixel(ix0, iy0, color);
      } else {
        this.fillCircle(ix0, iy0, r, color);
      }
      if (ix0 === ix1 && iy0 === iy1) break;
      const e2 = 2 * err;
      if (e2 > -dy) {
        err -= dy;
        ix0 += sx;
      }
      if (e2 < dx) {
        err += dx;
        iy0 += sy;
      }
    }
    return this;
  }

  /**
   * Scanline polygon fill for crisp spiky anime hair, ribbons, petals & angled limbs.
   */
  fillPoly(points, color) {
    if (!points || points.length < 3) return this;
    let minY = Infinity;
    let maxY = -Infinity;
    for (const [, y] of points) {
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
    const yStart = Math.max(0, Math.floor(minY));
    const yEnd = Math.min(this.height - 1, Math.ceil(maxY));

    for (let py = yStart; py <= yEnd; py++) {
      const sampleY = py + 0.5;
      const nodes = [];
      let j = points.length - 1;
      for (let i = 0; i < points.length; i++) {
        const xi = points[i][0];
        const yi = points[i][1];
        const xj = points[j][0];
        const yj = points[j][1];
        if ((yi < sampleY && yj >= sampleY) || (yj < sampleY && yi >= sampleY)) {
          nodes.push(xi + ((sampleY - yi) / (yj - yi)) * (xj - xi));
        }
        j = i;
      }
      nodes.sort((a, b) => a - b);
      for (let i = 0; i < nodes.length - 1; i += 2) {
        const xStart = Math.max(0, Math.round(nodes[i]));
        const xEnd = Math.min(this.width - 1, Math.round(nodes[i + 1]));
        for (let px = xStart; px <= xEnd; px++) {
          this.setPixel(px, py, color);
        }
      }
    }
    return this;
  }

  /**
   * Adds a crisp 1px dark silhouette outline around all currently filled pixels.
   */
  applyOutline(outlineColor = PALETTE.outline, { skipBottom = false } = {}) {
    const snap = new Uint8ClampedArray(this.data);
    const [r, g, b, a] = parseColor(outlineColor);
    const w = this.width;
    const h = this.height;
    const dirs = [
      [-1, 0],
      [1, 0],
      [0, -1],
      [0, 1],
    ];

    for (let y = 0; y < h; y++) {
      if (skipBottom && y === h - 1) continue;
      for (let x = 0; x < w; x++) {
        const idx = (y * w + x) * 4;
        if (snap[idx + 3] > 20) continue;
        let touchesOpaque = false;
        for (const [dx, dy] of dirs) {
          const nx = x + dx;
          const ny = y + dy;
          if (nx >= 0 && nx < w && ny >= 0 && ny < h) {
            if (snap[(ny * w + nx) * 4 + 3] > 120) {
              touchesOpaque = true;
              break;
            }
          }
        }
        if (touchesOpaque) {
          this.data[idx] = r;
          this.data[idx + 1] = g;
          this.data[idx + 2] = b;
          this.data[idx + 3] = a;
        }
      }
    }
    return this;
  }

  /**
   * Stamp another PixelGrid onto this grid at (offsetX, offsetY).
   */
  blit(srcGrid, offsetX = 0, offsetY = 0, flipX = false) {
    const ox = Math.round(offsetX);
    const oy = Math.round(offsetY);
    for (let sy = 0; sy < srcGrid.height; sy++) {
      for (let sx = 0; sx < srcGrid.width; sx++) {
        const sIdx = (sy * srcGrid.width + sx) * 4;
        const sa = srcGrid.data[sIdx + 3];
        if (sa === 0) continue;
        const dx = ox + (flipX ? srcGrid.width - 1 - sx : sx);
        const dy = oy + sy;
        this.setPixel(dx, dy, [
          srcGrid.data[sIdx],
          srcGrid.data[sIdx + 1],
          srcGrid.data[sIdx + 2],
          sa,
        ]);
      }
    }
    return this;
  }

  /**
   * Render onto an integer-upscaled offscreen canvas with crisp pixel blocks.
   */
  toCanvas(scale = 2) {
    const s = Math.max(1, Math.round(scale));
    const outW = this.width * s;
    const outH = this.height * s;
    const canvas = createSurfaceCanvas(outW, outH);
    const ctx = canvas.getContext('2d');
    if (!ctx) return canvas;
    ctx.imageSmoothingEnabled = false;

    const imgData = ctx.createImageData(outW, outH);
    const dst = imgData.data;

    for (let y = 0; y < this.height; y++) {
      for (let x = 0; x < this.width; x++) {
        const sIdx = (y * this.width + x) * 4;
        const a = this.data[sIdx + 3];
        if (a === 0) continue;
        const r = this.data[sIdx];
        const g = this.data[sIdx + 1];
        const b = this.data[sIdx + 2];

        for (let py = 0; py < s; py++) {
          const rowOffset = ((y * s + py) * outW + x * s) * 4;
          for (let px = 0; px < s; px++) {
            const dIdx = rowOffset + px * 4;
            dst[dIdx] = r;
            dst[dIdx + 1] = g;
            dst[dIdx + 2] = b;
            dst[dIdx + 3] = a;
          }
        }
      }
    }

    ctx.putImageData(imgData, 0, 0);
    return canvas;
  }
}

/**
 * Convert an offscreen pixel-art canvas into a crisp nearest-neighbor THREE.CanvasTexture.
 */
export function canvasToThreeTexture(canvas) {
  const texture = new THREE.CanvasTexture(canvas);
  texture.magFilter = THREE.NearestFilter;
  texture.minFilter = THREE.NearestFilter;
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.generateMipmaps = false;
  texture.needsUpdate = true;
  return texture;
}
