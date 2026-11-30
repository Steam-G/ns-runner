import { buildNarutoGrid } from '../sprites/narutoSprites.js';
import { buildSasukeGrid } from '../sprites/sasukeSprites.js';
import { buildPortraitGrid } from '../sprites/portraitRenderer.js';

const ZOOM_LEVELS = [1, 2, 4, 6, 8, 10];

const CHARACTERS = {
  naruto: {
    id: 'naruto',
    size: 64,
    supportsDirt: true,
    supportsBouquet: true,
    supportsCheekWiped: true,
    animations: [
      { id: 'run', label: 'run (бег)', frames: 6 },
      { id: 'idle', label: 'idle (стойка)', frames: 4 },
      { id: 'jump', label: 'jump (прыжок)', frames: 4 },
      { id: 'double_jump', label: 'double_jump (двойной)', frames: 4 },
      { id: 'trip_start', label: 'trip_start (спотыкание)', frames: 4 },
      { id: 'faceplant', label: 'faceplant (лицом в грязь)', frames: 4 },
      { id: 'mud_recover', label: 'mud_recover (встаёт)', frames: 4 },
      { id: 'rock_stumble', label: 'rock_stumble (камень)', frames: 4 },
      { id: 'sheepish', label: 'sheepish (неловко)', frames: 4 },
      { id: 'blush_happy', label: 'blush_happy (счастлив)', frames: 4 },
      { id: 'give_bouquet', label: 'give_bouquet (дарит)', frames: 4 },
    ],
    buildGrid(animId, frameIndex, state) {
      return buildNarutoGrid(animId, frameIndex, state.dirtLevel, state.bouquetStage, {
        cheekWiped: state.cheekWiped,
      });
    },
  },
  sasuke: {
    id: 'sasuke',
    size: 64,
    supportsDirt: false,
    supportsBouquet: true,
    supportsCheekWiped: false,
    animations: [
      { id: 'idle_wait', label: 'idle_wait (ждёт)', frames: 4 },
      { id: 'sigh', label: 'sigh (вздох)', frames: 4 },
      { id: 'take_bouquet', label: 'take_bouquet (берёт букет)', frames: 4 },
      { id: 'hold_hands', label: 'hold_hands (за руки)', frames: 4 },
      { id: 'wipe_cheek', label: 'wipe_cheek (вытирает)', frames: 4 },
      { id: 'kiss_cheek', label: 'kiss_cheek (поцелуй)', frames: 4 },
      { id: 'halt_palm_distant', label: 'halt_palm_distant (стоп)', frames: 4 },
    ],
    buildGrid(animId, frameIndex, state) {
      return buildSasukeGrid(animId, frameIndex, state.bouquetStage);
    },
  },
  portrait: {
    id: 'portrait',
    size: 48,
    supportsDirt: true,
    supportsBouquet: false,
    supportsCheekWiped: true,
    animations: [
      { id: 'normal', label: 'normal (обычный)', frames: 1 },
      { id: 'happy', label: 'happy (радостный)', frames: 1 },
      { id: 'tripping', label: 'tripping (споткнулся)', frames: 1 },
      { id: 'muddy_shock', label: 'muddy_shock (в грязи)', frames: 1 },
      { id: 'blush', label: 'blush (румянец)', frames: 1 },
      { id: 'sheepish', label: 'sheepish (стеснение)', frames: 1 },
    ],
    buildGrid(animId, _frameIndex, state) {
      return buildPortraitGrid({
        dirtLevel: state.dirtLevel,
        expression: animId,
        cheekWiped: state.cheekWiped,
      });
    },
  },
};

const state = {
  charId: 'naruto',
  animId: 'run',
  frameIndex: 0,
  dirtLevel: 0,
  bouquetStage: 0,
  cheekWiped: false,
  zoom: 6,
  fps: 8,
  playing: true,
  showGrid: true,
  bg: 'checker',
  exportScale: 1,
};

const els = {
  tabs: document.getElementById('character-tabs'),
  animList: document.getElementById('anim-list'),
  dirtRow: document.getElementById('dirt-row'),
  dirtRange: document.getElementById('dirt-range'),
  dirtVal: document.getElementById('dirt-val'),
  bouquetRow: document.getElementById('bouquet-row'),
  bouquetRange: document.getElementById('bouquet-range'),
  bouquetVal: document.getElementById('bouquet-val'),
  cheekRow: document.getElementById('cheek-row'),
  cheekWiped: document.getElementById('cheek-wiped'),
  bgPills: document.getElementById('bg-pills'),
  gridToggle: document.getElementById('grid-toggle'),
  zoomBar: document.getElementById('zoom-bar'),
  playBtn: document.getElementById('play-btn'),
  prevFrameBtn: document.getElementById('prev-frame-btn'),
  nextFrameBtn: document.getElementById('next-frame-btn'),
  fpsRange: document.getElementById('fps-range'),
  fpsVal: document.getElementById('fps-val'),
  frameCounter: document.getElementById('frame-counter'),
  stageViewport: document.getElementById('stage-viewport'),
  previewCanvas: document.getElementById('preview-canvas'),
  pixelSwatch: document.getElementById('pixel-swatch'),
  pixelInfo: document.getElementById('pixel-info'),
  frameStrip: document.getElementById('frame-strip'),
  exportScale: document.getElementById('export-scale'),
  exportFrameBtn: document.getElementById('export-frame-btn'),
  exportStripBtn: document.getElementById('export-strip-btn'),
  exportSheetBtn: document.getElementById('export-sheet-btn'),
  poseGallery: document.getElementById('pose-gallery'),
};

let currentGrid = null;
let lastTickTime = 0;
let frameAccumulatorMs = 0;

function getCharConfig() {
  return CHARACTERS[state.charId];
}

function getAnimConfig() {
  const cfg = getCharConfig();
  return cfg.animations.find((a) => a.id === state.animId) || cfg.animations[0];
}

function rgbaToHex(r, g, b, a) {
  const toHex = (n) => n.toString(16).padStart(2, '0');
  if (a === 255) return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
  return `#${toHex(r)}${toHex(g)}${toHex(b)}${toHex(a)}`;
}

function drawGridOntoCanvas(grid, canvas, scale, withPixelGrid = false) {
  const w = grid.width * scale;
  const h = grid.height * scale;
  if (canvas.width !== w) canvas.width = w;
  if (canvas.height !== h) canvas.height = h;

  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, w, h);

  const src = grid.toCanvas(1);
  ctx.drawImage(src, 0, 0, w, h);

  if (withPixelGrid && scale >= 4) {
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = 1; x < grid.width; x++) {
      const px = x * scale + 0.5;
      ctx.moveTo(px, 0);
      ctx.lineTo(px, h);
    }
    for (let y = 1; y < grid.height; y++) {
      const py = y * scale + 0.5;
      ctx.moveTo(0, py);
      ctx.lineTo(w, py);
    }
    ctx.stroke();
    ctx.restore();
  }
}

function renderMainPreview() {
  const cfg = getCharConfig();
  const anim = getAnimConfig();
  state.frameIndex = ((state.frameIndex % anim.frames) + anim.frames) % anim.frames;
  currentGrid = cfg.buildGrid(anim.id, state.frameIndex, state);

  drawGridOntoCanvas(currentGrid, els.previewCanvas, state.zoom, state.showGrid);
  els.frameCounter.textContent = `Кадр ${state.frameIndex + 1} / ${anim.frames}`;

  const thumbs = els.frameStrip.querySelectorAll('.frame-thumb');
  thumbs.forEach((el, idx) => {
    el.classList.toggle('active', idx === state.frameIndex);
  });
}

function renderFrameStrip() {
  const cfg = getCharConfig();
  const anim = getAnimConfig();
  els.frameStrip.innerHTML = '';

  for (let i = 0; i < anim.frames; i++) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'frame-thumb' + (i === state.frameIndex ? ' active' : '');
    btn.dataset.frame = String(i);

    const thumbCanvas = document.createElement('canvas');
    const grid = cfg.buildGrid(anim.id, i, state);
    drawGridOntoCanvas(grid, thumbCanvas, 1, false);
    thumbCanvas.style.width = `${cfg.size}px`;
    thumbCanvas.style.height = `${cfg.size}px`;

    const label = document.createElement('span');
    label.textContent = `#${i + 1}`;

    btn.append(thumbCanvas, label);
    btn.addEventListener('click', () => {
      state.playing = false;
      state.frameIndex = i;
      syncPlaybackControls();
      renderMainPreview();
    });
    els.frameStrip.appendChild(btn);
  }
}

function renderPoseGallery() {
  const cfg = getCharConfig();
  els.poseGallery.innerHTML = '';

  for (const anim of cfg.animations) {
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'pose-card' + (anim.id === state.animId ? ' active' : '');
    card.dataset.anim = anim.id;

    const thumb = document.createElement('canvas');
    const grid = cfg.buildGrid(anim.id, 0, state);
    drawGridOntoCanvas(grid, thumb, 1, false);
    thumb.style.width = '84px';
    thumb.style.height = '84px';

    const title = document.createElement('div');
    title.className = 'pose-card-title';
    title.textContent = anim.id;

    const sub = document.createElement('div');
    sub.className = 'pose-card-sub';
    sub.textContent = `${anim.frames} к.`;

    card.append(thumb, title, sub);
    card.addEventListener('click', () => selectAnimation(anim.id));
    els.poseGallery.appendChild(card);
  }
}

function renderAnimSidebar() {
  const cfg = getCharConfig();
  els.animList.innerHTML = '';

  for (const anim of cfg.animations) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'anim-btn' + (anim.id === state.animId ? ' active' : '');
    btn.dataset.anim = anim.id;

    const nameSpan = document.createElement('span');
    nameSpan.textContent = anim.label;

    const metaSpan = document.createElement('span');
    metaSpan.className = 'anim-meta';
    metaSpan.textContent = `${anim.frames}ф`;

    btn.append(nameSpan, metaSpan);
    btn.addEventListener('click', () => selectAnimation(anim.id));
    els.animList.appendChild(btn);
  }
}

function syncStateControlsVisibility() {
  const cfg = getCharConfig();
  els.dirtRow.classList.toggle('hidden', !cfg.supportsDirt);
  els.bouquetRow.classList.toggle('hidden', !cfg.supportsBouquet);
  els.cheekRow.classList.toggle('hidden', !cfg.supportsCheekWiped);

  els.dirtVal.textContent = String(state.dirtLevel);
  els.bouquetVal.textContent = String(state.bouquetStage);
  els.dirtRange.value = String(state.dirtLevel);
  els.bouquetRange.value = String(state.bouquetStage);
  els.cheekWiped.checked = state.cheekWiped;
}

function syncPlaybackControls() {
  const anim = getAnimConfig();
  const canAnimate = anim.frames > 1;
  els.playBtn.disabled = !canAnimate;
  els.prevFrameBtn.disabled = !canAnimate;
  els.nextFrameBtn.disabled = !canAnimate;
  els.playBtn.textContent = !canAnimate ? 'Статика' : state.playing ? 'Пауза' : 'Пуск';
  els.fpsVal.textContent = String(state.fps);
}

function syncZoomButtons() {
  els.zoomBar.querySelectorAll('button[data-zoom]').forEach((btn) => {
    btn.classList.toggle('active', Number(btn.dataset.zoom) === state.zoom);
  });
}

function selectCharacter(charId) {
  if (!CHARACTERS[charId]) return;
  state.charId = charId;
  state.animId = CHARACTERS[charId].animations[0].id;
  state.frameIndex = 0;
  frameAccumulatorMs = 0;

  els.tabs.querySelectorAll('.tab-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.char === charId);
  });

  syncStateControlsVisibility();
  renderAnimSidebar();
  renderFrameStrip();
  renderPoseGallery();
  syncPlaybackControls();
  renderMainPreview();
}

function selectAnimation(animId) {
  state.animId = animId;
  state.frameIndex = 0;
  frameAccumulatorMs = 0;

  els.animList.querySelectorAll('.anim-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.anim === animId);
  });
  els.poseGallery.querySelectorAll('.pose-card').forEach((card) => {
    card.classList.toggle('active', card.dataset.anim === animId);
  });

  renderFrameStrip();
  syncPlaybackControls();
  renderMainPreview();
}

function refreshAllViews() {
  renderFrameStrip();
  renderPoseGallery();
  renderMainPreview();
}

function setZoom(nextZoom) {
  state.zoom = nextZoom;
  syncZoomButtons();
  renderMainPreview();
}

function downloadCanvasAsPng(canvas, filename) {
  const trigger = (href, revokeAfter) => {
    const link = document.createElement('a');
    link.href = href;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    if (revokeAfter) {
      setTimeout(() => URL.revokeObjectURL(href), 1000);
    }
  };

  if (typeof canvas.toBlob === 'function') {
    canvas.toBlob((blob) => {
      if (blob) {
        trigger(URL.createObjectURL(blob), true);
      } else {
        trigger(canvas.toDataURL('image/png'), false);
      }
    }, 'image/png');
    return;
  }
  trigger(canvas.toDataURL('image/png'), false);
}

function buildStateSuffix() {
  const cfg = getCharConfig();
  const parts = [];
  if (cfg.supportsDirt) parts.push(`d${state.dirtLevel}`);
  if (cfg.supportsBouquet) parts.push(`b${state.bouquetStage}`);
  if (cfg.supportsCheekWiped && state.cheekWiped) parts.push('wiped');
  return parts.length ? `_${parts.join('_')}` : '';
}

function exportCurrentFramePng() {
  const cfg = getCharConfig();
  const anim = getAnimConfig();
  const scale = state.exportScale;
  const grid = cfg.buildGrid(anim.id, state.frameIndex, state);
  const out = grid.toCanvas(scale);
  const filename = `${cfg.id}_${anim.id}_f${state.frameIndex + 1}${buildStateSuffix()}_${scale}x.png`;
  downloadCanvasAsPng(out, filename);
}

function exportAnimationStripPng() {
  const cfg = getCharConfig();
  const anim = getAnimConfig();
  const scale = state.exportScale;
  const cellW = cfg.size * scale;
  const cellH = cfg.size * scale;

  const out = document.createElement('canvas');
  out.width = cellW * anim.frames;
  out.height = cellH;
  const ctx = out.getContext('2d');
  ctx.imageSmoothingEnabled = false;

  for (let i = 0; i < anim.frames; i++) {
    const frameCanvas = cfg.buildGrid(anim.id, i, state).toCanvas(scale);
    ctx.drawImage(frameCanvas, i * cellW, 0);
  }

  const filename = `${cfg.id}_${anim.id}_strip${buildStateSuffix()}_${scale}x.png`;
  downloadCanvasAsPng(out, filename);
}

function exportFullSheetPng() {
  const cfg = getCharConfig();
  const scale = state.exportScale;
  const cellW = cfg.size * scale;
  const cellH = cfg.size * scale;
  const maxCols = Math.max(...cfg.animations.map((a) => a.frames));

  const out = document.createElement('canvas');
  out.width = cellW * maxCols;
  out.height = cellH * cfg.animations.length;
  const ctx = out.getContext('2d');
  ctx.imageSmoothingEnabled = false;

  cfg.animations.forEach((anim, row) => {
    for (let col = 0; col < anim.frames; col++) {
      const frameCanvas = cfg.buildGrid(anim.id, col, state).toCanvas(scale);
      ctx.drawImage(frameCanvas, col * cellW, row * cellH);
    }
  });

  const filename = `${cfg.id}_all_poses${buildStateSuffix()}_${scale}x.png`;
  downloadCanvasAsPng(out, filename);
}

function wireEvents() {
  els.tabs.addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-char]');
    if (btn) selectCharacter(btn.dataset.char);
  });

  els.dirtRange.addEventListener('input', () => {
    state.dirtLevel = Number(els.dirtRange.value);
    els.dirtVal.textContent = String(state.dirtLevel);
    refreshAllViews();
  });

  els.bouquetRange.addEventListener('input', () => {
    state.bouquetStage = Number(els.bouquetRange.value);
    els.bouquetVal.textContent = String(state.bouquetStage);
    refreshAllViews();
  });

  els.cheekWiped.addEventListener('change', () => {
    state.cheekWiped = els.cheekWiped.checked;
    refreshAllViews();
  });

  els.bgPills.addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-bg]');
    if (!btn) return;
    state.bg = btn.dataset.bg;
    els.bgPills.querySelectorAll('.pill-btn').forEach((b) => {
      b.classList.toggle('active', b === btn);
    });
    els.stageViewport.className = `stage-viewport bg-${state.bg}`;
  });

  els.gridToggle.addEventListener('change', () => {
    state.showGrid = els.gridToggle.checked;
    renderMainPreview();
  });

  els.zoomBar.addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-zoom]');
    if (btn) setZoom(Number(btn.dataset.zoom));
  });

  els.stageViewport.addEventListener(
    'wheel',
    (e) => {
      if (!e.ctrlKey && !e.metaKey && e.target !== els.previewCanvas) return;
      e.preventDefault();
      const idx = ZOOM_LEVELS.indexOf(state.zoom);
      const nextIdx = e.deltaY < 0
        ? Math.min(ZOOM_LEVELS.length - 1, idx + 1)
        : Math.max(0, idx - 1);
      if (nextIdx !== idx) setZoom(ZOOM_LEVELS[nextIdx]);
    },
    { passive: false }
  );

  els.playBtn.addEventListener('click', () => {
    const anim = getAnimConfig();
    if (anim.frames <= 1) return;
    state.playing = !state.playing;
    syncPlaybackControls();
  });

  els.prevFrameBtn.addEventListener('click', () => {
    const anim = getAnimConfig();
    if (anim.frames <= 1) return;
    state.playing = false;
    state.frameIndex = (state.frameIndex - 1 + anim.frames) % anim.frames;
    syncPlaybackControls();
    renderMainPreview();
  });

  els.nextFrameBtn.addEventListener('click', () => {
    const anim = getAnimConfig();
    if (anim.frames <= 1) return;
    state.playing = false;
    state.frameIndex = (state.frameIndex + 1) % anim.frames;
    syncPlaybackControls();
    renderMainPreview();
  });

  els.fpsRange.addEventListener('input', () => {
    state.fps = Number(els.fpsRange.value);
    els.fpsVal.textContent = String(state.fps);
  });

  els.exportScale.addEventListener('change', () => {
    state.exportScale = Number(els.exportScale.value) || 1;
  });

  els.exportFrameBtn.addEventListener('click', exportCurrentFramePng);
  els.exportStripBtn.addEventListener('click', exportAnimationStripPng);
  els.exportSheetBtn.addEventListener('click', exportFullSheetPng);

  els.previewCanvas.addEventListener('mousemove', (e) => {
    if (!currentGrid) return;
    const rect = els.previewCanvas.getBoundingClientRect();
    const px = Math.floor(((e.clientX - rect.left) / rect.width) * currentGrid.width);
    const py = Math.floor(((e.clientY - rect.top) / rect.height) * currentGrid.height);
    if (!currentGrid.inBounds(px, py)) return;

    const [r, g, b, a] = currentGrid.getRGBA(px, py);
    if (a === 0) {
      els.pixelSwatch.style.background = 'transparent';
      els.pixelInfo.textContent = `(${px}, ${py}) • прозрачный (alpha 0)`;
    } else {
      const hex = rgbaToHex(r, g, b, a);
      els.pixelSwatch.style.background = `rgba(${r}, ${g}, ${b}, ${a / 255})`;
      els.pixelInfo.textContent = `(${px}, ${py}) • ${hex} • rgba(${r}, ${g}, ${b}, ${a})`;
    }
  });

  els.previewCanvas.addEventListener('mouseleave', () => {
    els.pixelSwatch.style.background = 'transparent';
    els.pixelInfo.textContent = 'Наведите курсор на спрайт для инспекции пикселя';
  });

  window.addEventListener('keydown', (e) => {
    if (e.target && ['INPUT', 'SELECT', 'TEXTAREA'].includes(e.target.tagName)) return;
    const anim = getAnimConfig();
    if (e.code === 'Space') {
      if (anim.frames > 1) {
        e.preventDefault();
        state.playing = !state.playing;
        syncPlaybackControls();
      }
    } else if (e.code === 'ArrowRight') {
      if (anim.frames > 1) {
        e.preventDefault();
        state.playing = false;
        state.frameIndex = (state.frameIndex + 1) % anim.frames;
        syncPlaybackControls();
        renderMainPreview();
      }
    } else if (e.code === 'ArrowLeft') {
      if (anim.frames > 1) {
        e.preventDefault();
        state.playing = false;
        state.frameIndex = (state.frameIndex - 1 + anim.frames) % anim.frames;
        syncPlaybackControls();
        renderMainPreview();
      }
    } else if (e.key === '+' || e.key === '=') {
      const idx = ZOOM_LEVELS.indexOf(state.zoom);
      if (idx < ZOOM_LEVELS.length - 1) setZoom(ZOOM_LEVELS[idx + 1]);
    } else if (e.key === '-') {
      const idx = ZOOM_LEVELS.indexOf(state.zoom);
      if (idx > 0) setZoom(ZOOM_LEVELS[idx - 1]);
    }
  });
}

function tick(now) {
  if (!lastTickTime) lastTickTime = now;
  const dt = Math.min(100, now - lastTickTime);
  lastTickTime = now;

  const anim = getAnimConfig();
  if (state.playing && anim.frames > 1) {
    const frameDurationMs = 1000 / Math.max(1, state.fps);
    frameAccumulatorMs += dt;
    if (frameAccumulatorMs >= frameDurationMs) {
      const steps = Math.floor(frameAccumulatorMs / frameDurationMs);
      frameAccumulatorMs -= steps * frameDurationMs;
      state.frameIndex = (state.frameIndex + steps) % anim.frames;
      renderMainPreview();
    }
  }

  requestAnimationFrame(tick);
}

wireEvents();
selectCharacter('naruto');
requestAnimationFrame(tick);
