import { PixelGrid, PALETTE, canvasToThreeTexture } from './pixelCanvas.js';
import { drawHeldBouquetOnCharacter } from './bouquetSprites.js';

/**
 * Normalize any animation state alias from gameplay or cutscene director.
 */
function normalizeNarutoAnim(animName) {
  switch (animName) {
    case 'run':
    case 'running':
      return 'run';
    case 'jump':
    case 'jumping':
      return 'jump';
    case 'double_jump':
    case 'doubleJump':
    case 'chakra_jump':
      return 'double_jump';
    case 'trip_start':
    case 'tripping':
      return 'trip_start';
    case 'faceplant':
    case 'mud_faceplant':
      return 'faceplant';
    case 'mud_recover':
    case 'recover':
      return 'mud_recover';
    case 'rock_stumble':
    case 'stumble':
      return 'rock_stumble';
    case 'banana_slide':
    case 'sliding':
      return 'banana_slide';
    case 'bee_panic':
    case 'panic':
      return 'bee_panic';
    case 'sheepish':
      return 'sheepish';
    case 'blush_happy':
    case 'blush':
      return 'blush_happy';
    case 'give_bouquet':
    case 'present_bouquet':
      return 'give_bouquet';
    case 'idle':
    default:
      return 'idle';
  }
}

/**
 * Draw Naruto's Part 1 Classic head facing RIGHT centered at (hx, hy).
 * Returns exact facial landmark coordinates for mud crust eye/plate/grin preservation & cheekWiped!
 */
function drawNarutoHeadUpright(grid, hx, hy, {
  expression = 'grin',
  tailPhase = 0,
  streamTails = true,
  sweatDrop = false,
} = {}) {
  // 1. Streaming blue Konoha headband tails behind head
  if (streamTails) {
    const wave1 = Math.round(Math.sin(tailPhase * 1.1) * 2);
    const wave2 = Math.round(Math.cos(tailPhase * 1.1) * 2);
    grid.drawLine(hx - 6, hy - 4, hx - 14, hy - 6 + wave1, PALETTE.headbandBlue, 2);
    grid.drawLine(hx - 14, hy - 6 + wave1, hx - 19, hy - 5 - wave2, PALETTE.headbandBlueDark, 2);
    grid.drawLine(hx - 6, hy - 2, hx - 13, hy + 1 + wave2, PALETTE.headbandBlueDark, 2);
    grid.drawLine(hx - 13, hy + 1 + wave2, hx - 17, hy + 2 + wave1, PALETTE.headbandBlue, 1);
  } else {
    // Gentle resting tails behind head
    grid.drawLine(hx - 6, hy - 4, hx - 11, hy - 2, PALETTE.headbandBlue, 2);
    grid.drawLine(hx - 6, hy - 3, hx - 10, hy + 2, PALETTE.headbandBlueDark, 2);
  }

  // 2. Iconic spiky golden-yellow Part 1 hair crown
  const spikes = [
    [[hx - 7, hy - 5], [hx - 12, hy - 9], [hx - 5, hy - 9]],
    [[hx - 6, hy - 7], [hx - 9, hy - 14], [hx - 2, hy - 10]],
    [[hx - 3, hy - 8], [hx - 4, hy - 16], [hx + 1, hy - 10]],
    [[hx - 1, hy - 8], [hx + 2, hy - 17], [hx + 5, hy - 10]],
    [[hx + 3, hy - 8], [hx + 8, hy - 15], [hx + 7, hy - 8]],
    [[hx + 5, hy - 7], [hx + 11, hy - 11], [hx + 7, hy - 5]],
    [[hx - 7, hy - 3], [hx - 11, hy - 4], [hx - 7, hy + 1]],
  ];
  // Base hair dome
  grid.fillEllipse(hx, hy - 7, 7.5, 5, PALETTE.narutoHair);
  spikes.forEach((tri, i) => {
    grid.fillPoly(tri, i % 2 === 0 ? PALETTE.narutoHair : PALETTE.narutoHairShade);
    // Bright sunlit yellow tips
    grid.setPixel(tri[1][0], tri[1][1] + 1, PALETTE.narutoHairLight);
    grid.setPixel(tri[1][0], tri[1][1] + 2, PALETTE.narutoHairLight);
  });
  grid.fillEllipse(hx, hy - 8, 5, 2.5, PALETTE.narutoHairLight);

  // 3. Face & ear (warm peach skin)
  grid.fillEllipse(hx + 1, hy + 1, 6.2, 6.2, PALETTE.narutoSkin);
  grid.fillRect(hx - 3, hy - 3, 9, 7, PALETTE.narutoSkin);
  // Forehead/cheek highlight & jaw shade
  grid.fillRect(hx + 1, hy - 2, 4, 3, PALETTE.narutoSkinLight);
  grid.drawLine(hx - 2, hy + 6, hx + 5, hy + 6, PALETTE.narutoSkinShade);
  // Left ear
  grid.fillRect(hx - 6, hy, 2, 4, PALETTE.narutoSkin);
  grid.setPixel(hx - 6, hy + 1, PALETTE.narutoSkinShade);

  // 4. Konoha Forehead Protector (blue band + silver leaf metal plate)
  grid.fillRect(hx - 6, hy - 6, 14, 4, PALETTE.headbandBlue);
  grid.drawLine(hx - 6, hy - 3, hx + 7, hy - 3, PALETTE.headbandBlueDark);
  // Silver metal plate
  grid.fillRect(hx - 1, hy - 6, 8, 3, PALETTE.metalMid);
  grid.setPixel(hx, hy - 6, PALETTE.metalLight);
  grid.setPixel(hx + 1, hy - 5, PALETTE.metalLight);
  grid.setPixel(hx + 5, hy - 6, PALETTE.metalDark);
  // Tiny leaf village swirl pixel mark
  grid.setPixel(hx + 3, hy - 5, PALETTE.leafSymbol);
  grid.setPixel(hx + 4, hy - 5, PALETTE.leafSymbol);

  // Yellow hair side-fringe peeking below headband
  grid.setPixel(hx - 4, hy - 2, PALETTE.narutoHair);
  grid.setPixel(hx - 4, hy - 1, PALETTE.narutoHairShade);
  grid.setPixel(hx + 7, hy - 2, PALETTE.narutoHair);

  // 5. Three iconic whisker marks on cheek
  grid.drawLine(hx - 1, hy + 2, hx + 1, hy + 2, PALETTE.whisker);
  grid.drawLine(hx - 1, hy + 4, hx + 1, hy + 4, PALETTE.whisker);
  grid.setPixel(hx, hy + 5, PALETTE.whisker);

  // 6. Facial expression (eyes, blush, mouth)
  if (expression === 'blush_happy') {
    grid.fillRect(hx - 1, hy + 2, 3, 2, PALETTE.blushSoft);
    grid.fillRect(hx + 5, hy + 2, 2, 2, PALETTE.blushSoft);
    // Happy curved closed eyes (^ ^)
    grid.drawLine(hx, hy - 1, hx + 2, hy - 1, PALETTE.outline);
    grid.setPixel(hx - 1, hy, PALETTE.outline);
    grid.drawLine(hx + 5, hy - 1, hx + 6, hy - 1, PALETTE.outline);
    // Wide beaming white grin
    grid.fillRect(hx + 1, hy + 3, 5, 2, PALETTE.white);
    grid.drawLine(hx + 1, hy + 5, hx + 5, hy + 5, '#be123c');
  } else if (expression === 'shock') {
    // Wide O_O shocked eyes catching root
    grid.fillRect(hx, hy - 2, 3, 3, PALETTE.white);
    grid.fillRect(hx + 5, hy - 2, 2, 3, PALETTE.white);
    grid.setPixel(hx + 1, hy - 1, PALETTE.narutoEyeDark);
    grid.setPixel(hx + 6, hy - 1, PALETTE.narutoEyeDark);
    // Open shouting mouth
    grid.fillRect(hx + 2, hy + 3, 4, 3, '#9f1239');
    grid.fillRect(hx + 2, hy + 3, 4, 1, PALETTE.white);
  } else if (expression === 'dizzy' || expression === 'wince') {
    // Squeezed >_< eyes
    grid.setPixel(hx, hy - 1, PALETTE.outline);
    grid.setPixel(hx + 1, hy, PALETTE.outline);
    grid.setPixel(hx, hy + 1, PALETTE.outline);
    grid.setPixel(hx + 6, hy - 1, PALETTE.outline);
    grid.setPixel(hx + 5, hy, PALETTE.outline);
    grid.setPixel(hx + 6, hy + 1, PALETTE.outline);
    if (expression === 'wince') {
      // >o< stubbed toe shout
      grid.fillRect(hx + 2, hy + 3, 3, 3, '#be123c');
      grid.setPixel(hx + 3, hy + 3, PALETTE.white);
    } else {
      // Gritted teeth wavy mouth
      grid.fillRect(hx + 1, hy + 4, 5, 2, PALETTE.white);
    }
  } else if (expression === 'sheepish') {
    // Crooked brow + bright blue eyes + guilty wide grin
    grid.fillRect(hx, hy - 1, 2, 2, PALETTE.white);
    grid.setPixel(hx + 1, hy - 1, PALETTE.narutoEye);
    grid.setPixel(hx + 1, hy, PALETTE.narutoEyeDark);
    grid.fillRect(hx + 5, hy - 1, 2, 2, PALETTE.white);
    grid.setPixel(hx + 6, hy - 1, PALETTE.narutoEye);
    grid.fillRect(hx + 1, hy + 4, 5, 2, PALETTE.white);
    grid.setPixel(hx, hy + 3, PALETTE.outline);
  } else {
    // 'grin' / 'determined': crisp anime blue eyes + bright confident grin
    grid.fillRect(hx, hy - 1, 3, 2, PALETTE.white);
    grid.setPixel(hx + 1, hy - 1, PALETTE.narutoEyeLight);
    grid.setPixel(hx + 2, hy - 1, PALETTE.narutoEye);
    grid.setPixel(hx + 2, hy, PALETTE.narutoEyeDark);

    grid.fillRect(hx + 5, hy - 1, 2, 2, PALETTE.white);
    grid.setPixel(hx + 6, hy - 1, PALETTE.narutoEye);
    grid.setPixel(hx + 6, hy, PALETTE.narutoEyeDark);

    // Confident brow
    grid.drawLine(hx, hy - 2, hx + 2, hy - 2, PALETTE.narutoHairDark);

    if (expression === 'determined') {
      grid.fillRect(hx + 2, hy + 4, 4, 1, PALETTE.white);
      grid.drawLine(hx + 2, hy + 5, hx + 5, hy + 5, PALETTE.narutoSkinShade);
    } else {
      grid.fillRect(hx + 1, hy + 4, 5, 2, PALETTE.white);
    }
  }

  if (sweatDrop) {
    grid.fillRect(hx - 5, hy - 5, 2, 3, '#bae6fd');
    grid.setPixel(hx - 5, hy - 6, '#ffffff');
  }

  return {
    hx,
    hy,
    horizontal: false,
    expression,
    plateX: hx,
    plateY: hy - 5,
    eye1: [hx + 1, hy - 1],
    eye2: [hx + 6, hy - 1],
    mouthRect: [hx + 1, hy + 4, 5, 2],
    cheekCenter: [hx + 1, hy + 2],
  };
}

/**
 * Draw a shinobi sandal on Naruto's foot at ankle (ax, ay).
 */
function drawNarutoSandal(grid, ax, ay, angle = 'flat', darker = false) {
  const blue = darker ? PALETTE.konohaBlueDark : PALETTE.sandalBlue;
  const hi = darker ? PALETTE.sandalBlue : PALETTE.sandalBlueLight;
  if (angle === 'flat') {
    grid.fillRect(ax - 2, ay - 2, 4, 2, PALETTE.white); // ankle wrap
    grid.fillRect(ax - 2, ay, 7, 3, blue);
    grid.fillRect(ax - 1, ay, 4, 1, hi);
    grid.fillRect(ax + 4, ay + 1, 2, 2, PALETTE.narutoSkin); // toes
    grid.drawLine(ax - 2, ay + 3, ax + 5, ay + 3, PALETTE.sandalSole);
  } else if (angle === 'back') {
    grid.fillRect(ax - 1, ay - 1, 3, 3, PALETTE.white);
    grid.fillPoly([[ax - 3, ay], [ax + 2, ay + 1], [ax - 1, ay + 6], [ax - 4, ay + 4]], blue);
    grid.setPixel(ax - 2, ay + 5, PALETTE.narutoSkin);
  } else {
    // angled down-forward
    grid.fillRect(ax - 1, ay - 2, 3, 2, PALETTE.white);
    grid.fillPoly([[ax - 2, ay], [ax + 5, ay + 1], [ax + 4, ay + 4], [ax - 2, ay + 3]], blue);
    grid.setPixel(ax + 5, ay + 2, PALETTE.narutoSkin);
  }
}

/**
 * Draw Naruto's Part 1 Classic torso (orange jumpsuit, blue shoulders & waist, white zipper, fluffy white collar).
 */
function drawNarutoTorso(grid, tx, ty, leanX = 0) {
  // Orange torso polygon (supports upright leanX=0 or running forward leanX=4..6)
  grid.fillPoly([
    [tx - 5 + leanX, ty],
    [tx + 6 + leanX, ty],
    [tx + 5, ty + 14],
    [tx - 6, ty + 14],
  ], PALETTE.orangeMid);

  // Left side shading & right highlight
  grid.fillPoly([
    [tx - 5 + leanX, ty],
    [tx - 1 + leanX, ty],
    [tx - 2, ty + 14],
    [tx - 6, ty + 14],
  ], PALETTE.orangeShade);
  grid.drawLine(tx + 4 + leanX, ty + 3, tx + 3, ty + 12, PALETTE.orangeLight, 2);

  // Deep Konoha blue shoulder yoke
  grid.fillPoly([
    [tx - 6 + leanX, ty],
    [tx + 7 + leanX, ty],
    [tx + 6 + Math.round(leanX * 0.7), ty + 4],
    [tx - 6 + Math.round(leanX * 0.7), ty + 4],
  ], PALETTE.konohaBlue);
  grid.drawLine(tx - 4 + leanX, ty + 1, tx + 5 + leanX, ty + 1, PALETTE.konohaBlueLight);

  // White center zipper line
  grid.drawLine(tx + 2 + leanX, ty + 2, tx + 1, ty + 13, PALETTE.collarMid);

  // Blue waist trim
  grid.fillRect(tx - 6, ty + 13, 12, 2, PALETTE.konohaBlue);

  // Iconic fluffy white Part 1 high collar right at neck!
  grid.fillRect(tx - 4 + leanX, ty - 3, 11, 4, PALETTE.collarLight);
  grid.drawLine(tx - 4 + leanX, ty, tx + 6 + leanX, ty, PALETTE.collarMid);
  // Vertical ribbed collar stitches
  grid.setPixel(tx - 2 + leanX, ty - 2, PALETTE.collarShade);
  grid.setPixel(tx + 1 + leanX, ty - 2, PALETTE.collarShade);
  grid.setPixel(tx + 4 + leanX, ty - 2, PALETTE.collarShade);
}

/**
 * Draw an orange jumpsuit leg with optional Part 1 white thigh bandage + kunai pouch.
 */
function drawNarutoLeg(grid, hipX, hipY, kneeX, kneeY, footX, footY, {
  isFrontRight = false,
  sandalAngle = 'flat',
} = {}) {
  const mainOrange = isFrontRight ? PALETTE.orangeMid : PALETTE.orangeShade;
  const hiOrange = isFrontRight ? PALETTE.orangeLight : PALETTE.orangeMid;

  grid.drawLine(hipX, hipY, kneeX, kneeY, mainOrange, 5);
  grid.drawLine(kneeX, kneeY, footX, footY - 2, mainOrange, 4);
  grid.drawLine(hipX + 1, hipY, kneeX + 1, kneeY, hiOrange, 2);

  // Rolled orange cuff above ankle
  grid.fillCircle(footX, footY - 3, 2.2, hiOrange);

  // Right-thigh white bandage wrap + dark kunai holster pouch
  if (isFrontRight) {
    const bx = Math.round((hipX + kneeX) * 0.5);
    const by = Math.round((hipY + kneeY) * 0.5);
    grid.drawLine(bx - 2, by - 1, bx + 2, by, PALETTE.white, 2);
    grid.fillRect(bx - 3, by - 2, 2, 4, PALETTE.pouchDark);
  }

  drawNarutoSandal(grid, footX, footY, sandalAngle, !isFrontRight);
}

/**
 * Draw an orange jumpsuit arm from shoulder to hand.
 */
function drawNarutoArm(grid, sx, sy, ex, ey, hx, hy, darker = false) {
  const sleeve = darker ? PALETTE.orangeShade : PALETTE.orangeMid;
  const cuff = darker ? PALETTE.orangeMid : PALETTE.orangeLight;
  grid.drawLine(sx, sy, ex, ey, sleeve, 4);
  grid.drawLine(ex, ey, hx, hy, sleeve, 3);
  grid.fillCircle(hx, hy, 1.8, PALETTE.narutoSkin);
  grid.drawLine(
    Math.round(ex * 0.35 + hx * 0.65),
    Math.round(ey * 0.35 + hy * 0.65),
    hx - Math.sign(hx - ex),
    hy - Math.sign(hy - ey),
    cuff,
    2
  );
}

/**
 * Apply the 4 persistent dirtiness overlays (0..3) + optional cheekWiped patch
 * onto Naruto's pixels BEFORE drawing his spotless bouquet!
 */
function applyDirtinessOverlay(grid, dirtLevel, landmarks, frameIndex = 0, cheekWiped = false) {
  const level = Math.max(0, Math.min(3, Math.floor(dirtLevel || 0)));
  if (level === 0) return;

  const w = grid.width;
  const h = grid.height;

  // Pseudo-random deterministic noise per pixel for organic mud splatters
  const hash = (x, y) => ((x * 73856093) ^ (y * 19349663)) >>> 0;

  if (level === 1) {
    // Stage 1: Cute mud smudge on cheek/nose + muddy knees & pant hems
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        if (!grid.isOpaque(x, y)) continue;
        const [r, g, b] = grid.getRGBA(x, y);
        const isOutline = r < 35 && g < 35 && b < 45;
        if (isOutline) continue;

        if (y >= 51 && (hash(x, y) % 5 < 3)) {
          grid.setPixel(x, y, y >= 56 ? PALETTE.mudDark : PALETTE.mudMid);
        }
      }
    }
    if (landmarks && !landmarks.horizontal) {
      const [cx, cy] = landmarks.cheekCenter;
      grid.fillEllipse(cx + 1, cy + 1, 2.1, 1.4, PALETTE.mudMid);
      grid.setPixel(cx + 2, cy, PALETTE.mudLight);
    }
    return;
  }

  if (level === 2) {
    // Stage 2: Heavy mud splatters across cheeks, white collar, orange jacket & legs
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        if (!grid.isOpaque(x, y)) continue;
        const [r, g, b] = grid.getRGBA(x, y);
        const isOutline = r < 35 && g < 35 && b < 45;
        if (isOutline) continue;

        const n = hash(x >> 1, y >> 1) % 11;
        if (y >= 47 && n < 7) {
          grid.setPixel(x, y, n < 3 ? PALETTE.mudDark : PALETTE.mudMid);
        } else if (y >= 24 && n < 5) {
          grid.setPixel(x, y, n === 0 ? PALETTE.mudLight : PALETTE.mudMid);
        } else if (y < 24 && n < 3) {
          grid.setPixel(x, y, PALETTE.mudMid);
        }
      }
    }
    if (landmarks && !landmarks.horizontal) {
      const [cx, cy] = landmarks.cheekCenter;
      grid.fillEllipse(cx, cy + 1, 2.5, 1.8, PALETTE.mudDark);
      grid.setPixel(cx - 3, cy - 5, PALETTE.mudMid);
    }
    return;
  }

  // Stage 3: FULL "MUD GOLEM" CRUST — head-to-toe rich mud with dripping pixels,
  // leaving ONLY his bright blue eyes, silver headband glint, and wide white grin shining through!
  const snap = grid.clone();
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (!snap.isOpaque(x, y)) continue;
      const [r, g, b] = snap.getRGBA(x, y);
      const isOutline = r < 35 && g < 35 && b < 45;
      if (isOutline) {
        grid.setPixel(x, y, PALETTE.mudDeep);
        continue;
      }

      // Compute organic 3-tone mud shading based on pixel height + cluster noise
      const cluster = hash(Math.floor(x / 2), Math.floor(y / 2)) % 10;
      const lum = r * 0.3 + g * 0.59 + b * 0.11;
      if (lum > 205 && cluster < 4) {
        grid.setPixel(x, y, PALETTE.mudWetGlint);
      } else if (lum > 150 || cluster < 3) {
        grid.setPixel(x, y, PALETTE.mudLight);
      } else if (lum > 90 && cluster < 7) {
        grid.setPixel(x, y, PALETTE.mudMid);
      } else {
        grid.setPixel(x, y, PALETTE.mudDark);
      }
    }
  }

  // Add dripping mud stalactites/droplets along lower edges of arms/jacket/chin
  const dripAnim = frameIndex % 2;
  for (let x = 10; x < w - 10; x += 5) {
    for (let y = h - 6; y >= 18; y--) {
      if (snap.isOpaque(x, y) && !snap.isOpaque(x, y + 1)) {
        grid.setPixel(x, y + 1, PALETTE.mudDark);
        if ((x + dripAnim) % 2 === 0 && y + 3 < h) {
          grid.setPixel(x, y + 2, PALETTE.mudMid);
          grid.setPixel(x, y + 3 + dripAnim, PALETTE.mudDark);
        }
        break;
      }
    }
  }

  // Re-expose ONLY: (1) metal headband glint, (2) bright blue eyes, (3) gleaming white grin,
  // and (4) clean wiped cheek + rosy blush when `cheekWiped === true`!
  if (landmarks && !landmarks.horizontal) {
    const { hx, hy, expression } = landmarks;

    // 1. Metallic Konoha headband glint shining through the mud
    grid.fillRect(hx + 1, hy - 6, 4, 2, PALETTE.metalMid);
    grid.setPixel(hx + 1, hy - 6, PALETTE.white);
    grid.setPixel(hx + 2, hy - 5, PALETTE.metalLight);

    // 2. Bright vivid blue anime eyes shining out of the mud crust!
    if (expression === 'blush_happy') {
      // Joyful gleaming eye arcs + white sparkle
      grid.drawLine(hx, hy - 1, hx + 2, hy - 1, PALETTE.narutoEyeLight);
      grid.drawLine(hx + 5, hy - 1, hx + 6, hy - 1, PALETTE.narutoEyeLight);
      grid.setPixel(hx + 1, hy - 2, PALETTE.white);
    } else {
      grid.fillRect(hx, hy - 1, 3, 2, PALETTE.white);
      grid.setPixel(hx + 1, hy - 1, PALETTE.narutoEyeLight);
      grid.setPixel(hx + 2, hy - 1, PALETTE.narutoEye);
      grid.fillRect(hx + 5, hy - 1, 2, 2, PALETTE.white);
      grid.setPixel(hx + 6, hy - 1, PALETTE.narutoEye);
    }

    // 3. Gleaming bright white Naruto grin!
    grid.fillRect(hx + 1, hy + 4, 5, 2, PALETTE.white);

    // 4. Secret Mud Knight Ending: Sasuke wiped a clean patch on Naruto's cheek + blush!
    if (cheekWiped) {
      grid.fillEllipse(hx + 1, hy + 2, 3.4, 2.5, PALETTE.narutoSkinLight);
      grid.fillRect(hx - 1, hy + 1, 5, 3, PALETTE.narutoSkin);
      grid.fillRect(hx, hy + 2, 4, 2, PALETTE.blushSoft);
      grid.setPixel(hx + 1, hy + 2, PALETTE.blushDeep);
      grid.setPixel(hx + 2, hy + 2, PALETTE.blushDeep);
      // Whisker peeking cleanly on wiped cheek!
      grid.drawLine(hx - 1, hy + 3, hx + 1, hy + 3, PALETTE.whisker);
    }
  } else if (landmarks && landmarks.horizontal) {
    // Faceplant horizontal mud glint on headband back/side
    grid.fillRect(landmarks.hx + 3, landmarks.hy - 3, 3, 2, PALETTE.metalLight);
  }
}

/**
 * Build a 64x64 logical pixel Naruto frame for any animation, dirtLevel (0..3), and bouquetStage (0..5).
 */
export function buildNarutoGrid(animName, frameIndex = 0, dirtLevel = 0, bouquetStage = 0, opts = {}) {
  const anim = normalizeNarutoAnim(animName);
  const f = Math.abs(Math.floor(frameIndex || 0));
  const bStage = Math.max(0, Math.min(5, Math.floor(bouquetStage || 0)));
  const grid = new PixelGrid(64, 64);

  let landmarks = null;
  let bouquetAnchor = null; // { x, y, upright }

  if (anim === 'run') {
    const phase = f % 6;
    const bobY = [0, 1, 0, -2, -1, 0][phase];
    // 6-frame expressive shinobi run cycle
    const strides = [
      // [backKnee, backFoot, frontKnee, frontFoot, backSand, frontSand]
      [[24, 48], [14, 56], [38, 47], [45, 57], 'back', 'down'],
      [[26, 49], [19, 58], [36, 49], [39, 58], 'flat', 'flat'],
      [[32, 48], [29, 58], [33, 47], [26, 54], 'flat', 'back'],
      [[39, 46], [46, 55], [25, 48], [15, 54], 'down', 'back'],
      [[36, 48], [41, 58], [28, 48], [21, 57], 'flat', 'flat'],
      [[31, 48], [26, 56], [35, 46], [38, 53], 'back', 'down'],
    ][phase];

    // Back arm swept behind in ninja run
    drawNarutoArm(grid, 28, 30 + bobY, 20, 29 + bobY, 13, 28 + (phase % 2), true);

    // Back leg
    drawNarutoLeg(
      grid,
      28, 41 + bobY,
      strides[0][0], strides[0][1] + bobY,
      strides[1][0], strides[1][1],
      { isFrontRight: false, sandalAngle: strides[4] }
    );

    // Forward-leaning Part 1 torso
    drawNarutoTorso(grid, 30, 28 + bobY, 5);

    // Front right leg (with thigh bandage + kunai pouch)
    drawNarutoLeg(
      grid,
      31, 41 + bobY,
      strides[2][0], strides[2][1] + bobY,
      strides[3][0], strides[3][1],
      { isFrontRight: true, sandalAngle: strides[5] }
    );

    // Head leaning forward with streaming headband tails
    landmarks = drawNarutoHeadUpright(grid, 38, 20 + bobY, {
      expression: bStage >= 4 ? 'grin' : 'determined',
      tailPhase: phase,
      streamTails: true,
    });

    // Front arm: holds current bouquetStage forward when bouquetStage > 0, else swept back ninja-style!
    if (bStage > 0) {
      drawNarutoArm(grid, 35, 31 + bobY, 42, 33 + bobY, 48, 31 + bobY, false);
      bouquetAnchor = { x: 50, y: 30 + bobY, upright: false };
    } else {
      drawNarutoArm(grid, 33, 31 + bobY, 23, 32 + bobY, 15, 32 - (phase % 2), false);
    }
  } else if (anim === 'jump' || anim === 'double_jump') {
    const isDouble = anim === 'double_jump';
    const bobY = isDouble ? -5 : -3;

    // Back arm (chakra hand seal at chest on double_jump, swept back on single jump)
    if (isDouble) {
      drawNarutoArm(grid, 29, 30 + bobY, 34, 33 + bobY, 37, 28 + bobY, true);
    } else {
      drawNarutoArm(grid, 28, 30 + bobY, 19, 27 + bobY, 13, 24 + bobY, true);
    }

    // Airborne tucked ninja legs
    drawNarutoLeg(grid, 28, 41 + bobY, 22, 48 + bobY, 17, 54 + bobY, {
      isFrontRight: false,
      sandalAngle: 'back',
    });
    drawNarutoTorso(grid, 30, 28 + bobY, 4);
    drawNarutoLeg(grid, 32, 41 + bobY, 40, 44 + bobY, 37, 52 + bobY, {
      isFrontRight: true,
      sandalAngle: 'down',
    });

    landmarks = drawNarutoHeadUpright(grid, 37, 20 + bobY, {
      expression: 'grin',
      tailPhase: f + 1,
      streamTails: true,
    });

    if (bStage > 0) {
      drawNarutoArm(grid, 35, 31 + bobY, 42, 31 + bobY, 48, 28 + bobY, false);
      bouquetAnchor = { x: 50, y: 27 + bobY, upright: false };
    } else if (!isDouble) {
      drawNarutoArm(grid, 34, 31 + bobY, 41, 34 + bobY, 45, 31 + bobY, false);
    } else {
      // Two-finger chakra seal glow at chest!
      grid.fillRect(37, 25 + bobY, 2, 4, PALETTE.narutoSkinLight);
    }

    grid.applyOutline();
    applyDirtinessOverlay(grid, dirtLevel, landmarks, f, Boolean(opts.cheekWiped));

    // Glowing blue Chakra Double Jump aura under sandals!
    if (isDouble) {
      const pulse = f % 2;
      grid.fillEllipse(18, 56 + bobY, 5 + pulse, 2, PALETTE.chakraMid);
      grid.fillEllipse(18, 56 + bobY, 3, 1, PALETTE.chakraLight);
      grid.fillEllipse(38, 54 + bobY, 5 + (1 - pulse), 2, PALETTE.chakraMid);
      grid.fillEllipse(38, 54 + bobY, 3, 1, PALETTE.chakraLight);
    }

    if (bouquetAnchor && bStage > 0) {
      drawHeldBouquetOnCharacter(grid, bouquetAnchor.x, bouquetAnchor.y, bStage, f, bouquetAnchor);
    }
    return grid;
  } else if (anim === 'trip_start') {
    // Clumsy wide-eyed off-balance flail catching foot on gnarled root!
    drawNarutoArm(grid, 29, 32, 20, 23, 14, 17, true); // flailing back arm
    drawNarutoLeg(grid, 27, 43, 19, 50, 12, 56, { isFrontRight: false, sandalAngle: 'back' });
    drawNarutoTorso(grid, 29, 30, 7);
    drawNarutoLeg(grid, 32, 43, 41, 49, 45, 56, { isFrontRight: true, sandalAngle: 'down' });

    landmarks = drawNarutoHeadUpright(grid, 41, 23, {
      expression: 'shock',
      tailPhase: 2,
      streamTails: true,
      sweatDrop: true,
    });

    // Already thrusting bouquet arm UP to keep flowers safe from incoming mud!
    drawNarutoArm(grid, 36, 32, 43, 27, 47, 22, false);
    if (bStage > 0) {
      bouquetAnchor = { x: 48, y: 22, upright: true };
    }
  } else if (anim === 'faceplant') {
    // Comedic flat belly/face-first splat in the mud while HEROICALLY stretching
    // one arm straight UP in the air holding the bouquet spotless above the mud!
    // Mud puddle rim splash around belly
    grid.fillEllipse(33, 59, 22, 3.2, PALETTE.mudDark);
    grid.fillEllipse(33, 58, 18, 2.2, PALETTE.mudMid);

    // Legs flat/kicked slightly up on left
    grid.drawLine(23, 54, 14, 52, PALETTE.orangeShade, 4);
    drawNarutoSandal(grid, 10, 50, 'back', true);
    grid.drawLine(24, 56, 13, 57, PALETTE.orangeMid, 5);
    grid.fillRect(17, 55, 3, 3, PALETTE.white); // thigh wrap
    drawNarutoSandal(grid, 9, 56, 'back', false);

    // Horizontal belly-down orange & blue jumpsuit torso
    grid.fillRect(22, 51, 18, 8, PALETTE.orangeMid);
    grid.fillRect(22, 56, 18, 3, PALETTE.orangeShade);
    grid.fillRect(22, 51, 3, 8, PALETTE.konohaBlue); // waist band
    grid.fillRect(36, 51, 5, 8, PALETTE.konohaBlue); // shoulder yoke
    grid.fillRect(40, 50, 4, 9, PALETTE.collarLight); // fluffy white collar

    // Splatted head face-down on right (x = 44..55, y = 49..58)
    grid.fillEllipse(49, 54, 5.5, 4.5, PALETTE.narutoSkin);
    grid.fillRect(45, 50, 4, 8, PALETTE.headbandBlue);
    grid.fillRect(47, 51, 3, 3, PALETTE.metalMid);
    // Spiky yellow hair splayed out!
    grid.fillPoly([[45, 49], [48, 43], [51, 49]], PALETTE.narutoHair);
    grid.fillPoly([[49, 49], [54, 44], [54, 51]], PALETTE.narutoHairLight);
    grid.fillPoly([[52, 51], [59, 49], [55, 55]], PALETTE.narutoHair);
    // Headband tails flopped left
    grid.drawLine(45, 50, 38, 47, PALETTE.headbandBlue, 2);

    // HEROIC VERTICAL RIGHT ARM STRETCHED STRAIGHT UP HOLDING SPOTLESS BOUQUET!
    grid.fillRect(37, 29, 5, 23, PALETTE.orangeMid);
    grid.fillRect(37, 29, 2, 23, PALETTE.orangeLight);
    grid.fillRect(36, 29, 7, 3, PALETTE.orangeLight); // rolled sleeve cuff
    grid.fillCircle(39, 26, 2.4, PALETTE.narutoSkin); // heroic clenched fist!

    landmarks = { hx: 45, hy: 53, horizontal: true, expression: 'dizzy' };
    if (bStage > 0) {
      bouquetAnchor = { x: 39, y: 24, upright: true };
    }
  } else if (anim === 'mud_recover') {
    // Pushing up from mud on one knee shaking head dizzily (>_<) with mud dripping!
    const shakeX = f % 2 === 0 ? -1 : 1;
    drawNarutoArm(grid, 28, 37, 24, 47, 23, 56, true); // hand pushing off ground
    drawNarutoLeg(grid, 26, 46, 18, 54, 13, 58, { isFrontRight: false, sandalAngle: 'back' });
    drawNarutoTorso(grid, 29, 34, 4);
    drawNarutoLeg(grid, 32, 46, 39, 50, 38, 58, { isFrontRight: true, sandalAngle: 'flat' });

    landmarks = drawNarutoHeadUpright(grid, 36 + shakeX, 26, {
      expression: 'dizzy',
      tailPhase: f,
      streamTails: false,
    });

    // Right arm keeping bouquet safely elevated while getting up!
    drawNarutoArm(grid, 35, 36, 43, 33, 48, 28, false);
    if (bStage > 0) {
      bouquetAnchor = { x: 49, y: 27, upright: true };
    }

    // Flying mud droplets from head-shake
    grid.setPixel(24 + shakeX, 21, PALETTE.mudMid);
    grid.setPixel(47 + shakeX, 20, PALETTE.mudDark);
  } else if (anim === 'rock_stumble') {
    // Hopping on left foot clutching stubbed right toe (>o<)
    const hopY = f % 2 === 0 ? -2 : 0;
    drawNarutoArm(grid, 28, 31 + hopY, 34, 39 + hopY, 38, 45 + hopY, true);
    drawNarutoLeg(grid, 29, 43 + hopY, 27, 51 + hopY, 26, 58, { isFrontRight: false, sandalAngle: 'flat' });
    drawNarutoTorso(grid, 30, 29 + hopY, 2);
    // Stubbed right foot lifted high!
    drawNarutoLeg(grid, 33, 43 + hopY, 41, 44 + hopY, 40, 50 + hopY, { isFrontRight: true, sandalAngle: 'down' });

    landmarks = drawNarutoHeadUpright(grid, 33, 20 + hopY, {
      expression: 'wince',
      tailPhase: f,
      streamTails: true,
    });

    // Comic yellow/red stubbed-toe pain spark
    grid.setPixel(45, 50 + hopY, '#fde047');
    grid.setPixel(46, 49 + hopY, '#ef4444');
    grid.setPixel(46, 51 + hopY, '#ef4444');

    if (bStage > 0) {
      drawNarutoArm(grid, 35, 32 + hopY, 43, 31 + hopY, 48, 29 + hopY, false);
      bouquetAnchor = { x: 50, y: 28 + hopY, upright: false };
    }
  } else if (anim === 'banana_slide') {
    // Sliding wildly forward on one sandal, leaning BACK off-balance with back arm windmilling
    // in panic (shock O_O + sweatDrop) while HEROICALLY stretching bouquet arm straight UP!
    const phase = f % 4;
    const windmillY = [17, 23, 29, 22][phase];
    const windmillX = [11, 9, 12, 14][phase];

    // Windmilling panic back arm
    drawNarutoArm(grid, 25, 31, 17, 26, windmillX, windmillY, true);

    // Back leg kicked up in air for comic counter-balance + front right sandal skidding forward!
    drawNarutoLeg(grid, 27, 43, 21, 47, 15, 49 + (phase % 2), {
      isFrontRight: false,
      sandalAngle: 'back',
    });
    // Backward-tilting torso (leanX = -4)
    drawNarutoTorso(grid, 29, 30, -4);
    drawNarutoLeg(grid, 33, 43, 39, 51, 45, 58, {
      isFrontRight: true,
      sandalAngle: 'flat',
    });

    landmarks = drawNarutoHeadUpright(grid, 26, 20, {
      expression: 'shock',
      tailPhase: phase,
      streamTails: true,
      sweatDrop: true,
    });

    // Heroic right arm stretched straight UP protecting the spotless bouquet!
    drawNarutoArm(grid, 32, 30, 36, 25, 38, 21, false);
    if (bStage > 0) {
      bouquetAnchor = { x: 39, y: 21, upright: true };
    }
  } else if (anim === 'bee_panic') {
    // Frantic high-speed sprint (4 fast frames) with squeezed wince >o< expression,
    // free arm flailing wildly & red/yellow sting zaps while clutching bouquet tight forward!
    const phase = f % 4;
    const bobY = [0, -2, 0, -1][phase];
    const strides = [
      [[22, 47], [12, 55], [40, 46], [47, 56], 'back', 'down'],
      [[30, 48], [26, 58], [34, 48], [33, 56], 'flat', 'back'],
      [[40, 46], [47, 55], [22, 47], [13, 55], 'down', 'back'],
      [[33, 48], [35, 58], [29, 48], [24, 57], 'flat', 'flat'],
    ][phase];

    // Wildly flailing left arm
    const flailHand = [[14, 16], [11, 25], [15, 34], [12, 21]][phase];
    drawNarutoArm(grid, 28, 30 + bobY, 19, 25 + bobY, flailHand[0], flailHand[1], true);

    drawNarutoLeg(
      grid,
      28, 41 + bobY,
      strides[0][0], strides[0][1] + bobY,
      strides[1][0], strides[1][1],
      { isFrontRight: false, sandalAngle: strides[4] }
    );
    drawNarutoTorso(grid, 30, 28 + bobY, 6);
    drawNarutoLeg(
      grid,
      32, 41 + bobY,
      strides[2][0], strides[2][1] + bobY,
      strides[3][0], strides[3][1],
      { isFrontRight: true, sandalAngle: strides[5] }
    );

    landmarks = drawNarutoHeadUpright(grid, 39, 20 + bobY, {
      expression: 'wince',
      tailPhase: phase * 2,
      streamTails: true,
      sweatDrop: true,
    });

    // Front arm clutching the bouquet tight & safe!
    if (bStage > 0) {
      drawNarutoArm(grid, 35, 31 + bobY, 42, 33 + bobY, 47, 30 + bobY, false);
      bouquetAnchor = { x: 49, y: 29 + bobY, upright: false };
    } else {
      const frontFlailY = phase % 2 === 0 ? 20 : 33;
      drawNarutoArm(grid, 35, 31 + bobY, 43, 27 + bobY, 48, frontFlailY + bobY, false);
    }
  } else {
    // Upright standing poses: 'idle', 'give_bouquet', 'sheepish', 'blush_happy'
    const breatheY = f % 4 >= 2 ? 1 : 0;

    // Back left arm
    if (anim === 'sheepish') {
      // Raised behind spiky yellow hair scratching back of head!
      drawNarutoArm(grid, 27, 31 + breatheY, 20, 24 + breatheY, 25, 17 + breatheY, true);
    } else if (anim === 'give_bouquet') {
      drawNarutoArm(grid, 33, 32 + breatheY, 41, 34 + breatheY, 46, 34 + breatheY, true);
    } else {
      drawNarutoArm(grid, 27, 31 + breatheY, 23, 37 + breatheY, 25, 42 + breatheY, true);
    }

    // Standing legs (classic confident Naruto stance)
    drawNarutoLeg(grid, 28, 43 + breatheY, 26, 51, 25, 58, { isFrontRight: false, sandalAngle: 'flat' });
    drawNarutoTorso(grid, 30, 29 + breatheY, 1);
    drawNarutoLeg(grid, 33, 43 + breatheY, 35, 51, 36, 58, { isFrontRight: true, sandalAngle: 'flat' });

    const expr = anim === 'sheepish'
      ? 'sheepish'
      : anim === 'blush_happy'
        ? 'blush_happy'
        : 'grin';

    landmarks = drawNarutoHeadUpright(grid, 32, 19 + breatheY, {
      expression: expr,
      tailPhase: f,
      streamTails: false,
      sweatDrop: anim === 'sheepish',
    });

    // Front right arm
    if (anim === 'give_bouquet' && bStage > 0) {
      drawNarutoArm(grid, 35, 32 + breatheY, 43, 34 + breatheY, 48, 33 + breatheY, false);
      bouquetAnchor = { x: 50, y: 32 + breatheY, upright: true };
    } else if (bStage > 0) {
      drawNarutoArm(grid, 35, 32 + breatheY, 41, 35 + breatheY, 45, 34 + breatheY, false);
      bouquetAnchor = { x: 47, y: 33 + breatheY, upright: false };
    } else if (anim === 'blush_happy') {
      // Reaching right hand slightly forward to clasp Sasuke's hand!
      drawNarutoArm(grid, 35, 32 + breatheY, 39, 37 + breatheY, 43, 39 + breatheY, false);
    } else {
      // Classic hand resting on hip
      drawNarutoArm(grid, 35, 32 + breatheY, 39, 37 + breatheY, 35, 42 + breatheY, false);
    }
  }

  // Crisp 1px dark silhouette outline around Naruto
  grid.applyOutline();

  // Composite persistent mud dirtiness stage (0..3) + optional Sasuke cheekWiped patch
  applyDirtinessOverlay(grid, dirtLevel, landmarks, f, Boolean(opts.cheekWiped));

  // Pose-specific bright comic FX drawn after dirt overlay so they stay crisp & readable
  if (anim === 'banana_slide') {
    const shift = (f % 2) * 2;
    grid.drawLine(30 - shift, 61, 44 - shift, 61, '#fef08a');
    grid.drawLine(35 + shift, 62, 51, 62, '#e0f2fe');
    grid.setPixel(52, 59 - (f % 2), '#fde047');
    grid.setPixel(54, 57, '#ffffff');
  } else if (anim === 'bee_panic') {
    // Comic red/yellow bee-sting zaps near Naruto's cheek and hip!
    const zapShift = f % 2;
    grid.drawLine(45, 14 + zapShift, 48, 12 + zapShift, '#fde047');
    grid.setPixel(47, 14 + zapShift, '#ef4444');
    grid.drawLine(18, 38 - zapShift, 22, 36 - zapShift, '#fde047');
    grid.setPixel(19, 36 - zapShift, '#ef4444');
    grid.setPixel(20, 39 - zapShift, '#ef4444');
  }

  // Finally draw held bouquet AFTER mud overlay so Naruto's flowers remain 100% spotless!
  if (bouquetAnchor && bStage > 0) {
    drawHeldBouquetOnCharacter(grid, bouquetAnchor.x, bouquetAnchor.y, bStage, f, bouquetAnchor);
  }

  return grid;
}

export function createNarutoController() {
  const texCache = new Map();

  return {
    getTexture(animName, frameIndex = 0, dirtLevel = 0, bouquetStage = 0, opts = {}) {
      const anim = normalizeNarutoAnim(animName);
      const maxFrames = anim === 'run' ? 6 : 4;
      const f = Math.abs(Math.floor(frameIndex || 0)) % maxFrames;
      const d = Math.max(0, Math.min(3, Math.floor(dirtLevel || 0)));
      const b = Math.max(0, Math.min(5, Math.floor(bouquetStage || 0)));
      const wiped = opts && opts.cheekWiped ? 1 : 0;

      const key = `${anim}_${f}_${d}_${b}_${wiped}`;
      if (!texCache.has(key)) {
        const grid = buildNarutoGrid(anim, f, d, b, { cheekWiped: Boolean(wiped) });
        texCache.set(key, canvasToThreeTexture(grid.toCanvas(2))); // 128x128 crisp nearest-neighbor
      }
      return texCache.get(key);
    },
  };
}
