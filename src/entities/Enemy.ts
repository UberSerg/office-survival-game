import Phaser from "phaser";
import type { EnemyDef } from "../game/types";

export class Enemy extends Phaser.Physics.Arcade.Sprite {
  defId = "";
  hp = 0;
  maxHp = 0;
  moveSpeed = 0;
  contactDamage = 0;
  xp = 0;
  paperclips = 0;
  radius = 16;
  erratic = 0;
  elite = false;
  hitFlash = 0;
  slowUntil = 0;
  dotDps = 0;
  dotUntil = 0;
  hitCd: Record<string, number> = {};
  uid = 0;
  ranged = false;
  shootCd = 0;

  constructor(scene: Phaser.Scene, x: number, y: number) {
    super(scene, x, y, "enemy_headset_manager");
    this.setDepth(12);
  }

  spawn(x: number, y: number, def: EnemyDef, hpMul: number, spdMul: number, dmgMul: number, elite: boolean): void {
    this.defId = def.id;
    this.setTexture(def.sprite);
    this.setPosition(x, y);
    this.setActive(true);
    this.setVisible(true);
    this.setScale(def.behavior === "tank" || def.behavior === "elite" || def.behavior === "ranged" ? 0.5 : 0.38);
    this.radius = def.radius;
    this.hp = def.hp * hpMul * (elite ? 2.2 : 1);
    this.maxHp = this.hp;
    this.moveSpeed = def.speed * spdMul * (elite ? 0.9 : 1);
    this.contactDamage = def.damage * dmgMul * (elite ? 1.4 : 1);
    this.xp = Math.round(def.xp * (elite ? 3 : 1));
    this.paperclips = def.paperclips + (elite ? 4 : 0);
    this.erratic = def.behavior === "erratic" ? 1 : 0;
    this.ranged = def.behavior === "ranged";
    this.shootCd = 0.6 + Math.random() * 0.8;
    this.elite = elite || def.behavior === "elite";
    this.hitFlash = 0;
    this.slowUntil = 0;
    this.dotDps = 0;
    this.dotUntil = 0;
    this.hitCd = {};
    this.uid = Math.random() * 1e9;
    this.enableBody(true, x, y, true, true);
    if (!this.body) this.scene.physics.add.existing(this);
    const body = this.body as Phaser.Physics.Arcade.Body;
    body.setCircle(36, 28, 28);
    body.setImmovable(false);
    this.setTint(elite ? 0xffcc66 : 0xffffff);
  }

  recycle(): void {
    this.disableBody(true, true);
    this.setActive(false);
    this.setVisible(false);
  }

  applyDot(dps: number, duration: number, now: number): void {
    this.dotDps = Math.max(this.dotDps, dps);
    this.dotUntil = now + duration;
  }
}
