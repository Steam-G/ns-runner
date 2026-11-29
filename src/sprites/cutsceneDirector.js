/**
 * 5-Ending Cutscene Animation Director (`cutscene.createDirector`)
 * Choreographs Naruto & Sasuke by the Mirror Lake across all 5 endings:
 *   1. 'kiss_clean'   — Bouquet handoff -> Sasuke accepts -> leans in & kisses Naruto's cheek -> hearts & blush!
 *   2. 'mud_knight'   — Secret! Muddy dirtLevel=3 Naruto presents spotless stage-5 bouquet -> Sasuke sighs
 *                       ('usuratonkachi') -> takes bouquet -> wipes mud off Naruto's cheek (cheekWiped=true)
 *                       -> kisses that clean spot -> hearts!
 *   3. 'hold_hands'   — Bouquet handoff -> Sasuke gentle sigh ('usuratonkachi') -> steps in & clasps hand -> heart!
 *   4. 'dry_distant'  — Sasuke holds muddy Naruto back at ~2.8 units distance ('halt_palm_distant'),
 *                       dry nod & tired 'usuratonkachi' from afar while Naruto drips mud!
 *   5. 'empty_handed' — Naruto scratches head ('sheepish') -> Sasuke sighs ('usuratonkachi') -> steps close
 *                       & takes Naruto's hand anyway!
 */

function clamp01(t) {
  return Math.max(0, Math.min(1, t));
}

function easeOutCubic(t) {
  const u = 1 - clamp01(t);
  return 1 - u * u * u;
}

function easeInOutQuad(t) {
  const x = clamp01(t);
  return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function buildScenario(endingId, bouquetStage) {
  const hasFlowers = (bouquetStage || 0) > 0;

  switch (endingId) {
    case 'kiss_clean':
      return {
        duration: 6.4,
        cues: [
          {
            id: 'give',
            time: 1.35,
            sfxEvent: 'bouquet_give',
            particleEvent: { type: 'petals', count: 14 },
          },
          {
            id: 'thanks_speech',
            time: 1.75,
            speechEvent: {
              speaker: 'sasuke',
              text: '«...Спасибо, Наруто. Красивый букет.»',
              style: 'warm',
              endingId: 'kiss_clean',
              step: 0,
            },
          },
          {
            id: 'kiss',
            time: 3.35,
            sfxEvent: 'kiss',
            particleEvent: { type: 'hearts', count: 18 },
          },
          {
            id: 'naruto_joy',
            time: 4.55,
            sfxEvent: 'heart',
            speechEvent: {
              speaker: 'naruto',
              text: '«Хе-хе, я знал, что тебе понравится, даттебайо!»',
              style: 'warm',
              endingId: 'kiss_clean',
              step: 1,
            },
            particleEvent: { type: 'sparkles', count: 14 },
          },
        ],
        sample(t) {
          if (t < 1.35) {
            const p = easeOutCubic(t / 1.35);
            return {
              narutoPose: p < 0.72 ? 'run' : 'give_bouquet',
              narutoFrame: Math.floor(t * 9) % 6,
              narutoOffsetX: lerp(-2.3, -0.62, p),
              sasukePose: 'idle_wait',
              sasukeFrame: Math.floor(t * 3) % 4,
              sasukeOffsetX: 0.80,
              bouquetOnSasuke: false,
              cheekWiped: false,
              cameraZoom: lerp(1.0, 1.18, p),
            };
          }
          if (t < 2.85) {
            const p = easeInOutQuad((t - 1.35) / 1.5);
            return {
              narutoPose: 'idle',
              narutoFrame: Math.floor(t * 3) % 4,
              narutoOffsetX: lerp(-0.62, -0.52, p),
              sasukePose: 'take_bouquet',
              sasukeFrame: Math.floor(t * 4) % 4,
              sasukeOffsetX: lerp(0.80, 0.62, p),
              bouquetOnSasuke: true,
              cheekWiped: false,
              cameraZoom: lerp(1.18, 1.28, p),
            };
          }
          if (t < 4.5) {
            const p = easeOutCubic((t - 2.85) / 0.65);
            return {
              narutoPose: t >= 3.25 ? 'blush_happy' : 'idle',
              narutoFrame: Math.floor(t * 4) % 4,
              narutoOffsetX: lerp(-0.52, -0.44, p),
              sasukePose: 'kiss_cheek',
              sasukeFrame: Math.floor(t * 3) % 4,
              sasukeOffsetX: lerp(0.62, 0.22, p),
              bouquetOnSasuke: true,
              cheekWiped: false,
              cameraZoom: lerp(1.28, 1.40, easeInOutQuad((t - 2.85) / 1.65)),
            };
          }
          const p = easeInOutQuad((t - 4.5) / 1.9);
          return {
            narutoPose: 'blush_happy',
            narutoFrame: Math.floor(t * 4) % 4,
            narutoOffsetX: -0.44,
            sasukePose: 'hold_hands',
            sasukeFrame: Math.floor(t * 3) % 4,
            sasukeOffsetX: lerp(0.22, 0.30, p),
            bouquetOnSasuke: true,
            cheekWiped: false,
            cameraZoom: lerp(1.40, 1.36, p),
          };
        },
      };

    case 'mud_knight':
      return {
        duration: 7.4,
        cues: [
          {
            id: 'sigh',
            time: 1.25,
            voiceEvent: { character: 'sasuke', lineType: 'usuratonkachi' },
            speechEvent: {
              speaker: 'sasuke',
              text: '«Усуратонкачи... Весь в грязи, а цветы сберёг? Иди сюда...»',
              style: 'sigh',
              endingId: 'mud_knight',
              step: 0,
            },
          },
          {
            id: 'accept_bouquet',
            time: 2.55,
            sfxEvent: 'bouquet_give',
            particleEvent: { type: 'sparkles', count: 12 },
          },
          {
            id: 'wipe',
            time: 4.15,
            sfxEvent: 'wipe_cheek',
          },
          {
            id: 'kiss_clean_spot',
            time: 5.35,
            sfxEvent: 'kiss',
            particleEvent: { type: 'hearts', count: 20 },
          },
          {
            id: 'mud_knight_happy',
            time: 6.35,
            sfxEvent: 'heart',
            voiceEvent: { character: 'naruto', lineType: 'dattebayo' },
            speechEvent: {
              speaker: 'naruto',
              text: '«Главное — букет ни капли не испачкал, даттебайо!!»',
              style: 'warm',
              endingId: 'mud_knight',
              step: 1,
            },
          },
        ],
        sample(t) {
          if (t < 1.2) {
            const p = easeOutCubic(t / 1.2);
            return {
              narutoPose: p < 0.7 ? 'run' : 'give_bouquet',
              narutoFrame: Math.floor(t * 9) % 6,
              narutoOffsetX: lerp(-2.35, -0.68, p),
              sasukePose: 'idle_wait',
              sasukeFrame: Math.floor(t * 3) % 4,
              sasukeOffsetX: 0.84,
              bouquetOnSasuke: false,
              cheekWiped: false,
              cameraZoom: lerp(1.0, 1.15, p),
            };
          }
          if (t < 2.5) {
            return {
              narutoPose: 'give_bouquet',
              narutoFrame: Math.floor(t * 3) % 4,
              narutoOffsetX: -0.68,
              sasukePose: 'sigh',
              sasukeFrame: Math.floor(t * 3) % 4,
              sasukeOffsetX: 0.84,
              bouquetOnSasuke: false,
              cheekWiped: false,
              cameraZoom: lerp(1.15, 1.22, easeInOutQuad((t - 1.2) / 1.3)),
            };
          }
          if (t < 3.7) {
            const p = easeInOutQuad((t - 2.5) / 1.2);
            return {
              narutoPose: 'idle',
              narutoFrame: Math.floor(t * 3) % 4,
              narutoOffsetX: lerp(-0.68, -0.52, p),
              sasukePose: 'take_bouquet',
              sasukeFrame: Math.floor(t * 4) % 4,
              sasukeOffsetX: lerp(0.84, 0.62, p),
              bouquetOnSasuke: true,
              cheekWiped: false,
              cameraZoom: lerp(1.22, 1.30, p),
            };
          }
          if (t < 5.1) {
            const p = easeOutCubic((t - 3.7) / 0.6);
            return {
              narutoPose: t >= 4.2 ? 'blush_happy' : 'idle',
              narutoFrame: Math.floor(t * 4) % 4,
              narutoOffsetX: lerp(-0.52, -0.45, p),
              sasukePose: 'wipe_cheek',
              sasukeFrame: Math.floor(t * 5) % 4,
              sasukeOffsetX: lerp(0.62, 0.28, p),
              bouquetOnSasuke: true,
              cheekWiped: t >= 4.15,
              cameraZoom: lerp(1.30, 1.38, easeInOutQuad((t - 3.7) / 1.4)),
            };
          }
          if (t < 6.4) {
            const p = easeOutCubic((t - 5.1) / 0.5);
            return {
              narutoPose: 'blush_happy',
              narutoFrame: Math.floor(t * 4) % 4,
              narutoOffsetX: -0.45,
              sasukePose: 'kiss_cheek',
              sasukeFrame: Math.floor(t * 3) % 4,
              sasukeOffsetX: lerp(0.28, 0.20, p),
              bouquetOnSasuke: true,
              cheekWiped: true,
              cameraZoom: lerp(1.38, 1.42, p),
            };
          }
          const p = easeInOutQuad((t - 6.4) / 1.0);
          return {
            narutoPose: 'blush_happy',
            narutoFrame: Math.floor(t * 4) % 4,
            narutoOffsetX: -0.45,
            sasukePose: 'hold_hands',
            sasukeFrame: Math.floor(t * 3) % 4,
            sasukeOffsetX: lerp(0.20, 0.30, p),
            bouquetOnSasuke: true,
            cheekWiped: true,
            cameraZoom: 1.40,
          };
        },
      };

    case 'hold_hands':
      return {
        duration: 6.0,
        cues: [
          {
            id: 'handoff',
            time: 1.35,
            sfxEvent: 'bouquet_give',
            particleEvent: { type: 'petals', count: 8 },
          },
          {
            id: 'sigh',
            time: 2.55,
            voiceEvent: { character: 'sasuke', lineType: 'usuratonkachi' },
            speechEvent: {
              speaker: 'sasuke',
              text: '«Усуратонкачи... Запыхался ведь. Дай руку.»',
              style: 'warm',
              endingId: 'hold_hands',
              step: 0,
            },
          },
          {
            id: 'clasp',
            time: 3.85,
            sfxEvent: 'hand_hold',
            particleEvent: { type: 'hearts', count: 12 },
          },
        ],
        sample(t) {
          if (t < 1.3) {
            const p = easeOutCubic(t / 1.3);
            return {
              narutoPose: p < 0.72 ? 'run' : 'give_bouquet',
              narutoFrame: Math.floor(t * 9) % 6,
              narutoOffsetX: lerp(-2.3, -0.64, p),
              sasukePose: 'idle_wait',
              sasukeFrame: Math.floor(t * 3) % 4,
              sasukeOffsetX: 0.80,
              bouquetOnSasuke: false,
              cheekWiped: false,
              cameraZoom: lerp(1.0, 1.16, p),
            };
          }
          if (t < 2.5) {
            const p = easeInOutQuad((t - 1.3) / 1.2);
            return {
              narutoPose: 'idle',
              narutoFrame: Math.floor(t * 3) % 4,
              narutoOffsetX: lerp(-0.64, -0.55, p),
              sasukePose: 'take_bouquet',
              sasukeFrame: Math.floor(t * 4) % 4,
              sasukeOffsetX: lerp(0.80, 0.68, p),
              bouquetOnSasuke: hasFlowers,
              cheekWiped: false,
              cameraZoom: lerp(1.16, 1.24, p),
            };
          }
          if (t < 3.65) {
            return {
              narutoPose: 'idle',
              narutoFrame: Math.floor(t * 3) % 4,
              narutoOffsetX: -0.55,
              sasukePose: 'sigh',
              sasukeFrame: Math.floor(t * 3) % 4,
              sasukeOffsetX: 0.68,
              bouquetOnSasuke: hasFlowers,
              cheekWiped: false,
              cameraZoom: lerp(1.24, 1.28, easeInOutQuad((t - 2.5) / 1.15)),
            };
          }
          const p = easeOutCubic((t - 3.65) / 0.75);
          return {
            narutoPose: 'blush_happy',
            narutoFrame: Math.floor(t * 4) % 4,
            narutoOffsetX: lerp(-0.55, -0.45, p),
            sasukePose: 'hold_hands',
            sasukeFrame: Math.floor(t * 3) % 4,
            sasukeOffsetX: lerp(0.68, 0.28, p),
            bouquetOnSasuke: hasFlowers,
            cheekWiped: false,
            cameraZoom: lerp(1.28, 1.35, p),
          };
        },
      };

    case 'dry_distant':
      return {
        duration: 5.8,
        cues: [
          {
            id: 'halt',
            time: 1.2,
            sfxEvent: 'mud_splat',
            voiceEvent: { character: 'sasuke', lineType: 'usuratonkachi' },
            speechEvent: {
              speaker: 'sasuke',
              text: '«Усуратонкачи... Ближе на три шага не подходи.»',
              style: 'sigh',
              endingId: 'dry_distant',
              step: 0,
            },
            particleEvent: { type: 'mud_drip', count: 8 },
          },
          {
            id: 'dry_nod',
            time: 3.45,
            voiceEvent: { character: 'sasuke', lineType: 'hmph_dry' },
            speechEvent: {
              speaker: 'naruto',
              text: '«Эй, я же к тебе спешил, даттебайо!..»',
              style: 'shout',
              endingId: 'dry_distant',
              step: 1,
            },
          },
        ],
        sample(t) {
          if (t < 1.15) {
            const p = easeOutCubic(t / 1.15);
            // Sasuke holds muddy Naruto at ~2.80 units distance (-1.45 to +1.35)!
            return {
              narutoPose: 'run',
              narutoFrame: Math.floor(t * 9) % 6,
              narutoOffsetX: lerp(-2.6, -1.45, p),
              sasukePose: 'halt_palm_distant',
              sasukeFrame: Math.floor(t * 3) % 4,
              sasukeOffsetX: 1.35,
              bouquetOnSasuke: false,
              cheekWiped: false,
              cameraZoom: lerp(1.0, 1.10, p),
            };
          }
          if (t < 2.6) {
            return {
              narutoPose: 'mud_recover',
              narutoFrame: Math.floor(t * 5) % 4,
              narutoOffsetX: -1.45,
              sasukePose: 'halt_palm_distant',
              sasukeFrame: Math.floor(t * 3) % 4,
              sasukeOffsetX: 1.35,
              bouquetOnSasuke: false,
              cheekWiped: false,
              cameraZoom: 1.12,
            };
          }
          return {
            narutoPose: 'sheepish',
            narutoFrame: Math.floor(t * 3) % 4,
            narutoOffsetX: -1.45,
            sasukePose: t < 4.3 ? 'halt_palm_distant' : 'idle_wait',
            sasukeFrame: Math.floor(t * 3) % 4,
            sasukeOffsetX: 1.35,
            bouquetOnSasuke: false,
            cheekWiped: false,
            cameraZoom: 1.12,
          };
        },
      };

    case 'empty_handed':
    default:
      return {
        duration: 6.0,
        cues: [
          {
            id: 'sheepish_laugh',
            time: 1.25,
            voiceEvent: { character: 'naruto', lineType: 'dattebayo' },
          },
          {
            id: 'sigh',
            time: 1.85,
            voiceEvent: { character: 'sasuke', lineType: 'usuratonkachi' },
            speechEvent: {
              speaker: 'sasuke',
              text: '«Усуратонкачи... Порастерял всё по дороге? Ладно уж, иди сюда.»',
              style: 'sigh',
              endingId: 'empty_handed',
              step: 0,
            },
          },
          {
            id: 'take_hand_anyway',
            time: 3.45,
            sfxEvent: 'hand_hold',
            particleEvent: { type: 'hearts', count: 10 },
          },
        ],
        sample(t) {
          if (t < 1.25) {
            const p = easeOutCubic(t / 1.25);
            return {
              narutoPose: p < 0.72 ? 'run' : 'sheepish',
              narutoFrame: Math.floor(t * 9) % 6,
              narutoOffsetX: lerp(-2.3, -0.66, p),
              sasukePose: 'idle_wait',
              sasukeFrame: Math.floor(t * 3) % 4,
              sasukeOffsetX: 0.80,
              bouquetOnSasuke: false,
              cheekWiped: false,
              cameraZoom: lerp(1.0, 1.16, p),
            };
          }
          if (t < 3.15) {
            return {
              narutoPose: 'sheepish',
              narutoFrame: Math.floor(t * 3) % 4,
              narutoOffsetX: -0.66,
              sasukePose: t >= 1.7 ? 'sigh' : 'idle_wait',
              sasukeFrame: Math.floor(t * 3) % 4,
              sasukeOffsetX: 0.80,
              bouquetOnSasuke: false,
              cheekWiped: false,
              cameraZoom: lerp(1.16, 1.25, easeInOutQuad((t - 1.25) / 1.9)),
            };
          }
          const p = easeOutCubic((t - 3.15) / 0.8);
          return {
            narutoPose: t >= 3.45 ? 'blush_happy' : 'sheepish',
            narutoFrame: Math.floor(t * 4) % 4,
            narutoOffsetX: lerp(-0.66, -0.45, p),
            sasukePose: 'hold_hands',
            sasukeFrame: Math.floor(t * 3) % 4,
            sasukeOffsetX: lerp(0.80, 0.28, p),
            bouquetOnSasuke: false,
            cheekWiped: false,
            cameraZoom: lerp(1.25, 1.34, p),
          };
        },
      };
  }
}

export function createCutsceneController() {
  return {
    createDirector({ endingId = 'hold_hands', dirtLevel = 0, bouquetStage = 0 } = {}) {
      const scenario = buildScenario(endingId, bouquetStage, dirtLevel);
      const fired = new Set();

      return {
        duration: scenario.duration,

        reset() {
          fired.clear();
        },

        update(elapsedSec = 0) {
          const t = Math.max(0, Number(elapsedSec) || 0);
          const clampedT = Math.min(scenario.duration, t);
          const frameState = scenario.sample(clampedT);

          let speechEvent = null;
          let sfxEvent = null;
          let voiceEvent = null;
          let particleEvent = null;

          for (const cue of scenario.cues) {
            if (t >= cue.time && !fired.has(cue.id)) {
              fired.add(cue.id);
              if (cue.speechEvent) speechEvent = cue.speechEvent;
              if (cue.sfxEvent) sfxEvent = cue.sfxEvent;
              if (cue.voiceEvent) voiceEvent = cue.voiceEvent;
              if (cue.particleEvent) particleEvent = cue.particleEvent;
            }
          }

          return {
            ...frameState,
            speechEvent,
            sfxEvent,
            voiceEvent,
            particleEvent,
            completed: t >= scenario.duration,
          };
        },
      };
    },
  };
}
