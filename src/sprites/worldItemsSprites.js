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

    case 'frog_spring': {
      // Green Mount Myōboku toad (44x36) on mossy tuft with golden toad eyes & 4-frame crouch/sac bounce!
      const grid = new PixelGrid(44, 36);
      const phase = f % 4;
      // Frame 0: alert sit, 1: crouch + big throat sac, 2: upward spring pop, 3: settle
      const bodyOffsetY = [0, 2, -2, 0][phase];
      const bodyRx = [11.5, 13.0, 10.2, 11.5][phase];
      const bodyRy = [7.5, 6.2, 8.5, 7.5][phase];
      const sacRadius = [3.4, 5.2, 2.8, 4.1][phase];

      const mossDark = '#14532d';
      const mossMid = '#15803d';
      const toadDark = '#166534';
      const toadMid = '#22c55e';
      const toadBright = '#4ade80';
      const toadHi = '#bbf7d0';
      const bellyCream = '#fef3c7';
      const sacWarm = '#fde68a';
      const eyeGold = '#facc15';
      const eyeOrange = '#f97316';

      // Mossy forest pad tuft at ground base
      grid.fillEllipse(22, 32, 16, 2.6, mossDark);
      grid.fillEllipse(22, 31, 13, 1.8, mossMid);

      const cy = 22 + bodyOffsetY;

      // Muscular folded hind toad legs ready to spring!
      grid.fillEllipse(12, cy + 5, 4.5, 3.8, toadDark);
      grid.fillEllipse(32, cy + 5, 4.5, 3.8, toadDark);
      grid.fillEllipse(11, cy + 4, 3.2, 2.5, toadMid);
      grid.fillEllipse(33, cy + 4, 3.2, 2.5, toadMid);
      // Webbed front/hind toes resting on pad
      grid.fillRect(7, 30, 6, 2, toadBright);
      grid.fillRect(31, 30, 6, 2, toadBright);

      // Plump emerald Mount Myōboku toad body
      grid.fillEllipse(22, cy, bodyRx, bodyRy, toadMid);
      grid.fillEllipse(22, cy - 2, bodyRx - 2, bodyRy - 2.2, toadBright);
      // Dorsal toad spots & sunlit back sheen
      grid.fillCircle(15, cy - 1, 1.4, toadDark);
      grid.fillCircle(29, cy - 1, 1.4, toadDark);
      grid.setPixel(20, cy - 5, toadHi);
      grid.setPixel(24, cy - 5, toadHi);

      // Cream belly & rhythmic inflating vocal throat sac!
      grid.fillEllipse(22, cy + 3, 7.5, 4.2, bellyCream);
      grid.fillEllipse(21, cy + 1, sacRadius + 0.8, sacRadius * 0.82, sacWarm);
      grid.fillEllipse(20, cy, sacRadius * 0.65, sacRadius * 0.52, '#ffffff');

      // Front sturdy toad hands
      grid.drawLine(16, cy + 4, 15, 30, toadMid, 3);
      grid.drawLine(28, cy + 4, 29, 30, toadMid, 3);

      // Wide toad smile line
      grid.drawLine(16, cy - 2, 27, cy - 2, toadDark);

      // Prominent bulging Mount Myōboku orange/gold toad eyes with horizontal bar pupils!
      const eyeY = cy - Math.round(bodyRy) + 1;
      grid.fillCircle(16, eyeY, 3.6, toadMid);
      grid.fillCircle(28, eyeY, 3.6, toadMid);
      grid.fillCircle(16, eyeY, 2.6, eyeOrange);
      grid.fillCircle(28, eyeY, 2.6, eyeOrange);
      grid.fillCircle(16, eyeY - 0.4, 1.8, eyeGold);
      grid.fillCircle(28, eyeY - 0.4, 1.8, eyeGold);
      // Dark outlined horizontal toad pupils + catchlight
      grid.drawLine(14, eyeY, 17, eyeY, PALETTE.outline);
      grid.drawLine(26, eyeY, 29, eyeY, PALETTE.outline);
      grid.setPixel(15, eyeY - 1, '#ffffff');
      grid.setPixel(27, eyeY - 1, '#ffffff');

      grid.applyOutline();

      // Subtle upward spring chevron cue on bounce frame 2
      if (phase === 2) {
        grid.drawLine(19, 5, 22, 2, '#86efac');
        grid.drawLine(22, 2, 25, 5, '#86efac');
      }
      return grid;
    }

    case 'angry_bee': {
      // Plump yellow-and-black striped anime bumblebee (36x32) with angry >_< brow, fluttering wings & stinger!
      const grid = new PixelGrid(36, 32);
      const phase = f % 4;
      const hoverY = [0, -1, 0, 1][phase];
      const cx = 19;
      const cy = 18 + hoverY;

      const yellowBright = '#fde047';
      const yellowMid = '#facc15';
      const amberShade = '#ca8a04';
      const stripeBlack = '#141019';
      const wingLight = '#ffffff';
      const wingCyan = '#bae6fd';
      const wingRim = '#38bdf8';

      // Back wing (behind body)
      if (phase === 0 || phase === 2) {
        grid.fillEllipse(cx + 3, cy - 9, 3.5, 5.2, wingCyan);
        grid.fillEllipse(cx + 3, cy - 9, 2.2, 3.5, wingLight);
      } else {
        grid.fillEllipse(cx + 5, cy - 7, 5.0, 3.0, wingCyan);
      }

      // Sharp rear stinger jutting right-down + front antennae
      grid.fillPoly([[cx + 9, cy - 1], [cx + 14, cy + 1], [cx + 9, cy + 3]], stripeBlack);
      grid.drawLine(cx - 7, cy - 5, cx - 10, cy - 9, stripeBlack);
      grid.drawLine(cx - 5, cy - 6, cx - 7, cy - 10, stripeBlack);
      grid.setPixel(cx - 10, cy - 9, '#ef4444');

      // Plump fuzzy bumblebee abdomen & head facing LEFT (toward Naruto!)
      grid.fillEllipse(cx, cy, 9.8, 6.8, yellowMid);
      grid.fillEllipse(cx - 1, cy - 2, 8.0, 4.2, yellowBright);
      grid.drawLine(cx - 6, cy + 5, cx + 6, cy + 5, amberShade, 2);

      // Bold black bumblebee stripes clipped cleanly inside body
      for (const sx of [cx - 2, cx + 3, cx + 7]) {
        for (let py = cy - 6; py <= cy + 6; py++) {
          if (grid.isOpaque(sx, py)) grid.setPixel(sx, py, stripeBlack);
          if (grid.isOpaque(sx + 1, py)) grid.setPixel(sx + 1, py, stripeBlack);
        }
      }

      // Expressive furrowed angry face on left!
      grid.fillRect(cx - 8, cy - 2, 3, 3, '#ffffff');
      grid.setPixel(cx - 8, cy - 1, stripeBlack);
      grid.setPixel(cx - 7, cy, '#ef4444'); // fiery angry glint
      // Deep furrowed angry V-brow (>_< vibe)
      grid.drawLine(cx - 9, cy - 4, cx - 5, cy - 2, stripeBlack, 2);
      // Tiny gritted angry mouth
      grid.drawLine(cx - 8, cy + 3, cx - 5, cy + 3, stripeBlack);

      grid.applyOutline();

      // Translucent fluttering foreground wing across 4 frames
      if (phase === 0) {
        grid.fillEllipse(cx - 1, cy - 9, 4.2, 5.8, wingCyan);
        grid.fillEllipse(cx - 1, cy - 9, 2.8, 4.2, wingLight);
        grid.drawLine(cx - 4, cy - 12, cx + 2, cy - 12, wingRim);
      } else if (phase === 1) {
        grid.fillEllipse(cx - 4, cy - 7, 5.8, 3.2, wingCyan);
        grid.fillEllipse(cx - 4, cy - 7, 4.0, 2.0, wingLight);
      } else if (phase === 2) {
        grid.fillEllipse(cx + 1, cy - 6, 4.8, 2.6, wingLight);
        grid.drawLine(cx - 3, cy - 6, cx + 5, cy - 6, wingRim);
      } else {
        grid.fillEllipse(cx + 3, cy - 8, 5.5, 3.4, wingCyan);
        grid.fillEllipse(cx + 3, cy - 8, 3.6, 2.0, wingLight);
      }

      // Comic red anger vein pop above bee!
      if (phase % 2 === 0) {
        grid.setPixel(cx - 12, cy - 5, '#ef4444');
        grid.setPixel(cx - 11, cy - 6, '#ef4444');
        grid.setPixel(cx - 11, cy - 4, '#ef4444');
      }
      return grid;
    }

    case 'banana_peel': {
      // Bright golden-yellow 3-petal slipped banana peel (36x24) with dark brown tip & bold 2px outline!
      const grid = new PixelGrid(36, 24);
      const peelHi = '#fef08a';
      const peelYellow = '#facc15';
      const peelGold = '#eab308';
      const peelInner = '#fde68a';
      const tipBrown = '#451a03';
      const boldOutline = '#140a0a';

      // Left splayed banana petal arching out & curling at tip
      grid.fillPoly([[17, 9], [12, 11], [5, 17], [4, 20], [10, 19], [16, 14]], peelYellow);
      grid.drawLine(15, 10, 6, 17, peelHi, 2);

      // Right splayed banana petal arching right & curling up
      grid.fillPoly([[19, 9], [24, 11], [31, 17], [32, 20], [26, 19], [20, 14]], peelGold);
      grid.drawLine(20, 10, 29, 17, peelYellow, 2);

      // Center foreground banana petal draping forward
      grid.fillPoly([[16, 10], [20, 10], [22, 19], [18, 21], [14, 19]], peelYellow);
      grid.fillPoly([[17, 11], [19, 11], [20, 19], [16, 19]], peelHi);
      grid.setPixel(13, 18, peelInner);
      grid.setPixel(23, 18, peelInner);

      // Upright banana stem neck + dark brown banana stem tip!
      grid.fillRect(16, 6, 4, 5, peelYellow);
      grid.setPixel(17, 7, peelHi);
      grid.fillRect(16, 3, 4, 3, tipBrown);
      grid.setPixel(17, 3, '#78350f');

      // Bold 2px dark outline for 100% turf/soil readability
      grid.applyOutline(boldOutline);
      grid.applyOutline(boldOutline);

      // Subtle cartoon shine glint on peel
      if (f % 2 === 0) {
        grid.setPixel(9, 15, '#ffffff');
        grid.setPixel(18, 14, '#ffffff');
      }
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
