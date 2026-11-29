import { createNarutoController } from './narutoSprites.js';
import { createSasukeController } from './sasukeSprites.js';
import { createBouquetController } from './bouquetSprites.js';
import { createWorldItemsController } from './worldItemsSprites.js';
import { createPortraitController } from './portraitRenderer.js';
import { createCutsceneController } from './cutsceneDirector.js';

/**
 * Create the complete HD-2D pixel-art Sprite Atlas & Cutscene Director for
 * "Наруто и Саске: Путь к Сердцу".
 *
 * Returns `{ naruto, sasuke, bouquet, worldItems, portrait, cutscene }`.
 */
export function createSpriteAtlas() {
  const naruto = createNarutoController();
  const sasuke = createSasukeController();
  const bouquet = createBouquetController();
  const worldItems = createWorldItemsController();
  const portrait = createPortraitController();
  const cutscene = createCutsceneController();

  return {
    naruto,
    sasuke,
    bouquet,
    worldItems,
    portrait,
    cutscene,
  };
}

export default createSpriteAtlas;
