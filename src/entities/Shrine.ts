import Phaser from "phaser";
import { tex } from "../game/assets";
import type { ShrineDef } from "../game/types";

export class Shrine extends Phaser.Physics.Arcade.Sprite {
  def: ShrineDef;
  used = false;

  constructor(scene: Phaser.Scene, x: number, y: number, def: ShrineDef) {
    super(scene, x, y, tex(scene, def.sprite));
    scene.add.existing(this);
    scene.physics.add.existing(this, true);
    this.def = def;
    this.setScale(0.55);
    this.setDepth(6);
  }

  markUsed(): void {
    this.used = true;
    this.setAlpha(0.35);
    this.setTint(0x666666);
  }
}
