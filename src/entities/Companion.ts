import Phaser from "phaser";
import { tex } from "../game/assets";
import { applyActorBob, playMoveAnim, resolveVisual, stabilizeDisplay } from "../game/v4/visualResolver";
import type { CompanionDef } from "../game/types";

export class Companion extends Phaser.GameObjects.Sprite {
  def!: CompanionDef;
  level = 1;
  timer = 0.4;
  dashT = 0;
  tx = 0;
  ty = 0;
  orbitAng = 0;
  visualActor = "";
  baseScale = 0.38;
  visualSize = 80;
  shadow?: Phaser.GameObjects.Ellipse;
  lastX = 0;
  lastY = 0;

  constructor(scene: Phaser.Scene, x: number, y: number, def: CompanionDef, level: number) {
    const vis = resolveVisual(def.id) ?? resolveVisual(def.sprite);
    super(scene, x, y, vis?.spriteKey ?? tex(scene, def.sprite));
    scene.add.existing(this);
    this.def = def;
    this.level = level;
    this.visualActor = vis?.actor ?? "";
    this.baseScale = vis?.renderScale ?? 0.4;
    this.visualSize = Math.max(this.width, this.height) * this.baseScale;
    stabilizeDisplay(this, this.visualSize);
    this.setDepth(19);
    this.lastX = x;
    this.lastY = y;
    this.on(Phaser.Animations.Events.ANIMATION_UPDATE, () => stabilizeDisplay(this, this.visualSize));
    if (scene.cameras.main.visible) {
      this.shadow = scene.add.ellipse(x, y + 16, 28 * (vis?.shadowScale ?? 0.65), 10, 0x000000, 0.22).setDepth(9);
    }
    if (this.visualActor) playMoveAnim(this, this.visualActor, true);
  }

  tickVisual(now: number): void {
    const moving = Math.hypot(this.x - this.lastX, this.y - this.lastY) > 0.4;
    this.setFlipX(this.x < this.lastX - 0.15);
    this.lastX = this.x;
    this.lastY = this.y;
    this.setDepth(19 + this.y * 0.01);
    if (this.visualActor) playMoveAnim(this, this.visualActor, moving);
    if (this.def.behavior === "pigeon_smoke") {
      this.setOrigin(0.5, 0.52 + Math.sin(now * 8) * 0.02);
    } else {
      this.setAngle(this.def.behavior === "roomba" ? Math.sin(now * 6) * 4 : 0);
      applyActorBob(this, now, moving);
    }
    stabilizeDisplay(this, this.visualSize);
    this.shadow?.setPosition(this.x, this.y + this.displayHeight * 0.38);
  }

  destroy(fromScene?: boolean): void {
    this.shadow?.destroy();
    super.destroy(fromScene);
  }
}
