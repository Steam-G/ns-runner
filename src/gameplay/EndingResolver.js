import { ENDINGS, getBouquetStage, getDirtLevel } from '../constants.js';

/**
 * Metadata for all 5 possible endings at the Mirror Lake.
 */
export const ALL_ENDINGS_META = [
  {
    id: ENDINGS.KISS_CLEAN,
    title: 'Идеальное свидание: Поцелуй у озера',
    hint: 'Собери роскошный букет (12+ очков цветов) и почти не пачкайся в лужах (не более 1 лужи).',
    icon: '💋',
    secret: false,
    description:
      'Наруто прибегает к зеркальному озеру чистым и вручает Саске потрясающий букет Конохи. Саске тепло улыбается и целует Наруто в щёку.',
    sasukeQuote: '«...Спасибо, Наруто. Красивый букет.»',
    narutoQuote: '«Хе-хе! Я собирал самые лучшие цветы во всём лесу, даттебайо!»',
  },
  {
    id: ENDINGS.MUD_KNIGHT,
    title: 'Секрет: Грязевой рыцарь Конохи',
    hint: 'Что будет, если собрать ВСЕ лужи, но принести идеальный букет?',
    icon: '👑',
    secret: true,
    description:
      'Наруто с головы до ног покрыт грязью, но героически сберёг идеальный букет над головой! Саске вздыхает «Усуратонкачи...», стирает грязь со щеки Наруто и целует его прямо туда.',
    sasukeQuote: '«Усуратонкачи... Весь в грязи, а цветы сберёг? Иди сюда...»',
    narutoQuote: '«Главное — ни одной капли грязи на твоём букете, даттебайо!!»',
  },
  {
    id: ENDINGS.HOLD_HANDS,
    title: 'Тёплая встреча: Крепко за руку',
    hint: 'Принеси Саске букет (хотя бы 1 цветок) и не превращайся в полный грязевой комок (меньше 3 луж).',
    icon: '🤝',
    secret: false,
    description:
      'Наруто протягивает собранные по пути лесные цветы. Саске тихо вздыхает, принимает букет и крепко берёт Наруто за руку у воды.',
    sasukeQuote: '«Усуратонкачи... Запыхался ведь. Дай руку.»',
    narutoQuote: '«Саске! Я так спешил к тебе через всю просеку, даттебайо!»',
  },
  {
    id: ENDINGS.DRY_DISTANT,
    title: 'Социальная дистанция: Очень сухое приветствие',
    hint: 'Упади лицом в грязь минимум 3 раза без идеального букета.',
    icon: '✋',
    secret: false,
    description:
      'С Наруто ручьями стекает болотная жижа. Саске выставляет ладонь вперёд, останавливая его за три шага от себя, и сухо кивает издалека.',
    sasukeQuote: '«Усуратонкачи... Ближе на три шага не подходи.»',
    narutoQuote: '«Э-эй, Саске, ну там же корни прямо перед лужами, даттебайо!!»',
  },
  {
    id: ENDINGS.EMPTY_HANDED,
    title: 'Зато прибежал сам!',
    hint: 'Добеги до озера без цветов в руках, но не слишком грязным (до 2 луж).',
    icon: '😅',
    secret: false,
    description:
      'Наруто виновато чешет затылок с пустыми руками. Саске устало вздыхает «Усуратонкачи...», но всё равно подходит ближе и берёт его за руку.',
    sasukeQuote: '«Усуратонкачи... Порастерял всё по дороге? Ладно уж, иди сюда.»',
    narutoQuote: '«Эхе-хе... Зато сам добежал вовремя, даттебайо!»',
  },
];

const ENDING_BY_ID = new Map(ALL_ENDINGS_META.map((item) => [item.id, item]));

function clampInt(value, min, max) {
  const n = Math.floor(Number(value));
  if (!Number.isFinite(n)) return min;
  return Math.max(min, Math.min(max, n));
}

/**
 * Resolves the exact ending out of the 5-ending matrix from dirtiness and bouquet progression.
 *
 * Matrix rules:
 * 1) 'kiss_clean':   dirtLevel <= 1 && bouquetStage === 5
 * 2) 'mud_knight':   dirtLevel === 3 && bouquetStage === 5 (secret)
 * 3) 'hold_hands':   dirtLevel <= 2 && bouquetStage >= 1 && !(dirtLevel <= 1 && bouquetStage === 5)
 * 4) 'dry_distant':  dirtLevel === 3 && bouquetStage < 5
 * 5) 'empty_handed': dirtLevel <= 2 && bouquetStage === 0
 */
export function resolveEnding({
  dirtLevel,
  bouquetStage,
  flowerScore = 0,
  mudHits = 0,
} = {}) {
  const normalizedFlowerScore = Math.max(0, Math.floor(Number(flowerScore) || 0));
  const normalizedMudHits = Math.max(0, Math.floor(Number(mudHits) || 0));

  const resolvedDirtLevel =
    dirtLevel !== undefined && dirtLevel !== null
      ? clampInt(dirtLevel, 0, 3)
      : getDirtLevel(normalizedMudHits);

  const resolvedBouquetStage =
    bouquetStage !== undefined && bouquetStage !== null
      ? clampInt(bouquetStage, 0, 5)
      : getBouquetStage(normalizedFlowerScore);

  let chosenId;
  if (resolvedDirtLevel <= 1 && resolvedBouquetStage === 5) {
    chosenId = ENDINGS.KISS_CLEAN;
  } else if (resolvedDirtLevel === 3 && resolvedBouquetStage === 5) {
    chosenId = ENDINGS.MUD_KNIGHT;
  } else if (
    resolvedDirtLevel <= 2 &&
    resolvedBouquetStage >= 1 &&
    !(resolvedDirtLevel <= 1 && resolvedBouquetStage === 5)
  ) {
    chosenId = ENDINGS.HOLD_HANDS;
  } else if (resolvedDirtLevel === 3 && resolvedBouquetStage < 5) {
    chosenId = ENDINGS.DRY_DISTANT;
  } else {
    chosenId = ENDINGS.EMPTY_HANDED;
  }

  const meta = ENDING_BY_ID.get(chosenId);
  return {
    ...meta,
    endingId: meta.id,
    dirtLevel: resolvedDirtLevel,
    bouquetStage: resolvedBouquetStage,
    flowerScore: normalizedFlowerScore,
    mudHits: normalizedMudHits,
  };
}
