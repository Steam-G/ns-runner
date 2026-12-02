import './styles.css';
import { RUN_DISTANCE, BIOMES, getBiomeIdAt } from '../constants.js';
import { SpeechBubbles } from './SpeechBubbles.js';
import {
  EndingsAlbum,
  DIRT_STAGE_NAMES,
  BOUQUET_STAGE_NAMES,
  normalizeUnlockedSet,
} from './EndingsAlbum.js';

const BIOME_META = {
  thicket: { id: 'thicket', name: BIOMES.thicket.name, icon: '🌲' },
  glade: { id: 'glade', name: BIOMES.glade.name, icon: '☀️' },
  lake: { id: 'lake', name: BIOMES.lake.name, icon: '🌊' },
};

const DIRT_ICONS = ['✨', '💧', '💦', '🟤'];

function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

function mapPoseToPortraitExpression(animState, happyUntilMs) {
  const s = String(animState || 'run').toLowerCase();
  if (s === 'faceplant' || s === 'mud_recover' || s === 'muddy_shock') {
    return 'muddy_shock';
  }
  if (
    s === 'trip_start' ||
    s === 'rock_stumble' ||
    s === 'tripping' ||
    s === 'banana_slide' ||
    s === 'sliding' ||
    s === 'bee_panic' ||
    s === 'panic'
  ) {
    return 'tripping';
  }
  if (s === 'blush_happy' || s === 'blush' || s === 'kiss') {
    return 'blush';
  }
  if (s === 'sheepish') {
    return 'sheepish';
  }
  if (s === 'jump' || s === 'double_jump' || s === 'happy') {
    return 'happy';
  }
  if (Date.now() < happyUntilMs) {
    return 'happy';
  }
  return 'normal';
}

/**
 * Fallback pixel portrait renderer in case portraitRenderer is not provided yet.
 */
function drawFallbackPortrait(canvas, { dirtLevel = 0, expression = 'normal', cheekWiped = false }) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const w = canvas.width;
  const h = canvas.height;
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, w, h);

  // Background
  ctx.fillStyle = '#172554';
  ctx.fillRect(0, 0, w, h);

  // Spiky yellow hair
  ctx.fillStyle = dirtLevel >= 3 ? '#78350f' : '#facc15';
  ctx.fillRect(12, 6, 48, 18);
  ctx.fillRect(8, 14, 10, 14);
  ctx.fillRect(54, 14, 10, 14);

  // Face skin (or mud golem crust at level 3)
  ctx.fillStyle = dirtLevel >= 3 ? '#5c3415' : '#fed7aa';
  ctx.fillRect(16, 22, 40, 32);

  // Clean wiped cheek patch + blush for secret mud_knight ending
  if (dirtLevel >= 3 && cheekWiped) {
    ctx.fillStyle = '#fed7aa';
    ctx.fillRect(38, 36, 14, 11);
    ctx.fillStyle = '#fb7185';
    ctx.fillRect(40, 39, 9, 5);
  }

  // Konoha headband + metal plate glint
  ctx.fillStyle = dirtLevel >= 3 ? '#451a03' : '#1d4ed8';
  ctx.fillRect(14, 18, 44, 9);
  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(26, 19, 20, 7);

  // Bright blue eyes (always shining through mud!)
  ctx.fillStyle = '#38bdf8';
  if (expression === 'blush' || expression === 'happy') {
    ctx.fillRect(22, 31, 8, 3);
    ctx.fillRect(42, 31, 8, 3);
  } else {
    ctx.fillRect(23, 30, 6, 6);
    ctx.fillRect(43, 30, 6, 6);
  }

  // Blush or mud splatters
  if (expression === 'blush') {
    ctx.fillStyle = '#f43f5e';
    ctx.fillRect(18, 38, 8, 4);
    ctx.fillRect(46, 38, 8, 4);
  } else if (dirtLevel === 1 || dirtLevel === 2) {
    ctx.fillStyle = '#78350f';
    ctx.fillRect(18, 38, 9, 6);
    if (dirtLevel === 2) {
      ctx.fillRect(42, 35, 11, 8);
      ctx.fillRect(28, 25, 8, 4);
    }
  }

  // Whiskers
  if (dirtLevel < 3) {
    ctx.fillStyle = '#9a3412';
    ctx.fillRect(17, 37, 6, 1.5);
    ctx.fillRect(17, 41, 6, 1.5);
    ctx.fillRect(49, 37, 6, 1.5);
    ctx.fillRect(49, 41, 6, 1.5);
  }

  // Wide white grin or shocked O-mouth
  ctx.fillStyle = '#ffffff';
  if (expression === 'muddy_shock' || expression === 'tripping') {
    ctx.fillRect(32, 43, 8, 7);
  } else {
    ctx.fillRect(26, 44, 20, 5);
  }

  // Orange collar
  ctx.fillStyle = dirtLevel >= 3 ? '#5c3415' : '#f97316';
  ctx.fillRect(14, 54, 44, 18);
}

export class UIManager {
  constructor({
    container,
    onStart,
    onRestart,
    onToggleMute,
    onTogglePause,
    onResume,
    onVolumeChange,
    onDismissRotateWarning,
    portraitRenderer,
    bouquetIconGetter,
    persistence,
    initialVolume = 0.85,
  } = {}) {
    this.container = container || document.getElementById('app') || document.body;
    this.onStart = onStart;
    this.onRestart = onRestart;
    this.onToggleMute = onToggleMute;
    this.onTogglePause = onTogglePause;
    this.onResume = onResume;
    this.onVolumeChange = onVolumeChange;
    this.onDismissRotateWarning = onDismissRotateWarning;
    this.portraitRenderer = portraitRenderer || null;
    this.bouquetIconGetter = bouquetIconGetter || null;
    this.persistence = persistence || null;

    this._isMuted = false;
    this._volume = clamp(Number.isFinite(Number(initialVolume)) ? Number(initialVolume) : 0.85, 0, 1);
    this._unlockedCount = 0;
    this._bouquetUrlCache = new Map();

    // Cached portrait & HUD state for efficient updates
    this._lastPortraitKey = '';
    this._prevDirtLevel = 0;
    this._prevMudHits = 0;
    this._prevFlowerScore = 0;
    this._prevBouquetStage = 0;
    this._happyUntilMs = 0;
    this._mudAnimTimer = null;
    this._bouquetAnimTimer = null;

    this.rootEl = document.createElement('div');
    this.rootEl.className = 'ns-ui-root';
    this.rootEl.dataset.testid = 'ui-root';
    this.container.appendChild(this.rootEl);

    this._buildHUD();
    this.speechBubbles = new SpeechBubbles(this.rootEl);
    this._buildStartScreen();
    this._buildPauseModal();
    this.endingsAlbum = new EndingsAlbum({
      rootEl: this.rootEl,
      onRestart: () => {
        this.speechBubbles.clearAll();
        if (typeof this.onRestart === 'function') {
          this.onRestart();
        }
      },
      onCloseAlbum: () => {},
      bouquetIconGetter: this.bouquetIconGetter,
      persistence: this.persistence,
    });
    this._buildRotateOverlay();

    this._onKeyDown = (e) => {
      if (e.code === 'Escape' && !this.endingsAlbum.albumOverlay.classList.contains('ns-hidden')) {
        e.preventDefault();
        e.stopImmediatePropagation();
        this.closeAlbumModal();
      }
    };
    window.addEventListener('keydown', this._onKeyDown);

    this.setVolumeState(this._volume);
    this.refreshUnlockedCount();
    this._renderPortrait({ dirtLevel: 0, expression: 'normal', cheekWiped: false }, true);
    this.showStartScreen();
  }

  /* ------------------------------------------------------------------------
     DOM Builders
     ------------------------------------------------------------------------ */

  _buildHUD() {
    this.hudEl = document.createElement('header');
    this.hudEl.className = 'ns-hud is-tucked';
    this.hudEl.dataset.testid = 'hud';

    // 1. Top-Left Card: Naruto Portrait + Cleanliness + Bouquet
    const leftCard = document.createElement('div');
    leftCard.className = 'ns-hud-left';

    this.portraitWrap = document.createElement('div');
    this.portraitWrap.className = 'ns-portrait-wrap';
    this.portraitWrap.dataset.dirt = '0';

    this.portraitCanvas = document.createElement('canvas');
    this.portraitCanvas.width = 72;
    this.portraitCanvas.height = 72;
    this.portraitCanvas.className = 'naruto-portrait';
    this.portraitCanvas.dataset.testid = 'naruto-portrait';

    const leafPin = document.createElement('span');
    leafPin.className = 'ns-portrait-leaf';
    leafPin.textContent = '🍃';

    this.portraitWrap.appendChild(this.portraitCanvas);
    this.portraitWrap.appendChild(leafPin);

    const statsCol = document.createElement('div');
    statsCol.className = 'ns-hud-stats';

    this.dirtBadgeEl = document.createElement('div');
    this.dirtBadgeEl.className = 'ns-dirt-pill';
    this.dirtBadgeEl.dataset.testid = 'dirt-badge';
    this.dirtBadgeEl.dataset.dirt = '0';
    this.dirtBadgeEl.textContent = `✨ ${DIRT_STAGE_NAMES[0]}`;

    this.bouquetBadgeEl = document.createElement('div');
    this.bouquetBadgeEl.className = 'ns-bouquet-pill';
    this.bouquetBadgeEl.dataset.testid = 'bouquet-badge';
    this.bouquetBadgeEl.dataset.stage = '0';

    this.bouquetIconImg = document.createElement('img');
    this.bouquetIconImg.className = 'bouquet-icon-img ns-hidden';
    this.bouquetIconImg.alt = 'Букет';

    this.bouquetTextEl = document.createElement('span');
    this.bouquetTextEl.textContent = `🌸 0 цв. • ${BOUQUET_STAGE_NAMES[0]}`;

    this.bouquetBadgeEl.appendChild(this.bouquetIconImg);
    this.bouquetBadgeEl.appendChild(this.bouquetTextEl);

    statsCol.appendChild(this.dirtBadgeEl);
    statsCol.appendChild(this.bouquetBadgeEl);

    leftCard.appendChild(this.portraitWrap);
    leftCard.appendChild(statsCol);

    // 2. Top-Center Journey Scroll Bar (3 segmented forest zones)
    const journeyCard = document.createElement('div');
    journeyCard.className = 'ns-journey-card';
    journeyCard.dataset.testid = 'journey-bar';

    const journeyHeader = document.createElement('div');
    journeyHeader.className = 'ns-journey-header';

    this.biomeLabelEl = document.createElement('span');
    this.biomeLabelEl.className = 'ns-journey-biome-current';
    this.biomeLabelEl.textContent = '🌲 Мшистая чаща';

    this.progressPctEl = document.createElement('span');
    this.progressPctEl.className = 'ns-journey-pct';
    this.progressPctEl.textContent = '0% до Саске';

    journeyHeader.appendChild(this.biomeLabelEl);
    journeyHeader.appendChild(this.progressPctEl);

    const trackWrap = document.createElement('div');
    trackWrap.className = 'ns-journey-track-wrap';

    const track = document.createElement('div');
    track.className = 'ns-journey-track';

    const segThicket = document.createElement('div');
    segThicket.className = 'ns-zone-seg ns-zone-seg--thicket';
    const segGlade = document.createElement('div');
    segGlade.className = 'ns-zone-seg ns-zone-seg--glade';
    const segLake = document.createElement('div');
    segLake.className = 'ns-zone-seg ns-zone-seg--lake';

    this.journeyFillEl = document.createElement('div');
    this.journeyFillEl.className = 'ns-journey-fill';

    track.appendChild(segThicket);
    track.appendChild(segGlade);
    track.appendChild(segLake);
    track.appendChild(this.journeyFillEl);

    this.runnerMarkerEl = document.createElement('div');
    this.runnerMarkerEl.className = 'ns-runner-marker';
    this.runnerMarkerEl.title = 'Наруто';
    this.runnerMarkerEl.textContent = '🍥';

    const sasukeMarker = document.createElement('div');
    sasukeMarker.className = 'ns-sasuke-marker';
    sasukeMarker.title = 'Саске у Зеркального озера';
    sasukeMarker.textContent = '⚡';

    trackWrap.appendChild(track);
    trackWrap.appendChild(this.runnerMarkerEl);
    trackWrap.appendChild(sasukeMarker);

    const zonesRow = document.createElement('div');
    zonesRow.className = 'ns-journey-zones';

    this.zoneEls = {
      thicket: document.createElement('span'),
      glade: document.createElement('span'),
      lake: document.createElement('span'),
    };
    this.zoneEls.thicket.className = 'ns-zone-label is-active';
    this.zoneEls.thicket.textContent = 'Мшистая чаща';
    this.zoneEls.glade.className = 'ns-zone-label';
    this.zoneEls.glade.textContent = 'Солнечная просека';
    this.zoneEls.lake.className = 'ns-zone-label';
    this.zoneEls.lake.textContent = 'Зеркальное озеро';

    zonesRow.appendChild(this.zoneEls.thicket);
    zonesRow.appendChild(this.zoneEls.glade);
    zonesRow.appendChild(this.zoneEls.lake);

    journeyCard.appendChild(journeyHeader);
    journeyCard.appendChild(trackWrap);
    journeyCard.appendChild(zonesRow);

    // 3. Top-Right Controls: Pause + Mute + Endings Album
    const rightControls = document.createElement('div');
    rightControls.className = 'ns-hud-right';

    this.pauseBtn = document.createElement('button');
    this.pauseBtn.type = 'button';
    this.pauseBtn.className = 'ns-icon-btn';
    this.pauseBtn.dataset.testid = 'pause-btn';
    this.pauseBtn.title = 'Пауза [P / Esc]';
    this.pauseBtn.textContent = '⏸';
    this.pauseBtn.addEventListener('pointerdown', (e) => e.stopPropagation());
    this.pauseBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      this.pauseBtn.blur();
      if (typeof this.onTogglePause === 'function') {
        this.onTogglePause();
      } else if (this.isPauseModalOpen()) {
        this.hidePauseModal();
      } else {
        this.showPauseModal({ reason: 'manual' });
      }
    });

    this.muteBtn = document.createElement('button');
    this.muteBtn.type = 'button';
    this.muteBtn.className = 'ns-icon-btn';
    this.muteBtn.dataset.testid = 'mute-btn';
    this.muteBtn.title = 'Переключить звук [M]';
    this.muteBtn.textContent = '🔊';
    this.muteBtn.addEventListener('pointerdown', (e) => e.stopPropagation());
    this.muteBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      this.muteBtn.blur();
      this._handleMuteToggleClick();
    });

    this.hudAlbumBtn = document.createElement('button');
    this.hudAlbumBtn.type = 'button';
    this.hudAlbumBtn.className = 'ns-icon-btn';
    this.hudAlbumBtn.dataset.testid = 'hud-album-btn';
    this.hudAlbumBtn.title = 'Открыть альбом встреч';
    this.hudAlbumBtn.textContent = '📜 0/5';
    this.hudAlbumBtn.addEventListener('pointerdown', (e) => e.stopPropagation());
    this.hudAlbumBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      this.hudAlbumBtn.blur();
      this.openAlbumModal();
    });

    rightControls.appendChild(this.pauseBtn);
    rightControls.appendChild(this.muteBtn);
    rightControls.appendChild(this.hudAlbumBtn);

    this.hudEl.appendChild(leftCard);
    this.hudEl.appendChild(journeyCard);
    this.hudEl.appendChild(rightControls);
    this.rootEl.appendChild(this.hudEl);
  }

  _buildStartScreen() {
    this.startOverlay = document.createElement('section');
    this.startOverlay.className = 'ns-modal-backdrop ns-start-overlay';
    this.startOverlay.dataset.testid = 'start-screen';
    this.startOverlay.addEventListener('pointerdown', (e) => e.stopPropagation());
    this.startOverlay.addEventListener('click', (e) => e.stopPropagation());

    const card = document.createElement('div');
    card.className = 'ns-scroll-modal';

    const crest = document.createElement('div');
    crest.className = 'ns-start-crest';
    crest.textContent = '🍃 Свиток Конохи • Романтический HD-2D забег 🍃';

    const title = document.createElement('h1');
    title.className = 'ns-start-title';
    title.textContent = '🌸 Наруто и Саске: Путь к Сердцу 🌸';

    const subtitle = document.createElement('p');
    subtitle.className = 'ns-start-subtitle';
    subtitle.textContent = 'Мчись к Зеркальному озеру сквозь живой лес (🐸 жабы-трамплины, 🐝 сердитые пчёлки и 🍌 банановая кожура), собери букет для Саске и открой все 5 концовок!';

    const guideGrid = document.createElement('div');
    guideGrid.className = 'ns-guide-grid';

    const guides = [
      {
        icon: '💨',
        tag: '[Пробел / ↑ / Клик]',
        title: 'Двойной прыжок чакры',
        desc: 'Удерживай прыжок выше ([↓ / S] — быстрый спуск), а 🐸 жабы-трамплины подбросят к сакуре и синим ирисам Учиха!',
      },
      {
        icon: '💦',
        tag: '«Даттебайо!»',
        title: 'Корни и лужи',
        desc: 'Наруто летит лицом в грязь («Даттебайо!»), спасая букет над головой, а на 🍌 банановой кожуре скользит без прыжка!',
      },
      {
        icon: '🪨',
        tag: 'Без Game Over',
        title: 'Камни',
        desc: 'На камнях споткнёшься, а 🐝 сердитая пчёлка ужалит и разгонит — уронишь цветок, но забег идёт до самого озера!',
      },
    ];

    for (const g of guides) {
      const gCard = document.createElement('div');
      gCard.className = 'ns-guide-card';

      const top = document.createElement('div');
      top.className = 'ns-guide-card-top';

      const iconEl = document.createElement('span');
      iconEl.className = 'ns-guide-icon';
      iconEl.textContent = g.icon;

      const tagEl = document.createElement('span');
      tagEl.className = 'ns-guide-tag';
      tagEl.textContent = g.tag;

      top.appendChild(iconEl);
      top.appendChild(tagEl);

      const h3 = document.createElement('h3');
      h3.className = 'ns-guide-title';
      h3.textContent = g.title;

      const p = document.createElement('p');
      p.className = 'ns-guide-desc';
      p.textContent = g.desc;

      gCard.appendChild(top);
      gCard.appendChild(h3);
      gCard.appendChild(p);
      guideGrid.appendChild(gCard);
    }

    const actions = document.createElement('div');
    actions.className = 'ns-actions-row';

    this.startBtn = document.createElement('button');
    this.startBtn.type = 'button';
    this.startBtn.className = 'ns-btn-primary';
    this.startBtn.dataset.testid = 'start-btn';
    this.startBtn.textContent = 'Побежали к Саске!';
    this.startBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      this.startBtn.blur();
      this.hideStartScreen();
      if (typeof this.onStart === 'function') {
        this.onStart();
      }
    });

    this.startAlbumBtn = document.createElement('button');
    this.startAlbumBtn.type = 'button';
    this.startAlbumBtn.className = 'ns-btn-secondary';
    this.startAlbumBtn.dataset.testid = 'open-album-btn';
    this.startAlbumBtn.textContent = 'Альбом встреч (0 / 5)';
    this.startAlbumBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      this.startAlbumBtn.blur();
      this.openAlbumModal();
    });

    actions.appendChild(this.startBtn);
    actions.appendChild(this.startAlbumBtn);

    card.appendChild(crest);
    card.appendChild(title);
    card.appendChild(subtitle);
    card.appendChild(guideGrid);
    card.appendChild(actions);

    this.startOverlay.appendChild(card);
    this.rootEl.appendChild(this.startOverlay);
  }

  _buildPauseModal() {
    this.pauseOverlay = document.createElement('section');
    this.pauseOverlay.className = 'ns-modal-backdrop ns-pause-overlay ns-hidden';
    this.pauseOverlay.dataset.testid = 'pause-modal';
    this.pauseOverlay.addEventListener('pointerdown', (e) => e.stopPropagation());
    this.pauseOverlay.addEventListener('click', (e) => e.stopPropagation());

    const card = document.createElement('div');
    card.className = 'ns-scroll-modal ns-pause-modal-card';

    const crest = document.createElement('div');
    crest.className = 'ns-start-crest';
    crest.textContent = '🍃 Свиток Конохи • Пауза 🍃';

    const heading = document.createElement('h2');
    heading.className = 'ns-pause-heading';
    heading.textContent = '⏸ Передышка шиноби';

    this.pauseReasonNoteEl = document.createElement('p');
    this.pauseReasonNoteEl.className = 'ns-pause-reason-note';
    this.pauseReasonNoteEl.dataset.testid = 'pause-reason-note';
    this.pauseReasonNoteEl.dataset.reason = 'manual';
    this.pauseReasonNoteEl.textContent = 'Лесная тропа ждёт — переведите дух перед прыжком к озеру.';

    // Audio row: Mute button + Volume slider (0..100)
    const audioBox = document.createElement('div');
    audioBox.className = 'ns-pause-audio-box';

    const audioTop = document.createElement('div');
    audioTop.className = 'ns-pause-audio-top';

    const audioLabel = document.createElement('span');
    audioLabel.className = 'ns-pause-audio-label';
    audioLabel.textContent = '🎵 Музыка и голоса Конохи';

    this.pauseMuteBtn = document.createElement('button');
    this.pauseMuteBtn.type = 'button';
    this.pauseMuteBtn.className = 'ns-pause-mute-btn';
    this.pauseMuteBtn.dataset.testid = 'pause-mute-btn';
    this.pauseMuteBtn.textContent = '🔊 Звук вкл.';
    this.pauseMuteBtn.addEventListener('pointerdown', (e) => e.stopPropagation());
    this.pauseMuteBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      this.pauseMuteBtn.blur();
      this._handleMuteToggleClick();
    });

    audioTop.appendChild(audioLabel);
    audioTop.appendChild(this.pauseMuteBtn);

    const sliderRow = document.createElement('div');
    sliderRow.className = 'ns-pause-slider-row';

    this.volumeSlider = document.createElement('input');
    this.volumeSlider.type = 'range';
    this.volumeSlider.min = '0';
    this.volumeSlider.max = '100';
    this.volumeSlider.step = '1';
    this.volumeSlider.value = String(Math.round(this._volume * 100));
    this.volumeSlider.className = 'ns-volume-slider';
    this.volumeSlider.dataset.testid = 'volume-slider';
    this.volumeSlider.setAttribute('aria-label', 'Громкость');

    this.volumeValueEl = document.createElement('span');
    this.volumeValueEl.className = 'ns-volume-value';
    this.volumeValueEl.dataset.testid = 'volume-value';
    this.volumeValueEl.textContent = `${Math.round(this._volume * 100)}%`;

    const onSliderInput = (e) => {
      e.stopPropagation();
      const pct = clamp(Number(this.volumeSlider.value) || 0, 0, 100);
      const vol0to1 = pct / 100;
      this._volume = vol0to1;
      this.volumeValueEl.textContent = `${Math.round(pct)}%`;
      if (typeof this.onVolumeChange === 'function') {
        this.onVolumeChange(vol0to1);
      }
    };

    this.volumeSlider.addEventListener('pointerdown', (e) => e.stopPropagation());
    this.volumeSlider.addEventListener('input', onSliderInput);
    this.volumeSlider.addEventListener('change', onSliderInput);

    sliderRow.appendChild(this.volumeSlider);
    sliderRow.appendChild(this.volumeValueEl);

    audioBox.appendChild(audioTop);
    audioBox.appendChild(sliderRow);

    // Actions stack: Resume + Restart + Album
    const actionsStack = document.createElement('div');
    actionsStack.className = 'ns-pause-actions-stack';

    this.resumeBtn = document.createElement('button');
    this.resumeBtn.type = 'button';
    this.resumeBtn.className = 'ns-btn-primary';
    this.resumeBtn.dataset.testid = 'resume-btn';
    this.resumeBtn.textContent = 'Продолжить забег';
    this.resumeBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      this.resumeBtn.blur();
      if (typeof this.onResume === 'function') {
        this.onResume();
        this.hidePauseModal();
      } else if (typeof this.onTogglePause === 'function') {
        this.onTogglePause(false);
        this.hidePauseModal();
      } else {
        this.hidePauseModal();
      }
    });

    const secondaryRow = document.createElement('div');
    secondaryRow.className = 'ns-actions-row';

    this.pauseRestartBtn = document.createElement('button');
    this.pauseRestartBtn.type = 'button';
    this.pauseRestartBtn.className = 'ns-btn-secondary';
    this.pauseRestartBtn.dataset.testid = 'pause-restart-btn';
    this.pauseRestartBtn.textContent = 'Начать заново';
    this.pauseRestartBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      this.pauseRestartBtn.blur();
      this.hidePauseModal();
      this.speechBubbles.clearAll();
      if (typeof this.onRestart === 'function') {
        this.onRestart();
      }
    });

    this.pauseAlbumBtn = document.createElement('button');
    this.pauseAlbumBtn.type = 'button';
    this.pauseAlbumBtn.className = 'ns-btn-secondary';
    this.pauseAlbumBtn.dataset.testid = 'pause-album-btn';
    this.pauseAlbumBtn.textContent = 'Альбом встреч (0 / 5)';
    this.pauseAlbumBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      this.pauseAlbumBtn.blur();
      this.openAlbumModal();
    });

    secondaryRow.appendChild(this.pauseRestartBtn);
    secondaryRow.appendChild(this.pauseAlbumBtn);

    actionsStack.appendChild(this.resumeBtn);
    actionsStack.appendChild(secondaryRow);

    card.appendChild(crest);
    card.appendChild(heading);
    card.appendChild(this.pauseReasonNoteEl);
    card.appendChild(audioBox);
    card.appendChild(actionsStack);

    this.pauseOverlay.appendChild(card);
    this.rootEl.appendChild(this.pauseOverlay);
  }

  _buildRotateOverlay() {
    this.rotateOverlay = document.createElement('section');
    this.rotateOverlay.className = 'ns-modal-backdrop ns-rotate-overlay ns-hidden';
    this.rotateOverlay.dataset.testid = 'rotate-overlay';
    this.rotateOverlay.addEventListener('pointerdown', (e) => e.stopPropagation());
    this.rotateOverlay.addEventListener('click', (e) => e.stopPropagation());

    const card = document.createElement('div');
    card.className = 'ns-scroll-modal ns-rotate-card';

    const iconWrap = document.createElement('div');
    iconWrap.className = 'ns-rotate-phone-icon';
    iconWrap.textContent = '📱';

    const msg = document.createElement('p');
    msg.className = 'ns-rotate-message';
    msg.textContent = 'Поверните телефон горизонтально 🔄 — так видна вся лесная тропа впереди!';

    const actions = document.createElement('div');
    actions.className = 'ns-actions-row';

    this.dismissRotateBtn = document.createElement('button');
    this.dismissRotateBtn.type = 'button';
    this.dismissRotateBtn.className = 'ns-btn-secondary ns-btn-dismiss-rotate';
    this.dismissRotateBtn.dataset.testid = 'dismiss-rotate-btn';
    this.dismissRotateBtn.textContent = 'Продолжить вертикально';
    this.dismissRotateBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      this.dismissRotateBtn.blur();
      this.setRotateOverlayVisible(false);
      if (typeof this.onDismissRotateWarning === 'function') {
        this.onDismissRotateWarning();
      }
    });

    actions.appendChild(this.dismissRotateBtn);

    card.appendChild(iconWrap);
    card.appendChild(msg);
    card.appendChild(actions);

    this.rotateOverlay.appendChild(card);
    this.rootEl.appendChild(this.rotateOverlay);
  }

  /* ------------------------------------------------------------------------
     Internal Helpers
     ------------------------------------------------------------------------ */

  _handleMuteToggleClick() {
    const nextGuess = !this._isMuted;
    let res;
    if (typeof this.onToggleMute === 'function') {
      res = this.onToggleMute(nextGuess);
    }
    this.setMutedState(typeof res === 'boolean' ? res : nextGuess);
  }

  refreshUnlockedCount(unlockedInput, extraEndingId) {
    const set = normalizeUnlockedSet(unlockedInput, this.persistence, extraEndingId);
    this._unlockedCount = clamp(set.size, 0, 5);
    if (this.startAlbumBtn) {
      this.startAlbumBtn.textContent = `Альбом встреч (${this._unlockedCount} / 5)`;
    }
    if (this.pauseAlbumBtn) {
      this.pauseAlbumBtn.textContent = `Альбом встреч (${this._unlockedCount} / 5)`;
    }
    if (this.hudAlbumBtn) {
      this.hudAlbumBtn.textContent = `📜 ${this._unlockedCount}/5`;
    }
    return this._unlockedCount;
  }

  _renderPortrait({ dirtLevel = 0, expression = 'normal', cheekWiped = false }, force = false) {
    const safeDirt = clamp(Number(dirtLevel) || 0, 0, 3);
    const safeWiped = Boolean(cheekWiped);
    const key = `${safeDirt}|${expression}|${safeWiped}|${Boolean(this.portraitRenderer)}`;
    if (!force && key === this._lastPortraitKey) return;
    this._lastPortraitKey = key;

    const payload = {
      dirtLevel: safeDirt,
      expression,
      cheekWiped: safeWiped,
    };

    try {
      if (this.portraitRenderer && typeof this.portraitRenderer.renderToCanvas === 'function') {
        this.portraitRenderer.renderToCanvas(this.portraitCanvas, payload);
        return;
      }
      if (typeof this.portraitRenderer === 'function') {
        this.portraitRenderer(this.portraitCanvas, payload);
        return;
      }
    } catch {
      // Fallback to built-in crisp pixel portrait on any unexpected error
    }

    drawFallbackPortrait(this.portraitCanvas, payload);
  }

  _getBouquetIconUrl(stage) {
    if (!stage || stage <= 0 || !this.bouquetIconGetter) return null;
    if (this._bouquetUrlCache.has(stage)) {
      return this._bouquetUrlCache.get(stage);
    }
    let url = null;
    try {
      if (typeof this.bouquetIconGetter === 'function') {
        url = this.bouquetIconGetter(stage);
      } else if (typeof this.bouquetIconGetter.getDataURL === 'function') {
        url = this.bouquetIconGetter.getDataURL(stage);
      }
    } catch {
      url = null;
    }
    if (typeof url === 'string' && url.startsWith('data:image')) {
      this._bouquetUrlCache.set(stage, url);
      return url;
    }
    return null;
  }

  _triggerMudSplatAnim() {
    this.portraitWrap.classList.remove('is-mud-splat');
    // Force reflow to restart CSS animation cleanly
    void this.portraitWrap.offsetWidth;
    this.portraitWrap.classList.add('is-mud-splat');
    if (this._mudAnimTimer) clearTimeout(this._mudAnimTimer);
    this._mudAnimTimer = setTimeout(() => {
      this.portraitWrap.classList.remove('is-mud-splat');
    }, 560);
  }

  _triggerBouquetAnim(cls) {
    this.bouquetBadgeEl.classList.remove('is-pop', 'is-drop');
    void this.bouquetBadgeEl.offsetWidth;
    this.bouquetBadgeEl.classList.add(cls);
    if (this._bouquetAnimTimer) clearTimeout(this._bouquetAnimTimer);
    this._bouquetAnimTimer = setTimeout(() => {
      this.bouquetBadgeEl.classList.remove('is-pop', 'is-drop');
    }, 420);
  }

  /* ------------------------------------------------------------------------
     Public API Methods
     ------------------------------------------------------------------------ */

  showStartScreen() {
    this.refreshUnlockedCount();
    this.hidePauseModal();
    this.startOverlay.classList.remove('ns-hidden');
    this.hudEl.classList.add('is-tucked');
  }

  hideStartScreen() {
    this.startOverlay.classList.add('ns-hidden');
    this.hudEl.classList.remove('is-tucked');
    if (document.activeElement && this.startOverlay.contains(document.activeElement)) {
      document.activeElement.blur();
    }
  }

  showPauseModal({ reason = 'manual' } = {}) {
    this.refreshUnlockedCount();
    const safeReason = reason === 'auto' || reason === 'portrait' ? reason : 'manual';
    this.pauseReasonNoteEl.dataset.reason = safeReason;

    if (safeReason === 'auto') {
      this.pauseReasonNoteEl.textContent =
        'Окно было неактивно — звук включён, нажмите Продолжить, когда будете готовы!';
    } else if (safeReason === 'portrait') {
      this.pauseReasonNoteEl.textContent =
        'Устройство было перевёрнуто — поверните экран горизонтально или нажмите Продолжить, когда будете готовы!';
    } else {
      this.pauseReasonNoteEl.textContent =
        'Лесная тропа ждёт — переведите дух перед прыжком к озеру.';
    }

    this.pauseOverlay.classList.remove('ns-hidden');
  }

  hidePauseModal() {
    if (!this.pauseOverlay) return;
    this.pauseOverlay.classList.add('ns-hidden');
    if (document.activeElement && this.pauseOverlay.contains(document.activeElement)) {
      document.activeElement.blur();
    }
  }

  isPauseModalOpen() {
    return Boolean(this.pauseOverlay && !this.pauseOverlay.classList.contains('ns-hidden'));
  }

  setRotateOverlayVisible(visible) {
    if (!this.rotateOverlay) return;
    this.rotateOverlay.classList.toggle('ns-hidden', !visible);
    if (!visible && document.activeElement && this.rotateOverlay.contains(document.activeElement)) {
      document.activeElement.blur();
    }
  }

  isRotateOverlayVisible() {
    return Boolean(this.rotateOverlay && !this.rotateOverlay.classList.contains('ns-hidden'));
  }

  updateHUD(stateSnapshot = {}, extra = {}) {
    if (!stateSnapshot) return;

    // Reveal HUD automatically once gameplay is active and start screen is closed
    if (this.startOverlay.classList.contains('ns-hidden')) {
      this.hudEl.classList.remove('is-tucked');
    }

    const distance = Number(stateSnapshot.distance ?? 0);
    let rawProgress = typeof stateSnapshot.progress === 'number'
      ? stateSnapshot.progress
      : distance / RUN_DISTANCE;
    if (rawProgress > 1.001) {
      rawProgress /= 100;
    }
    const progress = clamp(rawProgress, 0, 1);
    const pct = Math.round(progress * 100);

    // Biome & Journey Scroll Bar
    let biomeId = stateSnapshot.biomeId;
    if (!biomeId || !BIOME_META[biomeId]) {
      biomeId = getBiomeIdAt(progress * RUN_DISTANCE);
    }
    const biome = BIOME_META[biomeId] || BIOME_META.thicket;

    this.biomeLabelEl.textContent = `${biome.icon} ${biome.name}`;
    this.progressPctEl.textContent = pct >= 100 ? 'У озера с Саске!' : `${pct}% пути`;
    this.journeyFillEl.style.width = `${(progress * 100).toFixed(1)}%`;
    this.runnerMarkerEl.style.left = `${(progress * 100).toFixed(1)}%`;
    this.runnerMarkerEl.classList.toggle('is-jumping', stateSnapshot.isGrounded === false);

    for (const [id, el] of Object.entries(this.zoneEls)) {
      el.classList.toggle('is-active', id === biomeId);
    }

    // Dirtiness & Mud Hit Detection
    const dirtLevel = clamp(Number(stateSnapshot.dirtLevel ?? 0), 0, 3);
    const mudHits = Number(stateSnapshot.mudHits ?? 0);

    if (distance < 5 && mudHits === 0 && dirtLevel === 0) {
      this._prevMudHits = 0;
      this._prevDirtLevel = 0;
    } else if (mudHits > this._prevMudHits || dirtLevel > this._prevDirtLevel) {
      this._triggerMudSplatAnim();
    }
    this._prevMudHits = mudHits;
    this._prevDirtLevel = dirtLevel;

    this.portraitWrap.dataset.dirt = String(dirtLevel);
    this.dirtBadgeEl.dataset.dirt = String(dirtLevel);
    this.dirtBadgeEl.textContent = `${DIRT_ICONS[dirtLevel]} ${DIRT_STAGE_NAMES[dirtLevel]}`;

    // Bouquet Score, Stage & Pop Animation
    const flowerScore = Math.max(0, Number(stateSnapshot.flowerScore ?? 0));
    const bouquetStage = clamp(Number(stateSnapshot.bouquetStage ?? 0), 0, 5);
    const stageName = extra.bouquetStageName || BOUQUET_STAGE_NAMES[bouquetStage];

    if (distance < 5 && flowerScore === 0 && bouquetStage === 0) {
      this._prevFlowerScore = 0;
      this._prevBouquetStage = 0;
    } else if (flowerScore > this._prevFlowerScore || bouquetStage > this._prevBouquetStage) {
      this._happyUntilMs = Date.now() + 550;
      this._triggerBouquetAnim('is-pop');
    } else if (flowerScore < this._prevFlowerScore) {
      this._triggerBouquetAnim('is-drop');
    }
    this._prevFlowerScore = flowerScore;
    this._prevBouquetStage = bouquetStage;

    this.bouquetBadgeEl.dataset.stage = String(bouquetStage);
    this.bouquetTextEl.textContent = `🌸 ${flowerScore} цв. • ${stageName}`;

    const iconUrl = this._getBouquetIconUrl(bouquetStage);
    if (iconUrl) {
      if (this.bouquetIconImg.getAttribute('src') !== iconUrl) {
        this.bouquetIconImg.src = iconUrl;
      }
      this.bouquetIconImg.classList.remove('ns-hidden');
    } else {
      this.bouquetIconImg.classList.add('ns-hidden');
    }

    // Live Naruto Portrait Expression & Cheek Wipe
    const cheekWiped = Boolean(extra.cheekWiped ?? stateSnapshot.cheekWiped);
    const poseSource = extra.expression || extra.narutoPose || stateSnapshot.animState || 'run';
    const expression = extra.expression
      ? extra.expression
      : mapPoseToPortraitExpression(poseSource, this._happyUntilMs);

    this._renderPortrait({ dirtLevel, expression, cheekWiped });
  }

  showSpeechBubble(opts = {}) {
    return this.speechBubbles.show(opts);
  }

  triggerNarutoTripShout(mudHits) {
    this._triggerMudSplatAnim();
    return this.speechBubbles.triggerNarutoTripShout(mudHits);
  }

  triggerNarutoBeeShout(stingCount) {
    return this.speechBubbles.triggerNarutoBeeShout(stingCount);
  }

  triggerNarutoBananaShout(slipCount) {
    return this.speechBubbles.triggerNarutoBananaShout(slipCount);
  }

  triggerSasukeLine(endingId, step) {
    return this.speechBubbles.triggerSasukeLine(endingId, step);
  }

  showEndingScreen({ endingResult, stateSnapshot, unlockedEndings, allEndingsMeta } = {}) {
    this.hidePauseModal();
    const endingId = typeof endingResult === 'string'
      ? endingResult
      : (endingResult?.id || endingResult?.endingId || stateSnapshot?.endingId);
    this.refreshUnlockedCount(unlockedEndings, endingId);
    this.endingsAlbum.showEndingScreen({
      endingResult,
      stateSnapshot,
      unlockedEndings,
      allEndingsMeta,
    });
  }

  hideEndingScreen() {
    this.endingsAlbum.hideEndingScreen();
  }

  openAlbumModal(opts = {}) {
    this.refreshUnlockedCount(opts.unlockedEndings);
    this.endingsAlbum.openAlbumModal(opts);
  }

  closeAlbumModal() {
    this.endingsAlbum.closeAlbumModal();
  }

  isAlbumModalOpen() {
    return Boolean(
      this.endingsAlbum &&
      this.endingsAlbum.albumOverlay &&
      !this.endingsAlbum.albumOverlay.classList.contains('ns-hidden')
    );
  }

  setMutedState(isMuted) {
    this._isMuted = Boolean(isMuted);
    if (this.muteBtn) {
      this.muteBtn.textContent = this._isMuted ? '🔇' : '🔊';
      this.muteBtn.classList.toggle('is-muted', this._isMuted);
      this.muteBtn.setAttribute('aria-pressed', String(this._isMuted));
    }
    if (this.pauseMuteBtn) {
      this.pauseMuteBtn.textContent = this._isMuted ? '🔇 Без звука' : '🔊 Звук вкл.';
      this.pauseMuteBtn.classList.toggle('is-muted', this._isMuted);
      this.pauseMuteBtn.setAttribute('aria-pressed', String(this._isMuted));
    }
  }

  setVolumeState(volume0to1) {
    let raw = Number(volume0to1);
    if (!Number.isFinite(raw)) raw = 0.85;
    if (raw > 1.001) raw /= 100;
    const safeVol = clamp(raw, 0, 1);
    this._volume = safeVol;
    const pct = Math.round(safeVol * 100);
    if (this.volumeSlider) {
      this.volumeSlider.value = String(pct);
    }
    if (this.volumeValueEl) {
      this.volumeValueEl.textContent = `${pct}%`;
    }
  }

  clearSpeechBubbles() {
    this.speechBubbles.clearAll();
  }

  destroy() {
    window.removeEventListener('keydown', this._onKeyDown);
    this.speechBubbles.clearAll();
    if (this.rootEl && this.rootEl.parentNode) {
      this.rootEl.parentNode.removeChild(this.rootEl);
    }
  }
}
