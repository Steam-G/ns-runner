import { PixelGrid, PALETTE } from './pixelCanvas.js';

function normalizePortraitExpression(expression) {
  switch (expression) {
    case 'happy':
    case 'jump':
    case 'double_jump':
      return 'happy';
    case 'tripping':
    case 'trip_start':
    case 'rock_stumble':
    case 'banana_slide':
    case 'sliding':
    case 'bee_panic':
    case 'panic':
      return 'tripping';
    case 'muddy_shock':
    case 'faceplant':
    case 'mud_recover':
      return 'muddy_shock';
    case 'blush':
    case 'blush_happy':
      return 'blush';
    case 'sheepish':
      return 'sheepish';
    case 'normal':
    default:
      return 'normal';
  }
}

/**
 * Build a crisp 48x48 logical pixel close-up Part 1 Naruto HUD portrait.
 */
export function buildPortraitGrid({
  dirtLevel = 0,
  expression = 'normal',
  cheekWiped = false,
} = {}) {
  const expr = normalizePortraitExpression(expression);
  const dLevel = Math.max(0, Math.min(3, Math.floor(dirtLevel || 0)));
  const grid = new PixelGrid(48, 48);

  // Subtle Konoha scroll medallion sky background so golden hair & white collar pop cleanly
  const bgOuter = expr === 'blush' ? '#4c1d3d' : '#172554';
  const bgInner = expr === 'blush' ? '#831843' : '#1e3a8a';
  grid.fillCircle(24, 25, 22, bgOuter);
  grid.fillCircle(24, 24, 19, bgInner);

  // 1. Part 1 Naruto shoulders (deep blue yoke + bright orange jacket) & fluffy white ribbed collar!
  grid.fillPoly([[7, 47], [12, 37], [36, 37], [41, 47]], PALETTE.orangeMid);
  grid.fillPoly([[10, 41], [13, 37], [35, 37], [38, 41]], PALETTE.konohaBlue);
  grid.drawLine(24, 39, 24, 47, PALETTE.collarMid, 2); // white zipper

  // Fluffy high white collar framing chin
  grid.fillRect(13, 33, 22, 6, PALETTE.collarLight);
  grid.drawLine(13, 38, 34, 38, PALETTE.collarMid);
  for (let sx = 16; sx <= 32; sx += 4) {
    grid.drawLine(sx, 34, sx, 38, PALETTE.collarShade);
  }

  // 2. Spiky golden-yellow Part 1 Naruto hair crown
  const spikes = [
    [[10, 17], [4, 11], [14, 12]],
    [[12, 13], [8, 4], [18, 9]],
    [[16, 11], [16, 2], [23, 9]],
    [[21, 10], [25, 1], [29, 10]],
    [[27, 10], [33, 3], [34, 12]],
    [[32, 12], [41, 6], [37, 15]],
    [[35, 15], [44, 12], [38, 19]],
  ];
  grid.fillEllipse(24, 14, 13, 7, PALETTE.narutoHair);
  spikes.forEach((tri, idx) => {
    grid.fillPoly(tri, idx % 2 === 0 ? PALETTE.narutoHair : PALETTE.narutoHairShade);
    grid.setPixel(tri[1][0], tri[1][1] + 1, PALETTE.narutoHairLight);
    grid.setPixel(tri[1][0], tri[1][1] + 2, PALETTE.narutoHairLight);
  });

  // Ears
  grid.fillRect(10, 22, 3, 6, PALETTE.narutoSkin);
  grid.fillRect(35, 22, 3, 6, PALETTE.narutoSkin);
  grid.setPixel(11, 24, PALETTE.narutoSkinShade);
  grid.setPixel(36, 24, PALETTE.narutoSkinShade);

  // 3. Face oval
  grid.fillEllipse(24, 24, 11.5, 11.5, PALETTE.narutoSkin);
  grid.fillEllipse(24, 22, 8, 6, PALETTE.narutoSkinLight);
  grid.drawLine(17, 33, 31, 33, PALETTE.narutoSkinShade);

  // 4. Blue Konoha Forehead Protector + Silver Metal Plate with Konoha Leaf Spiral
  grid.fillRect(12, 12, 24, 7, PALETTE.headbandBlue);
  grid.drawLine(12, 18, 35, 18, PALETTE.headbandBlueDark);
  grid.fillRect(16, 13, 16, 5, PALETTE.metalMid);
  grid.drawLine(17, 13, 21, 17, PALETTE.metalLight);
  grid.setPixel(17, 14, PALETTE.white);
  // Metal rivets + Konoha leaf symbol
  grid.setPixel(17, 15, PALETTE.metalDark);
  grid.setPixel(30, 15, PALETTE.metalDark);
  grid.fillRect(23, 14, 3, 3, PALETTE.leafSymbol);
  grid.setPixel(22, 16, PALETTE.leafSymbol);
  grid.setPixel(26, 14, PALETTE.leafSymbol);
  grid.setPixel(24, 15, PALETTE.metalMid);

  // Yellow bangs peeking over headband edges
  grid.fillPoly([[12, 18], [15, 18], [13, 22]], PALETTE.narutoHair);
  grid.fillPoly([[33, 18], [36, 18], [35, 22]], PALETTE.narutoHair);

  // 5. Three iconic whisker marks on EACH cheek!
  for (let wy = 0; wy < 3; wy++) {
    const y = 26 + wy * 2;
    grid.drawLine(14, y, 18, y + (wy === 2 ? 1 : 0), PALETTE.whisker);
    grid.drawLine(30, y + (wy === 2 ? 1 : 0), 34, y, PALETTE.whisker);
  }

  // Nose shadow
  grid.setPixel(24, 26, PALETTE.narutoSkinShade);
  grid.setPixel(23, 26, PALETTE.narutoSkinLight);

  // 6. Expressions (before dirt overlay, then key bright features preserved on mud crust!)
  const drawFaceExpression = (isMudGolem = false) => {
    if (expr === 'happy' || expr === 'blush') {
      if (expr === 'blush' && !isMudGolem) {
        grid.fillEllipse(17, 26, 3, 1.6, PALETTE.blushSoft);
        grid.fillEllipse(31, 26, 3, 1.6, PALETTE.blushSoft);
        grid.setPixel(16, 26, PALETTE.blushDeep);
        grid.setPixel(32, 26, PALETTE.blushDeep);
      }
      // Happy arched anime eyes (^ ^)
      const eyeArcCol = isMudGolem ? PALETTE.narutoEyeLight : PALETTE.outline;
      grid.drawLine(17, 22, 20, 21, eyeArcCol);
      grid.drawLine(20, 21, 21, 22, eyeArcCol);
      grid.drawLine(27, 22, 28, 21, eyeArcCol);
      grid.drawLine(28, 21, 31, 22, eyeArcCol);
      // Big beaming white smile
      grid.fillPoly([[19, 29], [29, 29], [27, 33], [21, 33]], PALETTE.white);
      if (!isMudGolem) {
        grid.drawLine(21, 32, 27, 32, '#fb7185');
      }
    } else if (expr === 'tripping') {
      // Huge shocked O_O eyes + open shouting mouth!
      grid.fillEllipse(19, 22, 3, 3, PALETTE.white);
      grid.fillEllipse(29, 22, 3, 3, PALETTE.white);
      grid.setPixel(19, 22, PALETTE.narutoEyeDark);
      grid.setPixel(29, 22, PALETTE.narutoEyeDark);
      grid.fillEllipse(24, 30, 3.5, 2.5, isMudGolem ? PALETTE.white : '#9f1239');
      grid.fillRect(22, 28, 5, 1, PALETTE.white);
    } else if (expr === 'muddy_shock') {
      // Dizzy squeezed >_< eyes + clenched wavy white teeth!
      const sqCol = isMudGolem ? PALETTE.white : PALETTE.outline;
      grid.drawLine(17, 20, 21, 22, sqCol);
      grid.drawLine(21, 22, 17, 24, sqCol);
      grid.drawLine(31, 20, 27, 22, sqCol);
      grid.drawLine(27, 22, 31, 24, sqCol);
      grid.fillRect(19, 29, 10, 3, PALETTE.white);
      grid.setPixel(21, 30, PALETTE.mudDark);
      grid.setPixel(25, 30, PALETTE.mudDark);
    } else if (expr === 'sheepish') {
      // Apologetic brows + bright blue eyes + crooked guilty grin + sweatdrop
      grid.fillRect(17, 21, 4, 3, PALETTE.white);
      grid.fillRect(19, 21, 2, 3, PALETTE.narutoEye);
      grid.setPixel(19, 21, PALETTE.narutoEyeLight);
      grid.fillRect(27, 21, 4, 3, PALETTE.white);
      grid.fillRect(28, 21, 2, 3, PALETTE.narutoEye);
      grid.setPixel(28, 21, PALETTE.narutoEyeLight);
      grid.fillPoly([[19, 30], [29, 29], [28, 32], [20, 32]], PALETTE.white);
    } else {
      // 'normal': Confident Part 1 Naruto bright sky-blue eyes & wide grin!
      grid.drawLine(17, 19, 21, 20, PALETTE.narutoHairDark);
      grid.drawLine(31, 19, 27, 20, PALETTE.narutoHairDark);
      // Left eye
      grid.fillRect(17, 21, 4, 3, PALETTE.white);
      grid.fillRect(18, 21, 2, 3, PALETTE.narutoEye);
      grid.setPixel(19, 22, PALETTE.narutoEyeDark);
      grid.setPixel(18, 21, PALETTE.white);
      // Right eye
      grid.fillRect(27, 21, 4, 3, PALETTE.white);
      grid.fillRect(28, 21, 2, 3, PALETTE.narutoEye);
      grid.setPixel(29, 22, PALETTE.narutoEyeDark);
      grid.setPixel(28, 21, PALETTE.white);
      // Trademark wide toothy grin
      grid.fillRect(19, 29, 10, 3, PALETTE.white);
      grid.drawLine(19, 30, 28, 30, '#e2e8f0');
    }
  };

  drawFaceExpression(false);

  // 7. Apply persistent Dirtiness Stages (0..3) + optional Sasuke cheekWiped patch!
  const hash = (x, y) => ((x * 73856093) ^ (y * 19349663)) >>> 0;

  if (dLevel === 1) {
    // Smudge on nose & right cheek + speck on white collar
    grid.fillEllipse(29, 26, 3, 2, PALETTE.mudMid);
    grid.setPixel(30, 25, PALETTE.mudLight);
    grid.fillEllipse(23, 25, 1.6, 1.1, PALETTE.mudMid);
    grid.fillEllipse(18, 36, 2.2, 1.4, PALETTE.mudDark);
  } else if (dLevel === 2) {
    // Heavy splatters across cheeks, headband, hair spikes & white collar
    grid.fillEllipse(16, 26, 3.2, 2.2, PALETTE.mudDark);
    grid.fillEllipse(31, 27, 3.5, 2.2, PALETTE.mudMid);
    grid.fillEllipse(28, 14, 3, 2, PALETTE.mudDark);
    grid.fillEllipse(16, 9, 3, 2, PALETTE.mudMid);
    grid.fillEllipse(29, 36, 4.5, 2.2, PALETTE.mudDark);
    grid.fillEllipse(15, 42, 4, 2.5, PALETTE.mudMid);
  } else if (dLevel === 3) {
    // Stage 3: Full "Mud Golem" crust over Naruto's bust (preserving circular background!)
    for (let y = 1; y < 47; y++) {
      for (let x = 3; x < 45; x++) {
        const [r, g, b, a] = grid.getRGBA(x, y);
        if (a === 0) continue;
        // Skip the dark blue/berry circular medallion background pixels
        const isMedallionBg =
          (r === 0x17 && g === 0x25 && b === 0x54) ||
          (r === 0x1e && g === 0x3a && b === 0x8a) ||
          (r === 0x4c && g === 0x1d && b === 0x3d) ||
          (r === 0x83 && g === 0x18 && b === 0x43);
        if (isMedallionBg) continue;

        const n = hash(x >> 1, y >> 1) % 9;
        const lum = r * 0.3 + g * 0.59 + b * 0.11;
        if (lum > 205 && n < 3) {
          grid.setPixel(x, y, PALETTE.mudWetGlint);
        } else if (lum > 145 || n < 3) {
          grid.setPixel(x, y, PALETTE.mudLight);
        } else if (n < 6) {
          grid.setPixel(x, y, PALETTE.mudMid);
        } else {
          grid.setPixel(x, y, PALETTE.mudDark);
        }
      }
    }
    // Dripping mud drops off chin & hair spikes
    grid.drawLine(15, 34, 15, 39, PALETTE.mudDark);
    grid.drawLine(32, 34, 32, 40, PALETTE.mudDark);
    grid.drawLine(9, 14, 9, 18, PALETTE.mudMid);

    // Restore silver headband glint, bright blue eyes, and gleaming white grin!
    grid.fillRect(18, 13, 5, 3, PALETTE.metalMid);
    grid.drawLine(18, 13, 21, 15, PALETTE.white);
    drawFaceExpression(true);
  }

  // Secret Mud Knight Ending: clean skin patch + rosy blush wiped by Sasuke on Naruto's cheek!
  if (cheekWiped && dLevel > 0) {
    grid.fillEllipse(30, 26, 4.2, 3.2, PALETTE.narutoSkin);
    grid.fillEllipse(30, 25, 3, 2, PALETTE.narutoSkinLight);
    grid.fillEllipse(30, 27, 3, 1.6, PALETTE.blushSoft);
    grid.setPixel(31, 27, PALETTE.blushDeep);
    grid.drawLine(29, 26, 33, 26, PALETTE.whisker);
    grid.drawLine(29, 28, 33, 28, PALETTE.whisker);
  }

  // Extra expression FX (sweatdrop on sheepish/tripping, floating heart on blush)
  if (expr === 'sheepish' || expr === 'tripping') {
    grid.fillEllipse(36, 17, 2, 3, '#bae6fd');
    grid.setPixel(36, 14, '#ffffff');
  } else if (expr === 'blush') {
    grid.fillCircle(37, 11, 2, '#f43f5e');
    grid.fillCircle(40, 11, 2, '#f43f5e');
    grid.fillPoly([[35, 12], [42, 12], [38, 16]], '#e11d48');
    grid.setPixel(37, 10, '#ffffff');
  }

  // Crisp medallion border ring
  for (let a = 0; a < 120; a++) {
    const rad = (a / 120) * Math.PI * 2;
    grid.setPixel(24 + Math.cos(rad) * 22.3, 24 + Math.sin(rad) * 22.3, PALETTE.outline);
  }

  return grid;
}

export function createPortraitController() {
  const surfaceCache = new Map();

  return {
    renderToCanvas(canvasEl, {
      dirtLevel = 0,
      expression = 'normal',
      cheekWiped = false,
    } = {}) {
      if (!canvasEl || typeof canvasEl.getContext !== 'function') return;
      const ctx = canvasEl.getContext('2d');
      if (!ctx) return;

      const d = Math.max(0, Math.min(3, Math.floor(dirtLevel || 0)));
      const expr = normalizePortraitExpression(expression);
      const wiped = cheekWiped ? 1 : 0;
      const key = `${d}_${expr}_${wiped}`;

      if (!surfaceCache.has(key)) {
        const grid = buildPortraitGrid({ dirtLevel: d, expression: expr, cheekWiped: Boolean(wiped) });
        surfaceCache.set(key, grid.toCanvas(3)); // 144x144 crisp offscreen portrait
      }

      const srcCanvas = surfaceCache.get(key);
      const w = canvasEl.width || 72;
      const h = canvasEl.height || 72;
      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, w, h);
      if (typeof ctx.drawImage === 'function') {
        ctx.drawImage(srcCanvas, 0, 0, w, h);
      }
    },
  };
}
