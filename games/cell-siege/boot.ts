import * as Phaser from "phaser";
import { GAME_W, GAME_H } from "./content";
import { CellSiegeScene, type SceneOpts } from "./CellSiegeScene";

// Client-only. Boots a Phaser game into `parent` for the given level.
export function launchCellSiege(parent: HTMLElement, opts: SceneOpts): Phaser.Game {
  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent,
    width: GAME_W,
    height: GAME_H,
    backgroundColor: "#070b14",
    scale: {
      mode: Phaser.Scale.FIT,
      autoCenter: Phaser.Scale.CENTER_HORIZONTALLY,
    },
    scene: CellSiegeScene,
  });
  game.scene.start("CellSiege", opts);
  return game;
}
