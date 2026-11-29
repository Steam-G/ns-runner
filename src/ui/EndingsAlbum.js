/**
 * Ending Summary & 5/5 Konoha Memory Album Modal.
 * Renders run stats, Sasuke & Naruto quotes, and all 5 collector cards
 * (unlocked in full color; locked in dark silhouette with playful Russian hints).
 */

import { BOUQUET_STAGES, DIRT_STAGES } from '../constants.js';

export const DIRT_STAGE_NAMES = DIRT_STAGES.map((d) => d.name);

export const BOUQUET_STAGE_NAMES = BOUQUET_STAGES.map((b) => b.name);

export const DEFAULT_ENDINGS_META = [
  {
    id: 'kiss_clean',
    order: 1,
    title: 'Идеальное свидание: Поцелуй у озера',
    shortBadge: 'Ранг S • Любовь',
    icon: '💋',
    secret: false,
    sasukeQuote: '«...Спасибо, Наруто. Красивый букет.»',
    narutoQuote: '«Хе-хе, я собирал самые лучшие цветы по всему лесу, Даттебайо!»',
    summary: 'Чистый Наруто вручает роскошный букет Конохи, и Саске нежно целует его в щёку у воды.',
    hint: 'Добеги почти чистым (не больше 1 лужи) и собери идеальный букет 5-го уровня (12+ очков цветов)!',
  },
  {
    id: 'mud_knight',
    order: 2,
    title: 'Секрет: Грязевой рыцарь Конохи',
    shortBadge: '★ Секрет',
    icon: '👑',
    secret: true,
    sasukeQuote: '«Усуратонкачи... Весь в грязи, а цветы сберёг? Иди сюда...»',
    narutoQuote: '«Главное — ни один лепесток не запачкался, Даттебайо!!»',
    summary: 'Весь в грязи, но удержал букет над головой! Саске стирает грязь со щеки Наруто и целует туда.',
    hint: 'Что будет, если собрать ВСЕ лужи, но принести идеальный букет?',
  },
  {
    id: 'hold_hands',
    order: 3,
    title: 'Тёплая встреча: Крепко за руку',
    shortBadge: 'Тёплая связь',
    icon: '🤝',
    secret: false,
    sasukeQuote: '«Усуратонкачи... Запыхался ведь. Дай руку.»',
    narutoQuote: '«Успел-таки! Смотри, какие лесные цветы я нашёл для тебя!»',
    summary: 'Наруто дарит собранный по пути букет, и Саске с тёплой полуулыбкой крепко сжимает его ладонь.',
    hint: 'Принеси Саске небольшой или средний букет (от 1 цветка), не превращаясь в грязевой комок.',
  },
  {
    id: 'dry_distant',
    order: 4,
    title: 'Социальная дистанция: Очень сухое приветствие',
    shortBadge: 'Комедия',
    icon: '✋',
    secret: false,
    sasukeQuote: '«Усуратонкачи... Ближе на три шага не подходи.»',
    narutoQuote: '«Эй, Саске, ну я же изо всех сил спешил к тебе, Даттебайо!»',
    summary: 'Вытянутая вперёд ладонь Саске останавливает капающего грязью Наруто на безопасной дистанции.',
    hint: 'Собери 3 и более грязевые лужи подряд и прибеги без идеального букета 5-го уровня.',
  },
  {
    id: 'empty_handed',
    order: 5,
    title: 'Зато прибежал сам!',
    shortBadge: 'Искренность',
    icon: '😅',
    secret: false,
    sasukeQuote: '«Усуратонкачи... Порастерял всё по дороге? Ладно уж, иди сюда.»',
    narutoQuote: '«Э-хе-хе... Зато я сам домчался быстрее ветра!»',
    summary: 'Наруто виновато чешет затылок с пустыми руками, но Саске вздыхает и всё равно берёт его за руку.',
    hint: 'Добеги до Зеркального озера совсем без цветов (0 очков букета), но относительно чистым.',
  },
];

function renderCardArtworkSvg(endingId) {
  switch (endingId) {
    case 'kiss_clean':
      return `
        <svg class="ns-card-svg" viewBox="0 0 160 76" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <linearGradient id="kcSky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="#312e81"/>
              <stop offset="65%" stop-color="#db2777"/>
              <stop offset="100%" stop-color="#38bdf8"/>
            </linearGradient>
          </defs>
          <rect width="160" height="76" fill="url(#kcSky)"/>
          <rect y="54" width="160" height="22" fill="#0284c7" opacity="0.55"/>
          <circle cx="80" cy="20" r="9" fill="#f43f5e"/>
          <circle cx="75" cy="17" r="5" fill="#fb7185"/>
          <circle cx="85" cy="17" r="5" fill="#fb7185"/>
          <polygon points="71,21 89,21 80,31" fill="#f43f5e"/>
          <rect x="52" y="28" width="18" height="26" rx="4" fill="#f97316"/>
          <circle cx="61" cy="22" r="8" fill="#facc15"/>
          <rect x="88" y="27" width="18" height="27" rx="4" fill="#1e3a8a"/>
          <circle cx="97" cy="21" r="8" fill="#0f172a"/>
          <circle cx="79" cy="40" r="8" fill="#fbcfe8"/>
          <circle cx="77" cy="38" r="3" fill="#eab308"/>
          <circle cx="82" cy="42" r="3" fill="#38bdf8"/>
        </svg>`;
    case 'mud_knight':
      return `
        <svg class="ns-card-svg" viewBox="0 0 160 76" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <linearGradient id="mkSky" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stop-color="#451a03"/>
              <stop offset="55%" stop-color="#7c2d12"/>
              <stop offset="100%" stop-color="#be185d"/>
            </linearGradient>
          </defs>
          <rect width="160" height="76" fill="url(#mkSky)"/>
          <circle cx="28" cy="20" r="5" fill="#78350f"/>
          <circle cx="134" cy="26" r="6" fill="#78350f"/>
          <rect x="46" y="30" width="20" height="26" rx="4" fill="#5c3415"/>
          <circle cx="56" cy="22" r="8" fill="#78350f"/>
          <circle cx="59" cy="23" r="3.2" fill="#fed7aa"/>
          <circle cx="59" cy="23.5" r="1.6" fill="#f43f5e"/>
          <rect x="92" y="28" width="18" height="28" rx="4" fill="#1e3a8a"/>
          <circle cx="101" cy="21" r="8" fill="#0f172a"/>
          <circle cx="78" cy="18" r="10" fill="#fde047" opacity="0.9"/>
          <circle cx="78" cy="18" r="6" fill="#f472b6"/>
          <polygon points="80,32 88,32 84,39" fill="#f43f5e"/>
        </svg>`;
    case 'hold_hands':
      return `
        <svg class="ns-card-svg" viewBox="0 0 160 76" xmlns="http://www.w3.org/2000/svg">
          <rect width="160" height="76" fill="#1e3a5f"/>
          <polygon points="25,0 60,0 90,76 45,76" fill="#fde047" opacity="0.2"/>
          <rect y="54" width="160" height="22" fill="#15803d" opacity="0.65"/>
          <rect x="48" y="28" width="18" height="26" rx="4" fill="#f97316"/>
          <circle cx="57" cy="21" r="8" fill="#facc15"/>
          <rect x="94" y="28" width="18" height="26" rx="4" fill="#1e1b4b"/>
          <circle cx="103" cy="21" r="8" fill="#0f172a"/>
          <rect x="66" y="37" width="28" height="6" rx="3" fill="#fed7aa"/>
          <circle cx="80" cy="24" r="5" fill="#fb7185"/>
        </svg>`;
    case 'dry_distant':
      return `
        <svg class="ns-card-svg" viewBox="0 0 160 76" xmlns="http://www.w3.org/2000/svg">
          <rect width="160" height="76" fill="#0f172a"/>
          <rect y="55" width="160" height="21" fill="#164e63"/>
          <ellipse cx="36" cy="56" rx="18" ry="5" fill="#5c3415"/>
          <rect x="26" y="29" width="18" height="26" rx="4" fill="#78350f"/>
          <circle cx="35" cy="21" r="8" fill="#92400e"/>
          <line x1="54" y1="40" x2="98" y2="40" stroke="#38bdf8" stroke-width="2.5" stroke-dasharray="4 4"/>
          <rect x="112" y="28" width="18" height="27" rx="4" fill="#1e3a8a"/>
          <circle cx="121" cy="20" r="8" fill="#020617"/>
          <rect x="96" y="33" width="16" height="5" rx="2" fill="#fed7aa"/>
        </svg>`;
    case 'empty_handed':
    default:
      return `
        <svg class="ns-card-svg" viewBox="0 0 160 76" xmlns="http://www.w3.org/2000/svg">
          <rect width="160" height="76" fill="#1e293b"/>
          <circle cx="128" cy="16" r="10" fill="#fde047" opacity="0.35"/>
          <rect y="54" width="160" height="22" fill="#0369a1" opacity="0.5"/>
          <rect x="50" y="29" width="18" height="25" rx="4" fill="#f97316"/>
          <circle cx="59" cy="21" r="8" fill="#facc15"/>
          <path d="M65 14 Q73 18 67 25" stroke="#fed7aa" stroke-width="4" fill="none" stroke-linecap="round"/>
          <rect x="94" y="28" width="18" height="26" rx="4" fill="#1e3a8a"/>
          <circle cx="103" cy="21" r="8" fill="#0f172a"/>
          <ellipse cx="114" cy="17" rx="3" ry="5" fill="#93c5fd"/>
        </svg>`;
  }
}

export function normalizeUnlockedSet(unlockedInput, persistence, extraEndingId) {
  const set = new Set();
  const addItems = (src) => {
    if (!src) return;
    if (src instanceof Set || Array.isArray(src)) {
      for (const item of src) {
        if (typeof item === 'string' && item) set.add(item);
        else if (item && typeof item.id === 'string') set.add(item.id);
      }
    } else if (typeof src === 'object') {
      for (const [k, v] of Object.entries(src)) {
        if (v) set.add(k);
      }
    }
  };

  addItems(unlockedInput);
  if (persistence && typeof persistence.getUnlocked === 'function') {
    try {
      addItems(persistence.getUnlocked());
    } catch {
      // Ignore storage read errors in restricted environments
    }
  }
  if (typeof extraEndingId === 'string' && extraEndingId) {
    set.add(extraEndingId);
  }
  return set;
}

export function mergeEndingsCatalog(allEndingsMeta, persistence) {
  let externalList = Array.isArray(allEndingsMeta) ? allEndingsMeta : null;
  if (!externalList && persistence && typeof persistence.getAllEndingsMeta === 'function') {
    try {
      const fromPersistence = persistence.getAllEndingsMeta();
      if (Array.isArray(fromPersistence)) externalList = fromPersistence;
    } catch {
      // Ignore fallback error
    }
  }

  const extById = new Map();
  if (externalList) {
    for (const item of externalList) {
      if (item && item.id) extById.set(item.id, item);
    }
  }

  return DEFAULT_ENDINGS_META.map((base) => {
    const ext = extById.get(base.id) || {};
    // Preserve mandatory playful secret hint for mud_knight while allowing rich merges
    const hint = base.id === 'mud_knight'
      ? base.hint
      : (ext.hint || base.hint);
    return {
      ...base,
      ...ext,
      title: ext.title || base.title,
      hint,
      sasukeQuote: ext.sasukeQuote || base.sasukeQuote,
      narutoQuote: ext.narutoQuote || base.narutoQuote,
      summary: ext.summary || ext.description || base.summary,
      secret: Boolean(ext.secret ?? base.secret),
    };
  });
}

export class EndingsAlbum {
  constructor({ rootEl, onRestart, onCloseAlbum, bouquetIconGetter, persistence }) {
    this.rootEl = rootEl;
    this.onRestart = onRestart;
    this.onCloseAlbum = onCloseAlbum;
    this.bouquetIconGetter = bouquetIconGetter;
    this.persistence = persistence;

    this._buildEndingModal();
    this._buildStandaloneAlbumModal();
  }

  setBouquetIconGetter(getter) {
    this.bouquetIconGetter = getter;
  }

  setPersistence(persistence) {
    this.persistence = persistence;
  }

  _getBouquetDataUrl(stage) {
    if (!stage || stage <= 0 || !this.bouquetIconGetter) return null;
    try {
      if (typeof this.bouquetIconGetter === 'function') {
        return this.bouquetIconGetter(stage) || null;
      }
      if (typeof this.bouquetIconGetter.getDataURL === 'function') {
        return this.bouquetIconGetter.getDataURL(stage) || null;
      }
    } catch {
      return null;
    }
    return null;
  }

  _buildEndingModal() {
    this.endingOverlay = document.createElement('section');
    this.endingOverlay.className = 'ns-modal-backdrop ns-hidden';
    this.endingOverlay.dataset.testid = 'ending-modal';

    this.endingCard = document.createElement('div');
    this.endingCard.className = 'ns-scroll-modal ns-ending-modal-card';
    this.endingOverlay.appendChild(this.endingCard);

    this.endingOverlay.addEventListener('pointerdown', (e) => e.stopPropagation());
    this.endingOverlay.addEventListener('click', (e) => e.stopPropagation());

    this.rootEl.appendChild(this.endingOverlay);
  }

  _buildStandaloneAlbumModal() {
    this.albumOverlay = document.createElement('section');
    this.albumOverlay.className = 'ns-modal-backdrop ns-hidden';
    this.albumOverlay.dataset.testid = 'album-modal';

    this.albumCard = document.createElement('div');
    this.albumCard.className = 'ns-scroll-modal ns-ending-modal-card';
    this.albumOverlay.appendChild(this.albumCard);

    this.albumOverlay.addEventListener('pointerdown', (e) => e.stopPropagation());
    this.albumOverlay.addEventListener('click', (e) => {
      e.stopPropagation();
      if (e.target === this.albumOverlay) {
        this.closeAlbumModal();
      }
    });

    this.rootEl.appendChild(this.albumOverlay);
  }

  _renderCollectorCardsGrid(catalog, unlockedSet, currentEndingId = null) {
    const grid = document.createElement('div');
    grid.className = 'ns-cards-grid';

    for (const meta of catalog) {
      const isUnlocked = unlockedSet.has(meta.id);
      const isCurrent = meta.id === currentEndingId;

      const card = document.createElement('article');
      card.className = [
        'ns-ending-card',
        'ending-card',
        isUnlocked ? 'is-unlocked' : 'is-locked',
        meta.secret ? 'is-secret-card' : '',
        isCurrent ? 'is-current' : '',
      ].filter(Boolean).join(' ');
      card.dataset.testid = `ending-card-${meta.id}`;
      card.dataset.endingId = meta.id;
      card.dataset.unlocked = isUnlocked ? 'true' : 'false';

      // Status row
      const statusRow = document.createElement('div');
      statusRow.className = 'ns-card-status-row';

      const badge = document.createElement('span');
      badge.className = 'ns-card-badge';
      if (isCurrent) {
        badge.textContent = '✨ Сейчас';
      } else if (isUnlocked) {
        badge.textContent = meta.secret ? '★ Секрет открыт' : '✓ Открыто';
      } else {
        badge.textContent = meta.secret ? '★ Тайна' : '🔒 Закрыто';
      }

      const numSpan = document.createElement('span');
      numSpan.textContent = `#${meta.order}/5`;
      statusRow.appendChild(badge);
      statusRow.appendChild(numSpan);

      // Artwork box (vivid in color if unlocked, silhouette + lock if locked)
      const artBox = document.createElement('div');
      artBox.className = 'ns-card-art';
      artBox.innerHTML = renderCardArtworkSvg(meta.id);
      if (!isUnlocked) {
        const lockEl = document.createElement('div');
        lockEl.className = 'ns-card-lock-overlay';
        lockEl.textContent = meta.secret ? '🕵️' : '🔒';
        artBox.appendChild(lockEl);
      }

      // Title
      const titleEl = document.createElement('h4');
      titleEl.className = 'ns-card-title';
      titleEl.textContent = isUnlocked
        ? `${meta.icon || '🌸'} ${meta.title}`
        : (meta.secret ? '★ Секретная концовка: «Грязевой рыцарь»?' : 'Неизвестная встреча');

      // Summary or Playful Unlock Hint
      const descEl = document.createElement('p');
      descEl.className = 'ns-card-desc';
      descEl.textContent = isUnlocked ? meta.summary : `Подсказка: ${meta.hint}`;

      card.appendChild(statusRow);
      card.appendChild(artBox);
      card.appendChild(titleEl);
      card.appendChild(descEl);
      grid.appendChild(card);
    }

    return grid;
  }

  showEndingScreen({ endingResult, stateSnapshot = {}, unlockedEndings, allEndingsMeta } = {}) {
    this.closeAlbumModal();

    const endingId = typeof endingResult === 'string'
      ? endingResult
      : (endingResult?.id || endingResult?.endingId || stateSnapshot?.endingId || 'hold_hands');

    const catalog = mergeEndingsCatalog(allEndingsMeta, this.persistence);
    const unlockedSet = normalizeUnlockedSet(unlockedEndings, this.persistence, endingId);
    const baseMeta = catalog.find((m) => m.id === endingId) || catalog[2];

    const resolvedMeta = {
      ...baseMeta,
      ...(typeof endingResult === 'object' && endingResult ? endingResult : {}),
      title: (typeof endingResult === 'object' && endingResult?.title) || baseMeta.title,
      sasukeQuote: (typeof endingResult === 'object' && endingResult?.sasukeQuote) || baseMeta.sasukeQuote,
      narutoQuote: (typeof endingResult === 'object' && endingResult?.narutoQuote) || baseMeta.narutoQuote,
    };

    const flowerScore = Number(stateSnapshot?.flowerScore ?? 0);
    const bouquetStage = Math.max(0, Math.min(5, Number(stateSnapshot?.bouquetStage ?? 0)));
    const mudHits = Number(stateSnapshot?.mudHits ?? 0);
    const dirtLevel = Math.max(0, Math.min(3, Number(stateSnapshot?.dirtLevel ?? 0)));

    const bouquetName = BOUQUET_STAGE_NAMES[bouquetStage] || BOUQUET_STAGE_NAMES[0];
    const dirtName = DIRT_STAGE_NAMES[dirtLevel] || DIRT_STAGE_NAMES[0];
    const bouquetIconUrl = this._getBouquetDataUrl(bouquetStage);

    this.endingCard.innerHTML = '';

    // 1. Hero Section (Unlocked Ending Title, Stats & Character Quotes)
    const hero = document.createElement('div');
    hero.className = `ns-ending-hero${resolvedMeta.secret ? ' is-secret' : ''}`;

    const heroLeft = document.createElement('div');
    const kickerRow = document.createElement('div');
    kickerRow.className = 'ns-ending-kicker-row';

    const kicker = document.createElement('span');
    kicker.className = 'ns-ending-kicker';
    kicker.textContent = '🌸 Финал у Зеркального озера';
    kickerRow.appendChild(kicker);

    if (resolvedMeta.secret) {
      const secretPill = document.createElement('span');
      secretPill.className = 'ns-ending-secret-pill';
      secretPill.textContent = '★ СЕКРЕТ КОНОХИ';
      kickerRow.appendChild(secretPill);
    }

    const titleEl = document.createElement('h2');
    titleEl.className = 'ns-ending-title';
    titleEl.dataset.testid = 'ending-title';
    titleEl.textContent = `${resolvedMeta.icon || '🌸'} ${resolvedMeta.title}`;

    const statsRow = document.createElement('div');
    statsRow.className = 'ns-run-stats-row';

    const chipFlowers = document.createElement('span');
    chipFlowers.className = 'ns-stat-chip';
    chipFlowers.textContent = `🌸 Цветы: ${flowerScore} очк.`;

    const chipBouquet = document.createElement('span');
    chipBouquet.className = 'ns-stat-chip';
    if (bouquetIconUrl) {
      const img = document.createElement('img');
      img.src = bouquetIconUrl;
      img.alt = '';
      chipBouquet.appendChild(img);
    }
    const bText = document.createElement('span');
    bText.textContent = `Букет: ${bouquetName} (${bouquetStage}/5)`;
    chipBouquet.appendChild(bText);

    const chipMud = document.createElement('span');
    chipMud.className = 'ns-stat-chip';
    chipMud.textContent = `💦 Луж: ${mudHits} • ${dirtName}`;

    statsRow.appendChild(chipFlowers);
    statsRow.appendChild(chipBouquet);
    statsRow.appendChild(chipMud);

    heroLeft.appendChild(kickerRow);
    heroLeft.appendChild(titleEl);
    heroLeft.appendChild(statsRow);

    const heroRight = document.createElement('div');
    heroRight.className = 'ns-ending-quotes';

    const sasukeQ = document.createElement('div');
    sasukeQ.className = 'ns-quote-line ns-quote-line--sasuke';
    sasukeQ.innerHTML = `<span class="ns-quote-author">Саске:</span>`;
    const sasukeSpan = document.createElement('span');
    sasukeSpan.textContent = resolvedMeta.sasukeQuote;
    sasukeQ.appendChild(sasukeSpan);

    const narutoQ = document.createElement('div');
    narutoQ.className = 'ns-quote-line ns-quote-line--naruto';
    narutoQ.innerHTML = `<span class="ns-quote-author">Наруто:</span>`;
    const narutoSpan = document.createElement('span');
    narutoSpan.textContent = resolvedMeta.narutoQuote;
    narutoQ.appendChild(narutoSpan);

    heroRight.appendChild(sasukeQ);
    heroRight.appendChild(narutoQ);

    hero.appendChild(heroLeft);
    hero.appendChild(heroRight);
    this.endingCard.appendChild(hero);

    // 2. Collector Album Section (5/5 Cards)
    const albumHeader = document.createElement('div');
    albumHeader.className = 'ns-album-header';

    const albumHeading = document.createElement('h3');
    albumHeading.className = 'ns-album-heading';
    albumHeading.textContent = '📜 Альбом встреч Конохи';

    const counterPill = document.createElement('span');
    counterPill.className = 'ns-album-counter-pill';
    counterPill.dataset.testid = 'ending-unlocked-count';
    counterPill.textContent = `Открыто концовок: ${unlockedSet.size} / 5`;

    albumHeader.appendChild(albumHeading);
    albumHeader.appendChild(counterPill);
    this.endingCard.appendChild(albumHeader);

    const grid = this._renderCollectorCardsGrid(catalog, unlockedSet, endingId);
    this.endingCard.appendChild(grid);

    // 3. Restart Action Row
    const actions = document.createElement('div');
    actions.className = 'ns-actions-row';

    const restartBtn = document.createElement('button');
    restartBtn.type = 'button';
    restartBtn.className = 'ns-btn-primary';
    restartBtn.dataset.testid = 'restart-btn';
    restartBtn.textContent = '[Пробел] Побежать ещё раз!';
    restartBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      restartBtn.blur();
      this.hideEndingScreen();
      if (typeof this.onRestart === 'function') {
        this.onRestart();
      }
    });

    actions.appendChild(restartBtn);
    this.endingCard.appendChild(actions);

    this.endingOverlay.classList.remove('ns-hidden');
    return unlockedSet.size;
  }

  hideEndingScreen() {
    this.endingOverlay.classList.add('ns-hidden');
    if (document.activeElement && this.endingOverlay.contains(document.activeElement)) {
      document.activeElement.blur();
    }
  }

  openAlbumModal({ unlockedEndings, allEndingsMeta } = {}) {
    const catalog = mergeEndingsCatalog(allEndingsMeta, this.persistence);
    const unlockedSet = normalizeUnlockedSet(unlockedEndings, this.persistence);

    this.albumCard.innerHTML = '';

    const header = document.createElement('div');
    header.className = 'ns-album-header';

    const heading = document.createElement('h2');
    heading.className = 'ns-ending-title';
    heading.style.marginBottom = '0';
    heading.textContent = '📜 Альбом встреч у Зеркального озера';

    const counterPill = document.createElement('span');
    counterPill.className = 'ns-album-counter-pill';
    counterPill.textContent = `Открыто: ${unlockedSet.size} / 5`;

    header.appendChild(heading);
    header.appendChild(counterPill);
    this.albumCard.appendChild(header);

    const sub = document.createElement('p');
    sub.className = 'ns-start-subtitle';
    sub.style.margin = '4px 0 14px';
    sub.style.textAlign = 'left';
    sub.textContent = 'Собери все 5 историй встречи Наруто и Саске — от идеального поцелуя до секретного «Грязевого рыцаря»!';
    this.albumCard.appendChild(sub);

    const grid = this._renderCollectorCardsGrid(catalog, unlockedSet, null);
    this.albumCard.appendChild(grid);

    const actions = document.createElement('div');
    actions.className = 'ns-actions-row';

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'ns-btn-secondary';
    closeBtn.dataset.testid = 'close-album-btn';
    closeBtn.textContent = 'Закрыть свиток';
    closeBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      closeBtn.blur();
      this.closeAlbumModal();
    });

    actions.appendChild(closeBtn);
    this.albumCard.appendChild(actions);

    this.albumOverlay.classList.remove('ns-hidden');
    return unlockedSet.size;
  }

  closeAlbumModal() {
    this.albumOverlay.classList.add('ns-hidden');
    if (document.activeElement && this.albumOverlay.contains(document.activeElement)) {
      document.activeElement.blur();
    }
    if (typeof this.onCloseAlbum === 'function') {
      this.onCloseAlbum();
    }
  }
}
