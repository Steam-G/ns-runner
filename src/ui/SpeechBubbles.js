/**
 * Manga / JRPG Speech Bubbles for Naruto & Sasuke.
 * Supports energetic jagged shout bubbles for Naruto's mud faceplants
 * and cool dark-indigo / warm romantic bubbles for Sasuke by the lake.
 */

export const NARUTO_TRIP_SHOUTS = [
  '«Даттебайо!! Опять корень!»',
  '«Тьфу, грязища — Даттебайо!!»',
  '«Главное — букет цел, Даттебайо!!»',
  '«Прямо носом в лужу... Даттебайо!!»',
];

export const NARUTO_BEE_SHOUTS = [
  '«Ай-яй-яй, пчела!! Даттебайо!»',
  '«Жалится, зараза — Даттебайо!!»',
  '«Ой, сердитая пчёлка у цветка — Даттебайо!!»',
  '«Ай, ужалила! Ноги сами несут — Даттебайо!!»',
];

export const NARUTO_BANANA_SHOUTS = [
  '«Уо-о-о, банановая кожура!! Даттебайо!»',
  '«Скользко на банане — Даттебайо!!»',
  '«Кто бросил банановую кожуру?! Букет держу!!»',
  '«Качусь на банане — тормозов нет, Даттебайо!!»',
];

const SASUKE_ENDING_LINES = {
  kiss_clean: {
    sigh: { text: '«...Наруто.»', style: 'warm' },
    main: { text: '«...Спасибо, Наруто. Красивый букет.»', style: 'warm' },
    followup: { text: '«Усуратонкачи... Не вертись, иди ближе.»', style: 'warm' },
  },
  mud_knight: {
    sigh: { text: '«Усуратонкачи...»', style: 'sigh' },
    main: { text: '«Усуратонкачи... Весь в грязи, а цветы сберёг? Иди сюда...»', style: 'warm' },
    followup: { text: '«Замри на секунду... Вот тут на щеке чисто.»', style: 'warm' },
  },
  hold_hands: {
    sigh: { text: '«Усуратонкачи...»', style: 'sigh' },
    main: { text: '«Усуратонкачи... Запыхался ведь. Дай руку.»', style: 'warm' },
    followup: { text: '«Пойдём к воде, пока солнце не село.»', style: 'warm' },
  },
  dry_distant: {
    sigh: { text: '«Усуратонкачи...»', style: 'sigh' },
    main: { text: '«Усуратонкачи... Ближе на три шага не подходи.»', style: 'sigh' },
    followup: { text: '«Сначала в озере умойся, грязевой монстр.»', style: 'sigh' },
  },
  empty_handed: {
    sigh: { text: '«Усуратонкачи...»', style: 'sigh' },
    main: { text: '«Усуратонкачи... Порастерял всё по дороге? Ладно уж, иди сюда.»', style: 'sigh' },
    followup: { text: '«В следующий раз смотри под ноги, дурень.»', style: 'warm' },
  },
};

function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

function normalizeStyle(rawStyle, speaker) {
  const s = String(rawStyle || '').toLowerCase();
  if (s === 'shout' || s === 'exclaim' || s === 'angry' || s === 'mud') {
    return 'shout';
  }
  if (s === 'warm' || s === 'love' || s === 'romantic' || s === 'tender' || s === 'happy') {
    return 'warm';
  }
  if (s === 'sigh' || s === 'dry' || s === 'tired' || s === 'cool') {
    return 'sigh';
  }
  return speaker === 'sasuke' ? 'sigh' : 'shout';
}

export class SpeechBubbles {
  constructor(rootEl) {
    this.layer = document.createElement('div');
    this.layer.className = 'ns-bubbles-layer';
    this.layer.dataset.testid = 'speech-bubbles-layer';
    rootEl.appendChild(this.layer);

    this._activeBySpeaker = new Map();
    this._tripCounter = 0;
    this._beeCounter = 0;
    this._bananaCounter = 0;
  }

  /**
   * Renders a manga/JRPG speech bubble anchored in viewport percentage coordinates.
   */
  show(opts = {}) {
    const rawSpeaker = String(opts.speaker || opts.character || 'naruto').toLowerCase();
    const speaker = rawSpeaker === 'sasuke' ? 'sasuke' : 'naruto';
    const style = normalizeStyle(opts.style || opts.mood, speaker);

    const defaultText = speaker === 'sasuke'
      ? '«Усуратонкачи...»'
      : '«Даттебайо!!»';
    const text = String(opts.text || opts.line || opts.message || defaultText);

    const defaultX = speaker === 'sasuke' ? 61 : 33;
    const defaultY = speaker === 'sasuke' ? 28 : 38;

    let rawX = typeof opts.xPercent === 'number' ? opts.xPercent : defaultX;
    let rawY = typeof opts.yPercent === 'number' ? opts.yPercent : defaultY;

    // Gracefully accept normalized 0..1 coordinates if passed instead of 0..100
    if (rawX > 0 && rawX <= 1 && rawY > 0 && rawY <= 1) {
      rawX *= 100;
      rawY *= 100;
    }

    const xPercent = clamp(rawX, 16, 84);
    const yPercent = clamp(rawY, 18, 76);
    const durationMs = typeof opts.durationMs === 'number' ? opts.durationMs : 2600;

    this.clearSpeaker(speaker);

    const bubble = document.createElement('div');
    bubble.className = `ns-speech-bubble ns-speech-bubble--${style} speech-bubble`;
    bubble.dataset.testid = 'speech-bubble';
    bubble.dataset.speaker = speaker;
    bubble.dataset.style = style;
    bubble.style.left = `${xPercent}%`;
    bubble.style.top = `${yPercent}%`;

    const speakerBadge = document.createElement('div');
    speakerBadge.className = 'ns-bubble-speaker';
    if (speaker === 'sasuke') {
      speakerBadge.textContent = style === 'warm' ? '🌸 Саске' : '💨 Саске';
    } else {
      speakerBadge.textContent = '🍥 Наруто';
    }

    const textEl = document.createElement('div');
    textEl.className = 'ns-bubble-text';
    textEl.textContent = text;

    bubble.appendChild(speakerBadge);
    bubble.appendChild(textEl);
    this.layer.appendChild(bubble);

    const record = { el: bubble, hideTimer: null, removeTimer: null };
    if (Number.isFinite(durationMs) && durationMs > 0) {
      const safeDuration = Math.max(700, durationMs);
      record.hideTimer = setTimeout(() => {
        bubble.classList.add('is-leaving');
        record.removeTimer = setTimeout(() => {
          if (bubble.parentNode) {
            bubble.parentNode.removeChild(bubble);
          }
          if (this._activeBySpeaker.get(speaker) === record) {
            this._activeBySpeaker.delete(speaker);
          }
        }, 230);
      }, safeDuration);
    }

    this._activeBySpeaker.set(speaker, record);
    return bubble;
  }

  /**
   * Convenience helper: triggers Naruto's energetic "Dattebayo!" shout on root/mud fall.
   */
  triggerNarutoTripShout(mudHits) {
    const idx = (typeof mudHits === 'number' && mudHits > 0)
      ? (mudHits - 1) % NARUTO_TRIP_SHOUTS.length
      : (this._tripCounter++ % NARUTO_TRIP_SHOUTS.length);
    const line = NARUTO_TRIP_SHOUTS[idx];
    return this.show({
      speaker: 'naruto',
      text: line,
      xPercent: 33,
      yPercent: 39,
      style: 'shout',
      durationMs: 2600,
    });
  }

  /**
   * Convenience helper: triggers Naruto's comic shout when stung by an angry bee.
   */
  triggerNarutoBeeShout(stingCount) {
    const idx = (typeof stingCount === 'number' && stingCount > 0)
      ? (stingCount - 1) % NARUTO_BEE_SHOUTS.length
      : (this._beeCounter++ % NARUTO_BEE_SHOUTS.length);
    const line = NARUTO_BEE_SHOUTS[idx];
    return this.show({
      speaker: 'naruto',
      text: line,
      xPercent: 34,
      yPercent: 37,
      style: 'shout',
      durationMs: 2400,
    });
  }

  /**
   * Convenience helper: triggers Naruto's comic shout when slipping on a banana peel.
   */
  triggerNarutoBananaShout(slipCount) {
    const idx = (typeof slipCount === 'number' && slipCount > 0)
      ? (slipCount - 1) % NARUTO_BANANA_SHOUTS.length
      : (this._bananaCounter++ % NARUTO_BANANA_SHOUTS.length);
    const line = NARUTO_BANANA_SHOUTS[idx];
    return this.show({
      speaker: 'naruto',
      text: line,
      xPercent: 34,
      yPercent: 38,
      style: 'shout',
      durationMs: 2400,
    });
  }

  /**
   * Convenience helper: triggers Sasuke's Russian line for any of the 5 endings.
   */
  triggerSasukeLine(endingId = 'hold_hands', step) {
    if (step && typeof step === 'object') {
      return this.show({
        speaker: 'sasuke',
        xPercent: 61,
        yPercent: 28,
        durationMs: 3400,
        ...step,
      });
    }

    const pack = SASUKE_ENDING_LINES[endingId] || SASUKE_ENDING_LINES.hold_hands;
    let chosen = pack.main;

    if (step === 'sigh' || step === 'intro') {
      chosen = pack.sigh;
    } else if (step === 1 || step === 2 || step === 'followup' || step === 'second') {
      chosen = pack.followup;
    }

    return this.show({
      speaker: 'sasuke',
      text: chosen.text,
      style: chosen.style,
      xPercent: 61,
      yPercent: 28,
      durationMs: 3500,
    });
  }

  clearSpeaker(speaker) {
    const existing = this._activeBySpeaker.get(speaker);
    if (!existing) return;
    if (existing.hideTimer) clearTimeout(existing.hideTimer);
    if (existing.removeTimer) clearTimeout(existing.removeTimer);
    if (existing.el && existing.el.parentNode) {
      existing.el.parentNode.removeChild(existing.el);
    }
    this._activeBySpeaker.delete(speaker);
  }

  clearAll() {
    for (const speaker of Array.from(this._activeBySpeaker.keys())) {
      this.clearSpeaker(speaker);
    }
  }
}
