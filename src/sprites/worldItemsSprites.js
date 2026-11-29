import { PixelGrid, PALETTE, canvasToThreeTexture } from './pixelCanvas.js';
import {
  stampDaisy,
  stampSunflower,
  stampSakura,
  stampUchihaIris,
  stampMiniButterfly,
} from './bouquetSprites.js';

export function buildWorldItemGrid(type, frameIndex = 0) {
  const f = Math.abs(Math.floor(frameIndex || 0));

  switch (type) {
    case 'root': {
      // Gnarled twisted forest tree root arching up as a clumsy trip snag!
      const grid = new PixelGrid(48, 36);
      const barkDark = '#3b1d0a';
      const barkMid = '#6b3817';
      const barkLight = '#9a582b';
      const moss = '#22c55e';
      const mossDark = '#15803d';

      // Base roots spreading into soil
      grid.fillPoly([[4, 33], [16, 20], [22, 24], [12, 33]], barkMid);
      grid.fillPoly([[16, 20], [27, 10], [34, 15], [24, 26]], barkMid);
      grid.fillPoly([[27, 10], [38, 18], [43, 33], [34, 33], [30, 19]], barkDark);
      // Dangerous hooked root loop (the classic toe-catcher!)
      grid.drawLine(18, 28, 27, 13, barkLight, 3);
      grid.drawLine(27, 11, 33, 14, barkLight, 2);
      grid.drawLine(9, 32, 18, 22, barkLight, 2);
      // Twisted secondary tendril
      grid.drawLine(22, 26, 29, 32, barkDark, 3);
      grid.drawLine(14, 33, 39, 33, barkDark, 2);

      // Forest moss tufts at base
      grid.fillEllipse(10, 32, 4, 2, mossDark);
      grid.fillEllipse(10, 31, 2.5, 1.2, moss);
      grid.fillEllipse(39, 32, 4, 2, mossDark);
      grid.fillEllipse(39, 31, 2.5, 1.2, moss);

      grid.applyOutline();
      return grid;
    }

    case 'rock': {
      // Unmistakable jagged twin-peak volcanic/rust-terracotta hazard crag (48x40, ZERO green moss!)
      const grid = new PixelGrid(48, 40);
      const deepShadow = '#231414';
      const darkCrag = '#4a2825';
      const rustMid = '#7c4338';
      const terracottaSun = '#c26d53';
      const amberEdge = '#f59e0b';
      const rimHi = '#fef08a';
      const boldOutline = '#140a0a';

      // 1. Left angular spur + tall primary jagged peak (tip at 19, 5)
      grid.fillPoly([
        [7, 35],
        [6, 25],
        [9, 19],
        [12, 22],
        [19, 5],
        [26, 18],
        [27, 35],
      ], rustMid);

      // Primary peak shadowed right face & deep V-cleft
      grid.fillPoly([
        [19, 5],
        [26, 18],
        [27, 35],
        [20, 35],
        [21, 18],
      ], darkCrag);
      grid.fillPoly([
        [24, 16],
        [27, 19],
        [26, 35],
        [23, 35],
      ], deepShadow);

      // Primary peak sunlit left terracotta & warm amber facets
      grid.fillPoly([
        [12, 22],
        [19, 5],
        [20, 18],
        [13, 31],
      ], terracottaSun);
      grid.drawLine(14, 17, 19, 6, amberEdge, 2);
      grid.fillPoly([[7, 26], [9, 19], [12, 23], [9, 32]], terracottaSun);

      // 2. Secondary sharp right-leaning spike peak (tip at 34, 9) + angular right crag
      grid.fillPoly([
        [24, 35],
        [25, 19],
        [34, 9],
        [38, 21],
        [41, 20],
        [42, 35],
      ], darkCrag);

      // Secondary peak sunlit upper-left plane
      grid.fillPoly([
        [25, 19],
        [34, 9],
        [33, 22],
        [26, 29],
      ], rustMid);
      grid.fillPoly([
        [26, 19],
        [34, 9],
        [31, 18],
      ], terracottaSun);
      grid.drawLine(28, 16, 34, 10, amberEdge);

      // Deep volcanic shadow on far-right undercut & jagged fracture cracks
      grid.fillPoly([
        [35, 22],
        [41, 20],
        [42, 35],
        [33, 35],
      ], deepShadow);
      grid.drawLine(18, 23, 15, 34, deepShadow);
      grid.drawLine(31, 22, 29, 34, deepShadow);
      grid.drawLine(8, 35, 41, 35, deepShadow);

      // Crisp #fef08a top spike rim highlights so hazard peaks pop against any biome!
      grid.drawLine(19, 5, 15, 13, rimHi);
      grid.setPixel(20, 6, rimHi);
      grid.drawLine(34, 9, 30, 14, rimHi);
      grid.drawLine(9, 19, 7, 23, rimHi);
      grid.setPixel(40, 20, amberEdge);

      // 3. Small cracked stone splinters at base (left & right)
      grid.fillPoly([[3, 36], [5, 31], [9, 34], [8, 36]], rustMid);
      grid.drawLine(5, 31, 4, 34, terracottaSun);
      grid.setPixel(5, 31, rimHi);

      grid.fillPoly([[41, 36], [43, 31], [45, 34], [45, 36]], darkCrag);
      grid.setPixel(43, 31, amberEdge);

      // 4. Bold 2px dark outline (#140a0a)
      grid.applyOutline(boldOutline);
      grid.applyOutline(boldOutline);
      return grid;
    }

    case 'puddle': {
      // Glossy wet muddy puddle decal with ripples & sky specular glints
      const grid = new PixelGrid(64, 28);
      grid.fillEllipse(32, 15, 28, 9.5, PALETTE.mudDeep);
      grid.fillEllipse(32, 15, 25, 8, PALETTE.mudDark);
      grid.fillEllipse(31, 14, 20, 6, PALETTE.mudMid);
      grid.fillEllipse(28, 13, 12, 3.5, PALETTE.mudLight);

      // Wet glossy sky reflection streaks (animated shimmer)
      const shift = f % 2;
      grid.drawLine(18 + shift, 12, 29 + shift, 12, '#93c5fd');
      grid.drawLine(21 + shift, 13, 26 + shift, 13, '#e0f2fe');
      grid.drawLine(36 - shift, 16, 44 - shift, 16, PALETTE.mudWetGlint);

      // Mud rim blobs
      grid.fillEllipse(8, 18, 3, 1.5, PALETTE.mudDark);
      grid.fillEllipse(55, 13, 3.5, 1.5, PALETTE.mudDark);
      return grid;
    }

    case 'wildflower': {
      const grid = new PixelGrid(32, 32);
      const sway = f % 2 === 0 ? 0 : 1;
      grid.drawLine(16, 29, 16 + sway, 15, '#15803d', 2);
      grid.fillPoly([[16, 25], [10, 21], [14, 27]], '#22c55e');
      grid.fillPoly([[16, 24], [22, 20], [18, 26]], '#4ade80');
      stampDaisy(grid, 16 + sway, 12, 2, false);
      stampDaisy(grid, 10 + sway, 17, 1, true);
      grid.applyOutline();
      return grid;
    }

    case 'sunflower': {
      const grid = new PixelGrid(32, 32);
      const sway = f % 2 === 0 ? 0 : 1;
      grid.drawLine(16, 30, 16 + sway, 14, '#15803d', 2);
      grid.fillPoly([[16, 25], [9, 20], [13, 27]], '#16a34a');
      grid.fillPoly([[17, 23], [24, 19], [19, 26]], '#4ade80');
      stampSunflower(grid, 16 + sway, 12, true);
      grid.applyOutline();
      return grid;
    }

    case 'sakura': {
      // Rare +2 Pink Konoha Sakura branch cluster with soft sparkle!
      const grid = new PixelGrid(36, 36);
      const sway = f % 2 === 0 ? 0 : 1;
      grid.drawLine(7, 26, 20, 18, '#5c2d16', 2);
      grid.drawLine(15, 21, 25, 13, '#5c2d16', 2);
      grid.fillEllipse(12, 19, 3, 1.5, '#22c55e');
      stampSakura(grid, 19 + sway, 17, true);
      stampSakura(grid, 26 + sway, 11, false);
      stampSakura(grid, 12 + sway, 22, false);
      grid.applyOutline();
      // Twinkling rare-flower highlight
      grid.setPixel(28, 6 + sway, '#ffffff');
      grid.setPixel(9, 11 - sway, '#fce7f3');
      return grid;
    }

    case 'uchiha_iris': {
      // Rare +2 Royal-Blue Uchiha Iris with sword leaves & golden shimmer!
      const grid = new PixelGrid(36, 36);
      const sway = f % 2 === 0 ? 0 : 1;
      grid.drawLine(18, 32, 18 + sway, 16, '#14532d', 2);
      grid.fillPoly([[17, 31], [11, 18], [15, 31]], '#16a34a');
      grid.fillPoly([[19, 31], [25, 18], [21, 31]], '#22c55e');
      stampUchihaIris(grid, 18 + sway, 14, true);
      grid.applyOutline();
      grid.setPixel(10, 9 + sway, '#93c5fd');
      grid.setPixel(26, 8 - sway, '#fde047');
      return grid;
    }

    case 'butterfly': {
      const grid = new PixelGrid(24, 24);
      stampMiniButterfly(grid, 12, 13, f);
      grid.applyOutline();
      return grid;
    }

    case 'heart': {
      const grid = new PixelGrid(24, 24);
      const r = f % 2 === 0 ? 0 : 1;
      grid.fillCircle(9, 9, 4 + r * 0.4, '#f43f5e');
      grid.fillCircle(15, 9, 4 + r * 0.4, '#e11d48');
      grid.fillPoly([[5, 10], [19, 10], [12, 19 + r]], '#e11d48');
      grid.fillPoly([[6, 10], [12, 10], [12, 18 + r]], '#f43f5e');
      // Glossy anime heart shine
      grid.fillRect(7, 7, 2, 2, '#ffffff');
      grid.setPixel(9, 7, '#fda4af');
      grid.applyOutline('#4c0519');
      return grid;
    }

    case 'petal': {
      const grid = new PixelGrid(16, 16);
      const rot = f % 4;
      if (rot % 2 === 0) {
        grid.fillEllipse(8, 8, 4, 2.2, '#f9a8d4');
        grid.fillEllipse(7, 8, 2.5, 1.3, '#fce7f3');
      } else {
        grid.fillEllipse(8, 8, 2.2, 4, '#f472b6');
        grid.fillEllipse(8, 7, 1.3, 2.5, '#fce7f3');
      }
      return grid;
    }

    case 'chakra_puff':
    default: {
      // Classic Konoha white/pale-blue ninja smoke/chakra puff
      const grid = new PixelGrid(32, 32);
      const expand = f % 4;
      const rad = 6 - expand * 0.6;
      grid.fillCircle(16, 16, rad + 2, '#bae6fd');
      grid.fillCircle(11 - expand, 17, rad, '#e0f2fe');
      grid.fillCircle(21 + expand, 17, rad, '#e0f2fe');
      grid.fillCircle(16, 13 - expand, rad, '#ffffff');
      grid.fillCircle(15, 16, rad - 1, '#ffffff');
      grid.applyOutline('#38bdf8');
      return grid;
    }
  }
}

export function createWorldItemsController() {
  const texCache = new Map();

  return {
    getTexture(type, frameIndex = 0) {
      const safeType = String(type || 'wildflower');
      const f = Math.abs(Math.floor(frameIndex || 0)) % 4;
      const key = `${safeType}_${f}`;
      if (!texCache.has(key)) {
        const grid = buildWorldItemGrid(safeType, f);
        texCache.set(key, canvasToThreeTexture(grid.toCanvas(2)));
      }
      return texCache.get(key);
    },
  };
}
