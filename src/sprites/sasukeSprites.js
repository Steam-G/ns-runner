import { PixelGrid, PALETTE, canvasToThreeTexture } from './pixelCanvas.js';
import { drawHeldBouquetOnCharacter } from './bouquetSprites.js';

function normalizeSasukePose(poseName) {
  switch (poseName) {
    case 'sigh':
      return 'sigh';
    case 'take_bouquet':
      return 'take_bouquet';
    case 'hold_hands':
      return 'hold_hands';
    case 'wipe_cheek':
      return 'wipe_cheek';
    case 'kiss_cheek':
      return 'kiss_cheek';
    case 'halt_palm_distant':
      return 'halt_palm_distant';
    case 'idle_wait':
    default:
      return 'idle_wait';
  }
}

/**
 * Draw Sasuke's Part 1 Classic head facing LEFT (toward approaching Naruto).
 * Iconic Uchiha black/navy spiky duckbutt hair flaring right-back + long side bangs framing face!
 */
function drawSasukeHead(grid, hx, hy, {
  expression = 'cool',
  sweatDrop = false,
  sighPuff = false,
} = {}) {
  // 1. Headband cloth tie behind head (on right)
  grid.drawLine(hx + 6, hy - 4, hx + 11, hy - 3, PALETTE.headbandBlueDark, 2);
  grid.drawLine(hx + 6, hy - 3, hx + 10, hy, PALETTE.headbandBlue, 1);

  // 2. Iconic Uchiha spiky duckbutt hair flaring rightward-upward behind head
  const backSpikes = [
    [[hx - 2, hy - 9], [hx + 6, hy - 16], [hx + 6, hy - 7]],
    [[hx + 2, hy - 9], [hx + 13, hy - 15], [hx + 8, hy - 5]],
    [[hx + 4, hy - 6], [hx + 15, hy - 9], [hx + 8, hy - 1]],
    [[hx + 4, hy - 3], [hx + 13, hy - 3], [hx + 6, hy + 2]],
    [[hx - 6, hy - 7], [hx - 3, hy - 14], [hx + 2, hy - 9]],
  ];
  grid.fillEllipse(hx + 1, hy - 7, 7.5, 5.5, PALETTE.sasukeHairDark);
  backSpikes.forEach((tri, idx) => {
    grid.fillPoly(tri, idx % 2 === 0 ? PALETTE.sasukeHairDark : PALETTE.sasukeHairMid);
    grid.drawLine(tri[0][0] + 1, tri[0][1], tri[1][0] - 1, tri[1][1] + 1, PALETTE.sasukeHairHi);
  });
  // Rich slate-blue anime hair sheen band across crown (matching reference GBA/DS pixel art!)
  grid.fillEllipse(hx + 1, hy - 9, 5.5, 2.2, PALETTE.sasukeHairHi);
  grid.drawLine(hx - 2, hy - 10, hx + 5, hy - 10, '#5b7db1');

  // 3. Fair pale Uchiha face facing LEFT
  grid.fillEllipse(hx - 1, hy + 1, 6, 6, PALETTE.sasukeSkin);
  grid.fillRect(hx - 6, hy - 3, 9, 7, PALETTE.sasukeSkin);
  grid.fillRect(hx - 5, hy - 2, 4, 3, PALETTE.sasukeSkinLight);
  grid.drawLine(hx - 5, hy + 6, hx + 2, hy + 6, PALETTE.sasukeSkinShade);
  // Right ear peeking between bangs and back spikes
  grid.fillRect(hx + 4, hy, 2, 3, PALETTE.sasukeSkin);

  // 4. Blue Konoha Forehead Protector with silver metal leaf plate on front-left
  grid.fillRect(hx - 7, hy - 6, 13, 4, PALETTE.headbandBlue);
  grid.drawLine(hx - 7, hy - 3, hx + 5, hy - 3, PALETTE.headbandBlueDark);
  grid.fillRect(hx - 6, hy - 6, 7, 3, PALETTE.metalMid);
  grid.setPixel(hx - 5, hy - 6, PALETTE.metalLight);
  grid.setPixel(hx - 4, hy - 5, PALETTE.metalLight);
  grid.setPixel(hx - 3, hy - 5, PALETTE.leafSymbol);

  // 5. Long front Uchiha bangs framing BOTH sides of Sasuke's face!
  grid.fillPoly([[hx - 7, hy - 6], [hx - 5, hy - 6], [hx - 6, hy + 5], [hx - 8, hy + 3]], PALETTE.sasukeHairBlack);
  grid.fillPoly([[hx + 1, hy - 6], [hx + 4, hy - 6], [hx + 3, hy + 6], [hx + 1, hy + 4]], PALETTE.sasukeHairBlack);
  grid.drawLine(hx + 2, hy - 5, hx + 2, hy + 2, PALETTE.sasukeHairMid);

  // 6. Expressions
  if (expression === 'sigh') {
    // Closed tired eyes + slight frown
    grid.drawLine(hx - 5, hy, hx - 3, hy, PALETTE.sasukeEye);
    grid.drawLine(hx - 1, hy, hx, hy, PALETTE.sasukeEye);
    grid.drawLine(hx - 4, hy + 4, hx - 2, hy + 4, PALETTE.sasukeSkinShade);
    if (sighPuff) {
      grid.fillEllipse(hx - 11, hy + 2, 2, 1.2, '#e2e8f0');
      grid.setPixel(hx - 9, hy + 3, '#cbd5e1');
    }
  } else if (expression === 'kiss') {
    // Gently closed eyes + warm blush + soft kiss lips on left profile
    grid.drawLine(hx - 5, hy, hx - 3, hy, PALETTE.sasukeEye);
    grid.fillRect(hx - 4, hy + 2, 2, 1, PALETTE.blushSoft);
    grid.setPixel(hx - 6, hy + 3, '#e11d48');
  } else if (expression === 'warm') {
    // Softened onyx eyes + subtle warm Uchiha half-smile + faint cheek warmth
    grid.fillRect(hx - 5, hy - 1, 2, 2, PALETTE.white);
    grid.setPixel(hx - 5, hy - 1, PALETTE.sasukeEye);
    grid.setPixel(hx - 5, hy, PALETTE.sasukeEye);
    grid.fillRect(hx - 1, hy - 1, 2, 2, PALETTE.white);
    grid.setPixel(hx - 1, hy - 1, PALETTE.sasukeEye);
    grid.setPixel(hx - 3, hy + 2, PALETTE.blushSoft);
    // Subtle warm half-smile
    grid.drawLine(hx - 4, hy + 4, hx - 2, hy + 4, '#9f5843');
    grid.setPixel(hx - 1, hy + 3, '#9f5843');
  } else if (expression === 'dry') {
    // Half-lidded flat unimpressed Uchiha stare
    grid.drawLine(hx - 6, hy - 2, hx - 3, hy - 2, PALETTE.sasukeHairBlack);
    grid.drawLine(hx - 2, hy - 2, hx, hy - 2, PALETTE.sasukeHairBlack);
    grid.setPixel(hx - 5, hy - 1, PALETTE.sasukeEye);
    grid.setPixel(hx - 1, hy - 1, PALETTE.sasukeEye);
    grid.drawLine(hx - 4, hy + 4, hx - 2, hy + 4, '#7c4a3a');
  } else {
    // 'cool': sharp composed Uchiha onyx eyes
    grid.drawLine(hx - 5, hy - 2, hx - 3, hy - 2, PALETTE.sasukeHairBlack);
    grid.fillRect(hx - 5, hy - 1, 2, 2, PALETTE.white);
    grid.setPixel(hx - 5, hy - 1, PALETTE.sasukeEye);
    grid.setPixel(hx - 5, hy, PALETTE.sasukeEye);

    grid.fillRect(hx - 1, hy - 1, 2, 2, PALETTE.white);
    grid.setPixel(hx - 1, hy - 1, PALETTE.sasukeEye);
    grid.setPixel(hx - 1, hy, PALETTE.sasukeEye);
    grid.drawLine(hx - 4, hy + 4, hx - 2, hy + 4, PALETTE.sasukeSkinShade);
  }

  if (sweatDrop) {
    grid.fillRect(hx + 5, hy - 5, 2, 3, '#bae6fd');
    grid.setPixel(hx + 5, hy - 6, '#ffffff');
  }
}

/**
 * Draw Sasuke's Part 1 leg (white shorts, thigh bandages + blue pouch, calf bandages, blue sandals).
 */
function drawSasukeLeg(grid, hipX, hipY, footX, footY, isFront = true) {
  const shortCol = isFront ? PALETTE.shortsLight : PALETTE.shortsMid;
  const bandCol = isFront ? PALETTE.shortsMid : PALETTE.shortsShade;
  const sandal = isFront ? PALETTE.sandalBlue : PALETTE.konohaBlueDark;

  // White shorts leg
  grid.drawLine(hipX, hipY, hipX + (footX - hipX) * 0.45, hipY + 7, shortCol, 5);
  grid.drawLine(hipX - 2, hipY + 7, hipX + 2, hipY + 7, PALETTE.shortsShade);

  if (isFront) {
    // Blue thigh straps + Uchiha kunai holster on thigh
    grid.drawLine(hipX - 2, hipY + 4, hipX + 2, hipY + 4, PALETTE.uchihaBlue);
    grid.fillRect(hipX + 2, hipY + 2, 2, 5, PALETTE.uchihaBlueDark);
  }

  // Exposed knee
  const kneeX = Math.round((hipX + footX) * 0.5);
  const kneeY = hipY + 9;
  grid.fillCircle(kneeX, kneeY, 1.8, PALETTE.sasukeSkin);

  // White calf bandages + blue shinobi trims
  grid.drawLine(kneeX, kneeY + 2, footX, footY - 2, bandCol, 3);
  grid.drawLine(kneeX - 1, kneeY + 1, kneeX + 1, kneeY + 1, PALETTE.uchihaBlue);

  // Blue shinobi sandal facing left
  grid.fillRect(footX - 4, footY - 1, 6, 3, sandal);
  grid.fillRect(footX - 2, footY - 1, 3, 1, PALETTE.sandalBlueLight);
  grid.fillRect(footX - 5, footY, 2, 2, PALETTE.sasukeSkin); // toes on left
  grid.drawLine(footX - 5, footY + 2, footX + 2, footY + 2, PALETTE.sandalSole);
}

/**
 * Draw Sasuke's Part 1 arm (navy short sleeve + pale elbow + white forearm warmer with blue bands).
 */
function drawSasukeArm(grid, sx, sy, ex, ey, hx, hy, darker = false) {
  const sleeve = darker ? PALETTE.uchihaBlueDark : PALETTE.uchihaBlue;
  const warmer = darker ? PALETTE.shortsMid : PALETTE.shortsLight;

  // Continuous pale upper arm from shoulder to elbow, then Uchiha short sleeve over upper 65%
  grid.drawLine(sx, sy, ex, ey, PALETTE.sasukeSkin, 3);
  const mx = Math.round(sx + (ex - sx) * 0.65);
  const my = Math.round(sy + (ey - sy) * 0.65);
  grid.drawLine(sx, sy, mx, my, sleeve, 4);
  grid.fillCircle(ex, ey, 1.6, PALETTE.sasukeSkin);

  // White forearm warmer + blue wrist/elbow bands
  grid.drawLine(ex, ey, hx, hy, warmer, 3);
  grid.setPixel(ex, ey, PALETTE.uchihaBlue);
  grid.fillCircle(hx, hy, 1.7, PALETTE.sasukeSkin);
  grid.setPixel(Math.round(hx * 0.8 + ex * 0.2), Math.round(hy * 0.8 + ey * 0.2), PALETTE.uchihaBlue);
}

/**
 * Draw Sasuke's Part 1 high-collar navy Uchiha shirt torso.
 */
function drawSasukeTorso(grid, tx, ty, leanLeft = 0) {
  grid.fillPoly([
    [tx - 5 - leanLeft, ty],
    [tx + 6 - leanLeft, ty],
    [tx + 5, ty + 14],
    [tx - 5, ty + 14],
  ], PALETTE.uchihaBlue);

  // Shading & highlight
  grid.fillPoly([
    [tx + 2 - leanLeft, ty],
    [tx + 6 - leanLeft, ty],
    [tx + 5, ty + 14],
    [tx + 1, ty + 14],
  ], PALETTE.uchihaBlueDark);
  grid.drawLine(tx - 3 - leanLeft, ty + 3, tx - 3, ty + 12, PALETTE.uchihaBlueLight, 2);

  // Subtle peek of red/white Uchiha fan crest on back edge!
  grid.setPixel(tx + 5 - leanLeft, ty + 4, PALETTE.uchihaRed);
  grid.setPixel(tx + 5 - leanLeft, ty + 5, PALETTE.uchihaRed);
  grid.setPixel(tx + 5 - leanLeft, ty + 6, PALETTE.uchihaWhite);

  // Iconic high popped Uchiha fan collar framing neck & jaw!
  grid.fillPoly([
    [tx - 7 - leanLeft, ty - 4],
    [tx + 7 - leanLeft, ty - 4],
    [tx + 6 - leanLeft, ty + 2],
    [tx - 5 - leanLeft, ty + 2],
  ], PALETTE.uchihaBlue);
  grid.drawLine(tx - 6 - leanLeft, ty - 4, tx + 6 - leanLeft, ty - 4, PALETTE.uchihaBlueLight);
  grid.fillRect(tx - 4 - leanLeft, ty - 2, 4, 2, PALETTE.uchihaBlueDark); // inner collar hollow

  // White shorts waist pelvis block
  grid.fillRect(tx - 5, ty + 14, 11, 3, PALETTE.shortsLight);
  grid.drawLine(tx, ty + 14, tx, ty + 16, PALETTE.shortsShade);
}

export function buildSasukeGrid(poseName, frameIndex = 0, heldBouquetStage = 0) {
  const pose = normalizeSasukePose(poseName);
  const f = Math.abs(Math.floor(frameIndex || 0));
  const bStage = Math.max(0, Math.min(5, Math.floor(heldBouquetStage || 0)));
  const breatheY = f % 4 >= 2 ? 1 : 0;
  const grid = new PixelGrid(64, 64);
  let bouquetAnchor = null;

  if (pose === 'idle_wait') {
    // Standing coolly with arms crossed over chest
    drawSasukeLeg(grid, 30, 44, 28, 59, false);
    drawSasukeTorso(grid, 33, 29 + breatheY, 0);
    drawSasukeLeg(grid, 35, 44, 37, 59, true);
    drawSasukeHead(grid, 33, 19 + breatheY, { expression: 'cool' });

    // Crossed arms with crisp white forearm warmers across chest
    drawSasukeArm(grid, 28, 32 + breatheY, 27, 36 + breatheY, 35, 36 + breatheY, true);
    drawSasukeArm(grid, 37, 32 + breatheY, 38, 37 + breatheY, 29, 37 + breatheY, false);
  } else if (pose === 'sigh') {
    // Tired "Usuratonkachi..." — eyes closed, front hand raised to forehead, side hand on hip (or holding bouquet)
    drawSasukeLeg(grid, 30, 44, 28, 59, false);
    drawSasukeTorso(grid, 33, 30, 0);
    drawSasukeLeg(grid, 35, 44, 37, 59, true);
    drawSasukeHead(grid, 32, 20, { expression: 'sigh', sighPuff: f % 2 === 0 });

    drawSasukeArm(grid, 29, 32, 23, 26, 27, 20, true); // hand at temple/forehead
    if (bStage > 0) {
      drawSasukeArm(grid, 37, 32, 41, 36, 40, 38, false);
      bouquetAnchor = { x: 40, y: 36, upright: false };
    } else {
      drawSasukeArm(grid, 37, 32, 41, 37, 37, 42, false);
    }
  } else if (pose === 'take_bouquet') {
    // Reaching out both arms toward Naruto on the left to accept/cradle the bouquet
    drawSasukeArm(grid, 29, 32 + breatheY, 23, 35 + breatheY, 18, 34 + breatheY, true);
    drawSasukeLeg(grid, 30, 44, 27, 59, false);
    drawSasukeTorso(grid, 33, 29 + breatheY, 1);
    drawSasukeLeg(grid, 35, 44, 37, 59, true);
    drawSasukeHead(grid, 32, 19 + breatheY, { expression: 'warm' });
    drawSasukeArm(grid, 36, 32 + breatheY, 28, 36 + breatheY, 20, 35 + breatheY, false);

    if (bStage > 0) {
      bouquetAnchor = { x: 17, y: 33 + breatheY, upright: true };
    }
  } else if (pose === 'hold_hands') {
    // Standing close, reaching front hand forward-down-left to clasp Naruto's hand + holding bouquet at hip!
    drawSasukeArm(grid, 29, 32 + breatheY, 23, 36 + breatheY, 17, 39 + breatheY, true);
    drawSasukeLeg(grid, 29, 44, 26, 59, false);
    drawSasukeTorso(grid, 32, 29 + breatheY, 1);
    drawSasukeLeg(grid, 34, 44, 36, 59, true);
    drawSasukeHead(grid, 31, 19 + breatheY, { expression: 'warm' });
    if (bStage > 0) {
      drawSasukeArm(grid, 36, 32 + breatheY, 40, 36 + breatheY, 40, 38 + breatheY, false);
      bouquetAnchor = { x: 40, y: 36 + breatheY, upright: false };
    } else {
      drawSasukeArm(grid, 36, 32 + breatheY, 39, 37 + breatheY, 36, 42 + breatheY, false);
    }
  } else if (pose === 'wipe_cheek') {
    // Leaning gently left, extending front arm up-left to wipe mud off Naruto's cheek + side arm holding bouquet!
    const wipeShift = f % 2 === 0 ? 0 : -1;
    drawSasukeLeg(grid, 29, 44, 25, 59, false);
    drawSasukeTorso(grid, 32, 29, 2);
    drawSasukeLeg(grid, 34, 44, 37, 59, true);
    drawSasukeHead(grid, 29, 19, { expression: 'warm' });

    // Gentle outstretched arm reaching Naruto's cheek at left edge
    drawSasukeArm(grid, 31, 31, 22, 27, 13, 23 + wipeShift, false);
    // Soft white handkerchief/cloth corner in Sasuke's hand
    grid.fillRect(10, 22 + wipeShift, 3, 3, PALETTE.white);
    grid.setPixel(10, 24 + wipeShift, PALETTE.mudMid);

    // Side arm holding Naruto's bouquet at hip (or resting at hip)
    if (bStage > 0) {
      drawSasukeArm(grid, 35, 32, 39, 36, 40, 38, false);
      bouquetAnchor = { x: 40, y: 36, upright: false };
    } else {
      drawSasukeArm(grid, 35, 32, 38, 37, 36, 41, false);
    }
  } else if (pose === 'kiss_cheek') {
    // Leaning smoothly left, eyes closed, warm blush, kissing Naruto's cheek while cradling bouquet in side hand!
    drawSasukeArm(grid, 28, 32, 21, 35, 16, 35, true);
    drawSasukeLeg(grid, 29, 44, 25, 59, false);
    drawSasukeTorso(grid, 31, 30, 4);
    drawSasukeLeg(grid, 34, 44, 38, 59, true);
    drawSasukeHead(grid, 25, 20, { expression: 'kiss' });
    if (bStage > 0) {
      drawSasukeArm(grid, 34, 32, 38, 36, 39, 38, false);
      bouquetAnchor = { x: 40, y: 36, upright: false };
    } else {
      drawSasukeArm(grid, 34, 32, 26, 34, 19, 33, false);
    }
  } else if (pose === 'halt_palm_distant') {
    // Arm extended straight forward to the LEFT, palm raised vertically stopping muddy Naruto at 2.8u!
    drawSasukeLeg(grid, 30, 44, 28, 59, false);
    drawSasukeTorso(grid, 33, 29, 0);
    drawSasukeLeg(grid, 35, 44, 37, 59, true);
    drawSasukeHead(grid, 33, 19, { expression: 'dry', sweatDrop: true });

    // Back arm on hip, front arm extended straight left with raised vertical palm
    drawSasukeArm(grid, 37, 32, 40, 37, 37, 42, false);
    drawSasukeArm(grid, 29, 30, 20, 30, 12, 30, false);
    // Upright open STOP palm!
    grid.fillRect(10, 25, 3, 7, PALETTE.sasukeSkinLight);
    grid.setPixel(10, 25, PALETTE.sasukeSkin);
  }

  grid.applyOutline();
  if (bouquetAnchor && bStage > 0) {
    drawHeldBouquetOnCharacter(grid, bouquetAnchor.x, bouquetAnchor.y, bStage, f, {
      upright: bouquetAnchor.upright,
    });
  }
  return grid;
}

export function createSasukeController() {
  const texCache = new Map();

  return {
    getTexture(poseName, frameIndex = 0, bouquetStage = 0) {
      const pose = normalizeSasukePose(poseName);
      const f = Math.abs(Math.floor(frameIndex || 0)) % 4;
      const b = typeof bouquetStage === 'number'
        ? Math.max(0, Math.min(5, Math.floor(bouquetStage)))
        : 0;
      const key = `${pose}_${f}_${b}`;
      if (!texCache.has(key)) {
        const grid = buildSasukeGrid(pose, f, b);
        texCache.set(key, canvasToThreeTexture(grid.toCanvas(2))); // 128x128 crisp nearest-neighbor
      }
      return texCache.get(key);
    },
  };
}
