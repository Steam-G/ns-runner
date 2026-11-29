# Наруто и Саске: Путь к Сердцу 🌸 — HD-2D Architecture & Design

## 1. High-Level Overview

**«Наруто и Саске: Путь к Сердцу»** transforms the original 2D Canvas prototype (`prototype/naruto_sasuke.html`) into a **Three.js HD-2D 2.5D diorama runner** inspired by *Kingdom: Two Crowns* and *Octopath Traveler*.

Naruto Uzumaki (Part 1 Classic outfit) races `RUN_DISTANCE = 4800` units (`~46s` at `BASE_RUN_SPEED = 105` u/s) through three distinct forest zones outside Konoha to meet Sasuke Uchiha waiting beside a mirror-still forest lake. There is **no Game Over**: every stumble, muddy faceplant, and collected blossom shapes Naruto's appearance, his growing 6-stage bouquet, and which of the **5 animated romantic/comedic endings** unfolds at the lake.

---

## 2. Module Architecture

```text
index.html
└── src/main.js                # App bootstrap, game loop, input, cutscene bridge, window.__GAME__
    ├── src/constants.js       # Shared distances, biomes, flower values, bouquet/dirt stages, endings
    ├── src/world/             # Three.js HD-2D 2.5D diorama renderer & custom GLSL shaders
    │   ├── WorldScene.js      # PerspectiveCamera rig, sky/fog/lighting morph, actors, world props
    │   ├── ParallaxForest.js  # Multi-plane pixel-art forest layers (z = -12 .. +2.5) & elevated branches
    │   ├── GodRays.js         # Volumetric additive sunbeam shader cones swaying in Biome 2 & 1
    │   ├── WaterMirror.js     # Biome 3 foreground lake plane with custom GLSL planar reflection + ripples
    │   └── Particles3D.js     # 3D mud bursts, chakra smoke + leaves, sakura trail, butterfly, hearts
    ├── src/sprites/index.js   # Offscreen pixel-art CanvasTexture atlas, 4 dirt overlays, cutscene director
    ├── src/gameplay/index.js  # Track generator, double-jump, clumsy mud fall FSM, 5-ending resolver, save
    ├── src/audio/index.js     # Hybrid sample + procedural Part 1 Konoha OST synth, voices & SFX
    └── src/ui/index.js        # Konoha scroll HUD, live dirtying portrait, manga bubbles, 5/5 Album modal
```

---

## 3. HD-2D Visual Pipeline (Reference-Driven)

Built directly from the four visual environment references in `references/`:

1. **Multi-Plane Pixel-Art Parallax (`ParallaxForest.js`)**:
   - Crisp pixel-art `THREE.CanvasTexture` billboards (`NearestFilter`, `SRGBColorSpace`, alpha-tested / sorted) placed at true 3D Z depths (`z = -12` far silhouettes, `z = -8` misty mid-forest trunks, `z = -4.2` giant gnarled oak/birch trees & upper leafy canopies, `z = -1.4` mossy boulders, red spotted mushrooms & ferns, `z = 0` grass/soil runner bank, and `z = +2.2` dark silhouette foreground framing foliage).
   - Because layers live at real Z coordinates in front of a `PerspectiveCamera`, horizontal movement, vertical jumps, and cutscene camera dollies produce authentic 3D parallax and depth fog.

2. **Seamless 3-Biome Atmospheric Morphing (`WorldScene.js`)**:
   - **Biome 1 — Мшистая чаща (`0..1680`)**: Cool blue-teal forest mist (`#1b3b52` -> `#5bc0de`), giant gnarled oak & pale birch trunks, red-capped mushrooms at roots, cool diagonal light shafts (`f4ad9d01...jpg`).
   - **Biome 2 — Солнечная просека (`1680..3456`)**: Warm golden Konoha sunlight (`#f6e58d` / `#88c440`), dark framing foreground leaves, swaying additive volumetric sunbeams (`GodRays.js`), drifting golden dust motes (`babcb56c...jpg`, `ecc9f4bd...jpg`), and elevated tree limbs holding high-value sakura & Uchiha irises.
   - **Biome 3 — Зеркальное озеро (`3456..4800`)**: Tranquil twilight-emerald clearing opening onto a glassy foreground water plane (`WaterMirror.js`) that renders a real-time upside-down reflection (`WebGLRenderTarget` mirror pass + custom GLSL horizontal wave distortion, Fresnel tint, and shoreline foam) mirroring trees, sky, grass bank, Naruto, Sasuke, the bouquet, and floating hearts (`50326b7b...jpg`).

3. **Wet Mud Puddles & 3D Particle Effects (`Particles3D.js`)**:
   - **Mud Puddles**: Glossy wet brown custom shader patches along the dirt path with expanding impact ripple rings on faceplant.
   - **Particles**: 3D mud droplet arcs on faceplant; white ninja chakra puff + swirling Konoha leaves on double-jump; pink sakura petal wake + orbiting pixel butterfly when `bouquetStage === 5`; rising crimson/pink pixel hearts & golden sparkles during lake endings.

---

## 4. Gameplay State Machine

- **Runner States (`phase`)**:
  - `'idle'`: Scenic camera drifts gently while Start Screen is displayed.
  - `'running'`: Normal forward run (`BASE_RUN_SPEED = 105`), single jump + mid-air **Chakra Double Jump** (`jumpCount = 2`), coyote time & jump buffering.
  - `'tripping'`: Triggered on hitting a gnarled `root` before a `puddle` (or landing directly in mud):
    1. `trip_start` (`0.00–0.30s`): Wide-eyed off-balance lunge forward + «Даттебайо!» shout bubble.
    2. `faceplant` (`0.30–0.80s`): Belly-flop into mud puddle while **holding the bouquet arm straight up**, incrementing `mudHits` (`dirtLevel = min(3, mudHits)`) with zero bouquet loss!
    3. `mud_recover` (`0.80–1.15s`): Shaking off mud droplets and resuming run.
  - `'stumbling'` (or `rock_stumble` animState): `0.45s` toe-stub hop on hitting a mossy `rock`; drops `1` flower point (`max(0, flowerScore - 1)`), never stops the run.
  - `'cutscene'`: At `distance >= 4800`, camera dollies smoothly toward Naruto & Sasuke beside the reflective lake while `cutscene.createDirector` drives character poses, handoffs, cheek-wiping, kisses, voices, music, and hearts.
  - `'ended'`: Unlocks the achieved ending in `localStorage` (`naruto_sasuke_endings_v1`) and opens the 5/5 Endings Memory Album modal.

---

## 5. Progression & 5-Ending Matrix

### Bouquet Stages (`BOUQUET_STAGES`)
| Stage | Min Score | Russian Title | Visual Description |
| :---: | :---: | :--- | :--- |
| `0` | `0` | Пустые руки | Empty hands |
| `1` | `1` | Одинокая ромашка | Single earnest daisy |
| `2` | `3` | Полевой пучок | Small wildflower bunch |
| `3` | `6` | Солнечный букет | Kraft-wrapped Naruto sunflowers with red ribbon |
| `4` | `9` | Сакура и ирисы | Lush sakura blossoms & blue Uchiha irises |
| `5` | `12` | Потрясающий букет Конохи | Master bouquet with ribbons, sparkles & fluttering butterfly |

### Dirtiness Stages (`DIRT_STAGES`)
| Level | Mud Hits | HUD Badge | Visual Overlay |
| :---: | :---: | :--- | :--- |
| `0` | `0` | Чистый шиноби | Spotless bright orange Part 1 outfit |
| `1` | `1` | Слегка заляпан | Cheek smudge & muddy knees |
| `2` | `2` | Крепко в грязи | Heavy splatters across jacket, collar & face |
| `3` | `3+` | Грязевой комок | Full head-to-toe mud crust with eyes, headband & grin shining through |

### 5 Endings (`ENDINGS`)
| Ending ID | Condition | Title | Cutscene Summary |
| :--- | :--- | :--- | :--- |
| `kiss_clean` | `dirtLevel <= 1 && bouquetStage === 5` | Идеальное свидание: Поцелуй у озера | Naruto presents master bouquet; Sasuke accepts and kisses Naruto's cheek by the lake. |
| `mud_knight` *(Secret)* | `dirtLevel === 3 && bouquetStage === 5` | Секрет: Грязевой рыцарь Конохи | Mud-crusted Naruto presents spotless master bouquet; Sasuke sighs *«Усуратонкачи...»*, wipes mud off Naruto's cheek (`cheekWiped`), and kisses that clean spot! |
| `hold_hands` | `dirtLevel <= 2 && bouquetStage >= 1` *(not `kiss_clean`)* | Тёплая встреча: Крепко за руку | Naruto hands over bouquet; Sasuke sighs fondly and firmly clasps Naruto's hand. |
| `dry_distant` | `dirtLevel === 3 && bouquetStage < 5` | Социальная дистанция: Очень сухое приветствие | Sasuke extends his palm to halt dripping-muddy Naruto 3 steps away with a dry *«Усуратонкачи...»*. |
| `empty_handed` | `dirtLevel <= 2 && bouquetStage === 0` | Зато прибежал сам! | Naruto sheepishly scratches his head empty-handed; Sasuke sighs and takes his hand anyway. |
