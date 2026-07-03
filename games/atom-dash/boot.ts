import * as Phaser from "phaser";
import { AW, AH } from "./content";
import { AtomDashScene, type AtomSceneOpts } from "./AtomDashScene";

// Client-only. Boots the Atom Dash game into `parent`.
export function launchAtomDash(parent: HTMLElement, opts: AtomSceneOpts): Phaser.Game {
  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent,
    width: AW,
    height: AH,
    backgroundColor: "#070b14",
    scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_HORIZONTALLY },
    scene: AtomDashScene,
  });
  game.scene.start("AtomDash", opts);
  return game;
}
