import Phaser from "phaser";
import { tex } from "../game/assets";
import type { CompanionDef } from "../game/types";

export class Companion extends Phaser.GameObjects.Sprite {
  def!: CompanionDef;
  level = 1;
  timer = 0.4;
  dashT = 0;
  tx = 0;
  ty = 0;
  orbitAng = 0;

  constructor(scene: Phaser.Scene, x: number, y: number, def: CompanionDef, level: number) {
    super(scene, x, y, tex(scene, def.sprite));
    scene.add.existing(this);
    this.def = def;
    this.level = level;
    this.setScale(0.34);
    this.setDepth(19);
  }
}
