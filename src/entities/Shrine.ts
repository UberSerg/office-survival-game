import Phaser from "phaser";
import { tex } from "../game/assets";
import { shrineKeyFor } from "../game/v4/visualCatalog";
import type { ShrineDef } from "../game/types";

export class Shrine extends Phaser.Physics.Arcade.Sprite {
  def: ShrineDef;
  used = false;
  baseScale = 0.42;
  aura?: Phaser.GameObjects.Arc;

  constructor(scene: Phaser.Scene, x: number, y: number, def: ShrineDef) {
    const v4 = shrineKeyFor(def.id) ?? shrineKeyFor(def.sprite);
    super(scene, x, y, v4 && scene.textures.exists(v4) ? v4 : tex(scene, def.sprite));
    scene.add.existing(this);
    scene.physics.add.existing(this, true);
    this.def = def;
    this.baseScale = 0.42;
    this.setScale(this.baseScale);
    this.setDepth(6 + y * 0.001);
    if (scene.cameras.main.visible) {
      this.aura = scene.add.circle(x, y + 8, 38, 0xc9a227, 0.12).setDepth(5);
    }
  }

  tickIdle(now: number): void {
    if (this.used) return;
    const pulse = 1 + Math.sin(now * 3) * 0.04;
    this.setScale(this.baseScale * pulse);
    this.aura?.setScale(1 + Math.sin(now * 2.2) * 0.12);
    this.aura?.setAlpha(0.1 + Math.sin(now * 2.2) * 0.06);
  }

  markUsed(): void {
    this.used = true;
    this.setAlpha(0.35);
    this.setTint(0x666666);
    this.setScale(this.baseScale * 0.92);
    this.aura?.setVisible(false);
  }
}
