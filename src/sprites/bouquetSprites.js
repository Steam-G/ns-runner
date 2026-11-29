import { PixelGrid, PALETTE, canvasToThreeTexture } from './pixelCanvas.js';

/**
 * Flower micro-stamps used both in standalone 6-stage bouquet canvases (48x48)
 * and compact character-held bouquets (on 64x64 character grids).
 */
export function stampDaisy(grid, cx, cy, scale = 1, crooked = false) {
  const petalWhite = '#ffffff';
  const petalShade = '#dbeafe';
  const centerGold = '#facc15';
  const centerDark = '#ca8a04';

  const offsets = scale >= 2
    ? [
        [0, -3], [2, -2], [3, 0], [2, 2],
        [0, 3], [-2, 2], [-3, 0], [-2, -2],
      ]
    : [
        [0, -2], [2, -1], [2, 1], [0, 2], [-2, 1], [-2, -1],
      ];

  offsets.forEach(([ox, oy], idx) => {
    const dx = crooked && idx === 0 ? ox + 1 : ox;
    if (scale >= 2) {
      grid.fillCircle(cx + dx, cy + oy, 1.3, idx % 2 === 0 ? petalWhite : petalShade);
    } else {
      grid.setPixel(cx + dx, cy + oy, petalWhite);
      grid.setPixel(cx + Math.sign(dx), cy + Math.sign(oy), idx % 2 === 0 ? petalWhite : petalShade);
    }
  });

  if (scale >= 2) {
    grid.fillCircle(cx, cy, 1.4, centerGold);
    grid.setPixel(cx, cy + 1, centerDark);
  } else {
    grid.setPixel(cx, cy, centerGold);
    grid.setPixel(cx + 1, cy, centerGold);
  }
}

export function stampSunflower(grid, cx, cy, large = true) {
  const goldBright = '#fde047';
  const goldMid = '#facc15';
  const orangeRim = '#f59e0b';
  const seedDark = '#451a03';
  const seedHi = '#78350f';

  if (large) {
    const r = 4.2;
    for (let a = 0; a < 12; a++) {
      const rad = (a / 12) * Math.PI * 2;
      const px = cx + Math.cos(rad) * r;
      const py = cy + Math.sin(rad) * r;
      grid.fillCircle(px, py, 1.3, a % 2 === 0 ? goldBright : goldMid);
    }
    grid.fillCircle(cx, cy, 2.8, orangeRim);
    grid.fillCircle(cx, cy, 2.0, seedDark);
    grid.setPixel(cx - 1, cy - 1, seedHi);
    grid.setPixel(cx + 1, cy, seedHi);
  } else {
    const ring = [
      [0, -3], [2, -2], [3, 0], [2, 2],
      [0, 3], [-2, 2], [-3, 0], [-2, -2],
    ];
    ring.forEach(([ox, oy], idx) => {
      grid.setPixel(cx + ox, cy + oy, idx % 2 === 0 ? goldBright : goldMid);
      grid.setPixel(cx + Math.trunc(ox * 0.65), cy + Math.trunc(oy * 0.65), orangeRim);
    });
    grid.fillRect(cx - 1, cy - 1, 3, 3, seedDark);
    grid.setPixel(cx, cy - 1, seedHi);
  }
}

export function stampSakura(grid, cx, cy, large = true) {
  const pinkLight = '#fce7f3';
  const pinkMid = '#f472b6';
  const pinkDeep = '#db2777';
  const stamen = '#fef08a';

  if (large) {
    for (let i = 0; i < 5; i++) {
      const rad = (i / 5) * Math.PI * 2 - Math.PI / 2;
      const px = cx + Math.cos(rad) * 3.2;
      const py = cy + Math.sin(rad) * 3.2;
      grid.fillCircle(px, py, 1.6, pinkLight);
      grid.setPixel(Math.round((cx + px) / 2), Math.round((cy + py) / 2), pinkMid);
    }
    grid.fillCircle(cx, cy, 1.2, pinkDeep);
    grid.setPixel(cx, cy, stamen);
  } else {
    const pts = [[0, -2], [2, -1], [1, 2], [-1, 2], [-2, -1]];
    pts.forEach(([ox, oy], idx) => {
      grid.setPixel(cx + ox, cy + oy, idx % 2 === 0 ? pinkLight : pinkMid);
      grid.setPixel(cx + Math.sign(ox), cy + Math.sign(oy), pinkMid);
    });
    grid.setPixel(cx, cy, pinkDeep);
    grid.setPixel(cx, cy - 1, stamen);
  }
}

export function stampUchihaIris(grid, cx, cy, large = true) {
  const blueLight = '#93c5fd';
  const blueBright = '#3b82f6';
  const blueRoyal = '#1d4ed8';
  const indigoDeep = '#1e1b4b';
  const throatGold = '#fde047';

  if (large) {
    // Tall upright standard petals + drooping royal-blue falls
    grid.fillPoly([[cx, cy - 5], [cx - 2, cy - 1], [cx + 2, cy - 1]], blueLight);
    grid.fillPoly([[cx - 1, cy - 1], [cx - 5, cy + 2], [cx - 2, cy + 4], [cx, cy + 1]], blueRoyal);
    grid.fillPoly([[cx + 1, cy - 1], [cx + 5, cy + 2], [cx + 2, cy + 4], [cx, cy + 1]], blueRoyal);
    grid.fillPoly([[cx, cy], [cx - 2, cy + 4], [cx + 2, cy + 4]], indigoDeep);
    grid.fillCircle(cx, cy, 1.3, blueBright);
    grid.setPixel(cx - 1, cy + 1, throatGold);
    grid.setPixel(cx + 1, cy + 1, throatGold);
    grid.setPixel(cx, cy - 2, '#ffffff');
  } else {
    grid.setPixel(cx, cy - 3, blueLight);
    grid.fillRect(cx - 1, cy - 2, 3, 2, blueBright);
    grid.setPixel(cx - 2, cy, blueRoyal);
    grid.setPixel(cx + 2, cy, blueRoyal);
    grid.setPixel(cx - 3, cy + 1, indigoDeep);
    grid.setPixel(cx + 3, cy + 1, indigoDeep);
    grid.setPixel(cx, cy + 2, indigoDeep);
    grid.setPixel(cx, cy, throatGold);
  }
}

export function stampMiniButterfly(grid, cx, cy, frameIndex = 0) {
  const flap = frameIndex % 4;
  const wingSpread = flap === 1 || flap === 3 ? 2 : flap === 2 ? 1 : 3;
  const wingCyan = '#38bdf8';
  const wingGold = '#fde047';
  const wingEdge = '#1e3a8a';

  if (wingSpread >= 2) {
    grid.fillPoly([[cx, cy], [cx - wingSpread - 1, cy - 3], [cx - wingSpread, cy + 1]], wingCyan);
    grid.fillPoly([[cx, cy], [cx + wingSpread + 1, cy - 3], [cx + wingSpread, cy + 1]], wingCyan);
    grid.setPixel(cx - wingSpread, cy - 2, wingGold);
    grid.setPixel(cx + wingSpread, cy - 2, wingGold);
    grid.setPixel(cx - wingSpread - 1, cy - 3, wingEdge);
    grid.setPixel(cx + wingSpread + 1, cy - 3, wingEdge);
  } else {
    grid.fillRect(cx - 1, cy - 3, 3, 3, wingCyan);
    grid.setPixel(cx, cy - 3, wingGold);
  }
  grid.drawLine(cx, cy - 1, cx, cy + 2, PALETTE.outline);
}

/**
 * Draw compact held bouquet directly onto a 64x64 character grid at hand position (hx, hy).
 * `upright = true` is used when Naruto holds it straight up during faceplant or handoff.
 */
export function drawHeldBouquetOnCharacter(grid, hx, hy, stage, frameIndex = 0, { upright = false } = {}) {
  const s = Math.max(0, Math.min(5, Math.floor(stage || 0)));
  if (s === 0) return;

  const leafDark = '#15803d';
  const leafMid = '#22c55e';
  const leafBright = '#4ade80';
  const kraftLight = '#e6b88a';
  const kraftMid = '#c68b59';
  const kraftDark = '#8c5327';
  const ribbonRed = '#ef4444';
  const ribbonDark = '#b91c1c';

  // Local flower buffer so we can apply its own crisp outline cleanly over Naruto
  const bGrid = new PixelGrid(34, 34);
  const cx = 16;
  const cy = 22;

  if (s === 1) {
    // Stage 1: single slightly crooked white/yellow daisy held earnestly
    bGrid.drawLine(cx, cy + 5, cx + 1, cy - 2, leafDark);
    bGrid.drawLine(cx + 1, cy - 2, cx + 3, cy - 6, leafMid);
    bGrid.setPixel(cx + 2, cy, leafBright);
    bGrid.setPixel(cx - 1, cy + 1, leafMid);
    stampDaisy(bGrid, cx + 3, cy - 7, 1, true);
    bGrid.applyOutline();
  } else if (s === 2) {
    // Stage 2: charming small bunch of meadow wildflowers & green stems
    bGrid.drawLine(cx - 1, cy + 5, cx - 3, cy - 5, leafDark);
    bGrid.drawLine(cx, cy + 5, cx + 1, cy - 7, leafMid);
    bGrid.drawLine(cx + 1, cy + 5, cx + 4, cy - 4, leafDark);
    bGrid.fillRect(cx - 1, cy + 1, 3, 2, '#fde047'); // twine tie
    bGrid.fillCircle(cx, cy - 3, 3, leafMid);
    bGrid.setPixel(cx - 3, cy - 2, leafBright);
    bGrid.setPixel(cx + 3, cy - 2, leafBright);
    stampDaisy(bGrid, cx - 3, cy - 6, 1, false);
    stampDaisy(bGrid, cx + 2, cy - 8, 1, true);
    // Small buttercup & lavender bud
    bGrid.fillCircle(cx + 4, cy - 4, 1.4, '#facc15');
    bGrid.setPixel(cx + 4, cy - 4, '#ea580c');
    bGrid.fillCircle(cx - 1, cy - 4, 1.3, '#c084fc');
    bGrid.applyOutline();
  } else if (s === 3) {
    // Stage 3: kraft paper cone + red ribbon + golden Naruto sunflowers
    bGrid.fillPoly([[cx, cy + 7], [cx - 5, cy - 2], [cx + 5, cy - 2]], kraftMid);
    bGrid.fillPoly([[cx, cy + 7], [cx - 5, cy - 2], [cx, cy - 2]], kraftLight);
    bGrid.drawLine(cx, cy + 6, cx + 4, cy - 2, kraftDark);
    // Greenery crown
    bGrid.fillEllipse(cx, cy - 5, 6, 3.5, leafDark);
    bGrid.fillEllipse(cx, cy - 6, 5, 2.5, leafMid);
    // Red ribbon bow
    bGrid.fillRect(cx - 2, cy + 1, 5, 2, ribbonRed);
    bGrid.setPixel(cx - 3, cy + 2, ribbonDark);
    bGrid.setPixel(cx + 3, cy + 2, ribbonDark);
    // Flowers
    stampSunflower(bGrid, cx - 2, cy - 7, false);
    stampSunflower(bGrid, cx + 3, cy - 6, false);
    stampDaisy(bGrid, cx, cy - 10, 1, false);
    bGrid.applyOutline();
  } else if (s === 4) {
    // Stage 4: lush cascading bouquet adding pink sakura & royal-blue Uchiha irises
    bGrid.fillPoly([[cx - 6, cy - 3], [cx + 6, cy - 3], [cx + 1, cy + 8], [cx - 1, cy + 8]], kraftMid);
    bGrid.fillPoly([[cx - 6, cy - 3], [cx, cy - 3], [cx - 1, cy + 8]], kraftLight);
    bGrid.fillEllipse(cx, cy - 7, 8, 5, leafDark);
    bGrid.fillEllipse(cx, cy - 8, 7, 4, leafMid);
    // Cascading vine leaves
    bGrid.drawLine(cx - 6, cy - 5, cx - 9, cy - 1, leafBright);
    bGrid.drawLine(cx + 6, cy - 5, cx + 9, cy - 1, leafBright);
    // Ribbon + trailing tails
    bGrid.fillRect(cx - 3, cy + 1, 7, 2, ribbonRed);
    bGrid.drawLine(cx - 1, cy + 3, cx - 3, cy + 6, ribbonRed);
    bGrid.drawLine(cx + 1, cy + 3, cx + 3, cy + 6, ribbonDark);
    // Sakura + Uchiha Iris + Sunflower
    stampUchihaIris(bGrid, cx - 4, cy - 10, false);
    stampSakura(bGrid, cx + 4, cy - 10, false);
    stampSunflower(bGrid, cx, cy - 6, false);
    stampSakura(bGrid, cx - 5, cy - 5, false);
    stampUchihaIris(bGrid, cx + 5, cy - 5, false);
    bGrid.applyOutline();
  } else {
    // Stage 5: Giant Master Bouquet of Konoha + trailing ribbons + sparkles + fluttering butterfly
    bGrid.fillPoly([[cx - 7, cy - 3], [cx + 7, cy - 3], [cx + 1, cy + 8], [cx - 1, cy + 8]], kraftMid);
    bGrid.fillPoly([[cx - 7, cy - 3], [cx, cy - 3], [cx - 1, cy + 8]], kraftLight);
    // White tissue frill
    bGrid.fillEllipse(cx, cy - 4, 8, 2.5, '#ffffff');
    // Rich emerald canopy
    bGrid.fillEllipse(cx, cy - 9, 10, 6.5, leafDark);
    bGrid.fillEllipse(cx, cy - 10, 8.5, 5, leafMid);
    bGrid.setPixel(cx - 9, cy - 6, leafBright);
    bGrid.setPixel(cx + 9, cy - 6, leafBright);
    // Flowing red ribbons
    bGrid.fillRect(cx - 3, cy + 1, 7, 2, ribbonRed);
    const wave = frameIndex % 2 === 0 ? 1 : -1;
    bGrid.drawLine(cx - 2, cy + 3, cx - 5, cy + 8 + wave, ribbonRed);
    bGrid.drawLine(cx + 2, cy + 3, cx + 5, cy + 8 - wave, ribbonDark);
    // Bursting blooms
    stampUchihaIris(bGrid, cx, cy - 14, false);
    stampSakura(bGrid, cx - 5, cy - 12, false);
    stampSakura(bGrid, cx + 5, cy - 12, false);
    stampSunflower(bGrid, cx - 3, cy - 7, false);
    stampSunflower(bGrid, cx + 4, cy - 7, false);
    stampUchihaIris(bGrid, cx - 7, cy - 7, false);
    stampSakura(bGrid, cx + 7, cy - 8, false);
    stampDaisy(bGrid, cx, cy - 10, 1, false);
    bGrid.applyOutline();

    // Twinkling starlight pixels + animated pixel butterfly above the master bouquet
    const twinkleA = frameIndex % 2 === 0;
    bGrid.setPixel(cx - 10, cy - 14, twinkleA ? '#ffffff' : '#fde047');
    bGrid.setPixel(cx + 10, cy - 15, twinkleA ? '#fde047' : '#ffffff');
    if (twinkleA) {
      bGrid.setPixel(cx - 10, cy - 15, '#fef08a');
      bGrid.setPixel(cx - 10, cy - 13, '#fef08a');
    } else {
      bGrid.setPixel(cx + 10, cy - 16, '#fef08a');
      bGrid.setPixel(cx + 10, cy - 14, '#fef08a');
    }
    const bfX = cx + (frameIndex % 4 < 2 ? 7 : 6);
    const bfY = cy - 17 + (frameIndex % 2);
    stampMiniButterfly(bGrid, bfX, bfY, frameIndex);
  }

  const anchorOffsetY = upright ? cy + 5 : cy + 3;
  grid.blit(bGrid, hx - cx, hy - anchorOffsetY);
}

/**
 * Build high-detail 48x48 logical pixel standalone bouquet grid for HUD & world meshes.
 */
export function buildBouquetGrid(stage, frameIndex = 0) {
  const s = Math.max(0, Math.min(5, Math.floor(stage || 0)));
  const grid = new PixelGrid(48, 48);
  if (s === 0) return grid;

  const leafDark = '#14532d';
  const leafMid = '#16a34a';
  const leafBright = '#4ade80';
  const kraftLight = '#f3cfa4';
  const kraftMid = '#d49a6a';
  const kraftDark = '#9c6334';
  const ribbonRed = '#ef4444';
  const ribbonDark = '#991b1b';

  const cx = 24;

  if (s === 1) {
    // Stage 1: Single slightly crooked daisy held earnestly
    grid.drawLine(cx - 2, 41, cx, 26, leafDark, 2);
    grid.drawLine(cx, 26, cx + 3, 17, leafMid, 2);
    grid.fillPoly([[cx, 31], [cx - 6, 28], [cx - 2, 33]], leafBright);
    grid.fillPoly([[cx + 1, 28], [cx + 7, 25], [cx + 3, 30]], leafMid);
    stampDaisy(grid, cx + 3, 15, 2, true);
    grid.applyOutline();
    return grid;
  }

  if (s === 2) {
    // Stage 2: Small gathered meadow wildflower bunch
    grid.drawLine(cx - 2, 41, cx - 6, 20, leafDark, 2);
    grid.drawLine(cx, 41, cx + 1, 16, leafMid, 2);
    grid.drawLine(cx + 2, 41, cx + 7, 21, leafDark, 2);
    grid.fillEllipse(cx, 24, 8, 5, leafDark);
    grid.fillEllipse(cx, 23, 6.5, 3.5, leafMid);
    grid.fillRect(cx - 3, 33, 6, 3, '#facc15');
    grid.drawLine(cx - 3, 34, cx + 2, 34, '#ca8a04');
    stampDaisy(grid, cx - 6, 19, 2, false);
    stampDaisy(grid, cx + 2, 15, 2, true);
    stampDaisy(grid, cx + 7, 21, 1, false);
    grid.fillCircle(cx - 1, 22, 2.2, '#c084fc');
    grid.setPixel(cx - 1, 22, '#fef08a');
    grid.applyOutline();
    return grid;
  }

  if (s === 3) {
    // Stage 3: Fuller bouquet in warm kraft cone + red ribbon + golden Naruto sunflowers
    grid.fillPoly([[cx - 9, 24], [cx + 9, 24], [cx + 2, 43], [cx - 2, 43]], kraftMid);
    grid.fillPoly([[cx - 9, 24], [cx, 24], [cx - 1, 43], [cx - 2, 43]], kraftLight);
    grid.drawLine(cx + 2, 42, cx + 8, 25, kraftDark);
    grid.fillEllipse(cx, 20, 12, 7, leafDark);
    grid.fillEllipse(cx, 19, 10, 5.5, leafMid);
    // Red bow
    grid.fillRect(cx - 5, 32, 10, 3, ribbonRed);
    grid.fillPoly([[cx - 5, 32], [cx - 9, 30], [cx - 8, 35]], ribbonRed);
    grid.fillPoly([[cx + 5, 32], [cx + 9, 30], [cx + 8, 35]], ribbonDark);
    grid.drawLine(cx - 1, 35, cx - 4, 41, ribbonRed);
    grid.drawLine(cx + 1, 35, cx + 4, 41, ribbonDark);
    // Sunflowers & daisies
    stampSunflower(grid, cx - 5, 18, true);
    stampSunflower(grid, cx + 5, 19, true);
    stampDaisy(grid, cx, 12, 2, false);
    grid.applyOutline();
    return grid;
  }

  if (s === 4) {
    // Stage 4: Lush cascading bouquet with pink sakura & deep blue Uchiha irises
    grid.fillPoly([[cx - 11, 24], [cx + 11, 24], [cx + 2, 44], [cx - 2, 44]], kraftMid);
    grid.fillPoly([[cx - 11, 24], [cx, 24], [cx - 1, 44], [cx - 2, 44]], kraftLight);
    grid.fillEllipse(cx, 23, 12, 3, '#fff1f2');
    grid.fillEllipse(cx, 18, 15, 9, leafDark);
    grid.fillEllipse(cx, 17, 13, 7.5, leafMid);
    // Cascading side vines
    grid.drawLine(cx - 13, 20, cx - 18, 27, leafBright, 2);
    grid.drawLine(cx + 13, 20, cx + 18, 27, leafBright, 2);
    // Ribbon
    grid.fillRect(cx - 6, 32, 12, 3, ribbonRed);
    grid.fillCircle(cx - 7, 33, 2, ribbonRed);
    grid.fillCircle(cx + 7, 33, 2, ribbonDark);
    grid.drawLine(cx - 2, 35, cx - 6, 43, ribbonRed, 2);
    grid.drawLine(cx + 2, 35, cx + 6, 43, ribbonDark, 2);
    // Flowers
    stampUchihaIris(grid, cx - 6, 12, true);
    stampSakura(grid, cx + 6, 12, true);
    stampSunflower(grid, cx, 19, true);
    stampSakura(grid, cx - 11, 20, false);
    stampUchihaIris(grid, cx + 11, 20, false);
    stampDaisy(grid, cx, 11, 1, false);
    grid.applyOutline();
    return grid;
  }

  // Stage 5: Magnificent Giant Master-Bouquet of Konoha
  grid.fillPoly([[cx - 12, 24], [cx + 12, 24], [cx + 3, 44], [cx - 3, 44]], kraftMid);
  grid.fillPoly([[cx - 12, 24], [cx, 24], [cx - 1, 44], [cx - 3, 44]], kraftLight);
  grid.fillEllipse(cx, 23, 14, 3.5, '#ffffff');
  grid.fillEllipse(cx, 17, 18, 11, leafDark);
  grid.fillEllipse(cx, 16, 16, 9, leafMid);
  grid.drawLine(cx - 15, 19, cx - 20, 28, leafBright, 2);
  grid.drawLine(cx + 15, 19, cx + 20, 28, leafBright, 2);

  // Luxe double ribbon with animated breeze
  const sway = frameIndex % 2 === 0 ? 1 : -1;
  grid.fillRect(cx - 6, 32, 12, 3, ribbonRed);
  grid.fillCircle(cx - 8, 33, 2.4, ribbonRed);
  grid.fillCircle(cx + 8, 33, 2.4, ribbonDark);
  grid.drawLine(cx - 2, 35, cx - 8 + sway, 45, ribbonRed, 2);
  grid.drawLine(cx + 2, 35, cx + 8 + sway, 45, ribbonDark, 2);

  // Abundant multi-flower arrangement
  stampUchihaIris(grid, cx, 9, true);
  stampSakura(grid, cx - 8, 11, true);
  stampSakura(grid, cx + 8, 11, true);
  stampSunflower(grid, cx - 5, 19, true);
  stampSunflower(grid, cx + 6, 19, true);
  stampUchihaIris(grid, cx - 13, 18, true);
  stampUchihaIris(grid, cx + 13, 18, true);
  stampSakura(grid, cx, 23, false);
  stampDaisy(grid, cx - 3, 13, 1, false);
  stampDaisy(grid, cx + 4, 13, 1, false);
  // Baby's breath white buds
  [[-15, 13], [15, 13], [-17, 23], [17, 23], [0, 4]].forEach(([ox, oy]) => {
    grid.setPixel(cx + ox, oy, '#ffffff');
    grid.setPixel(cx + ox + 1, oy, '#fef08a');
  });

  grid.applyOutline();

  // Animated twinkling sparkles & fluttering pixel butterfly
  const sparkleShift = frameIndex % 2 === 0;
  const drawSparkle = (sx, sy, bright) => {
    grid.setPixel(sx, sy, '#ffffff');
    if (bright) {
      grid.setPixel(sx - 1, sy, '#fef08a');
      grid.setPixel(sx + 1, sy, '#fef08a');
      grid.setPixel(sx, sy - 1, '#fef08a');
      grid.setPixel(sx, sy + 1, '#fef08a');
    }
  };
  drawSparkle(6, 8, sparkleShift);
  drawSparkle(42, 10, !sparkleShift);
  drawSparkle(8, 28, !sparkleShift);

  const bfX = 37 + (frameIndex % 4 === 1 ? 1 : frameIndex % 4 === 3 ? -1 : 0);
  const bfY = 6 + (frameIndex % 2);
  stampMiniButterfly(grid, bfX, bfY, frameIndex);

  return grid;
}

export function createBouquetController() {
  const texCache = new Map();
  const urlCache = new Map();

  function getCanvas(stage, frameIndex = 0) {
    const s = Math.max(0, Math.min(5, Math.floor(stage || 0)));
    const f = s === 5 ? Math.abs(Math.floor(frameIndex || 0)) % 4 : 0;
    const grid = buildBouquetGrid(s, f);
    return grid.toCanvas(3); // 144x144 crisp integer pixel blocks
  }

  return {
    getTexture(stage, frameIndex = 0) {
      const s = Math.max(0, Math.min(5, Math.floor(stage || 0)));
      const f = s === 5 ? Math.abs(Math.floor(frameIndex || 0)) % 4 : 0;
      const key = `${s}_${f}`;
      if (!texCache.has(key)) {
        texCache.set(key, canvasToThreeTexture(getCanvas(s, f)));
      }
      return texCache.get(key);
    },

    getDataURL(stage) {
      const s = Math.max(0, Math.min(5, Math.floor(stage || 0)));
      if (!urlCache.has(s)) {
        const canvas = getCanvas(s, 0);
        urlCache.set(s, typeof canvas.toDataURL === 'function' ? canvas.toDataURL('image/png') : '');
      }
      return urlCache.get(s);
    },
  };
}
