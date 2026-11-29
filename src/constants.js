// Shared game constants & progression helpers for Naruto & Sasuke: Path to the Heart

export const RUN_DISTANCE = 4800;
export const BASE_RUN_SPEED = 78;
export const GROUND_Y = 0;

export const BIOMES = {
  thicket: {
    id: 'thicket',
    name: 'Мшистая чаща',
    label: 'Мшистая чаща',
    start: 0,
    end: 1680,
    min: 0,
    max: 1680,
  },
  glade: {
    id: 'glade',
    name: 'Солнечная просека',
    label: 'Солнечная просека',
    start: 1680,
    end: 3456,
    min: 1680,
    max: 3456,
  },
  lake: {
    id: 'lake',
    name: 'Зеркальное озеро',
    label: 'Зеркальное озеро',
    start: 3456,
    end: 4800,
    min: 3456,
    max: 4800,
  },
};

export const BIOME_ORDER = ['thicket', 'glade', 'lake'];

export const FLOWER_TYPES = {
  wildflower: {
    id: 'wildflower',
    name: 'Полевой цветок',
    value: 1,
    highBranch: false,
  },
  sunflower: {
    id: 'sunflower',
    name: 'Подсолнух Наруто',
    value: 1,
    highBranch: false,
  },
  sakura: {
    id: 'sakura',
    name: 'Ветвь сакуры',
    value: 2,
    highBranch: true,
  },
  uchiha_iris: {
    id: 'uchiha_iris',
    name: 'Синий ирис Учиха',
    value: 2,
    highBranch: true,
  },
};

export const BOUQUET_STAGES = [
  { stage: 0, min: 0, minScore: 0, name: 'Пустые руки', label: 'Пустые руки' },
  { stage: 1, min: 1, minScore: 1, name: 'Одинокая ромашка', label: 'Одинокая ромашка' },
  { stage: 2, min: 3, minScore: 3, name: 'Полевой пучок', label: 'Полевой пучок' },
  { stage: 3, min: 6, minScore: 6, name: 'Солнечный букет', label: 'Солнечный букет' },
  { stage: 4, min: 9, minScore: 9, name: 'Сакура и ирисы', label: 'Сакура и ирисы' },
  { stage: 5, min: 12, minScore: 12, name: 'Потрясающий букет Конохи', label: 'Потрясающий букет Конохи' },
];

export const DIRT_STAGES = [
  { level: 0, minHits: 0, min: 0, name: 'Чистый шиноби', label: 'Чистый шиноби' },
  { level: 1, minHits: 1, min: 1, name: 'Слегка заляпан', label: 'Слегка заляпан' },
  { level: 2, minHits: 2, min: 2, name: 'Крепко в грязи', label: 'Крепко в грязи' },
  { level: 3, minHits: 3, min: 3, name: 'Грязевой комок', label: 'Грязевой комок' },
];

export const ENDINGS = {
  KISS_CLEAN: 'kiss_clean',
  MUD_KNIGHT: 'mud_knight',
  HOLD_HANDS: 'hold_hands',
  DRY_DISTANT: 'dry_distant',
  EMPTY_HANDED: 'empty_handed',
};

/**
 * Returns integer bouquet stage 0..5 for a given flowerScore.
 */
export function getBouquetStage(score = 0) {
  const s = Math.max(0, Number(score) || 0);
  for (let i = BOUQUET_STAGES.length - 1; i >= 0; i--) {
    if (s >= BOUQUET_STAGES[i].min) {
      return BOUQUET_STAGES[i].stage;
    }
  }
  return 0;
}

/**
 * Returns integer dirtiness level 0..3 for a given mudHits count.
 */
export function getDirtLevel(mudHits = 0) {
  const h = Math.max(0, Number(mudHits) || 0);
  for (let i = DIRT_STAGES.length - 1; i >= 0; i--) {
    if (h >= DIRT_STAGES[i].minHits) {
      return DIRT_STAGES[i].level;
    }
  }
  return 0;
}

/**
 * Returns biome descriptor object ({ id, name, start, end, ... }) at the given world distance.
 */
export function getBiomeAt(distance = 0) {
  const d = Math.max(0, Number(distance) || 0);
  if (d < BIOMES.thicket.end) return BIOMES.thicket;
  if (d < BIOMES.glade.end) return BIOMES.glade;
  return BIOMES.lake;
}

/**
 * Returns biome string id ('thicket' | 'glade' | 'lake') at the given world distance.
 */
export function getBiomeIdAt(distance = 0) {
  return getBiomeAt(distance).id;
}
