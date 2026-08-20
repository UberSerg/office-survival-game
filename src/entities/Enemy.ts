import Phaser from "phaser";
import { tex } from "../game/assets";
import { frameKey } from "../game/v4/visualCatalog";
import { applyActorBob, lockPhysicsCircle, playMoveAnim, resolveVisual, stabilizeDisplay } from "../game/v4/visualResolver";
import type { EnemyBehavior, EnemyDef } from "../game/types";

function tintForRole(role: EnemyBehavior): number {
  if (role === "sprinter") return 0xffb089;
  if (role === "tank" || role === "splitter") return 0xb8c4d4;
  if (role === "ranged") return 0x9fd4ff;
  if (role === "area_denier") return 0xd2a8ff;
  if (role === "charger") return 0xff8a6a;
  if (role === "buffer") return 0xa8e6a1;
  if (role === "burrower") return 0xc4a574;
  if (role === "shield") return 0x8ecae6;
  if (role === "shrine_hunter") return 0xf5c16c;
  return 0xffffff;
}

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
  role: EnemyBehavior = "chaser";
  chargeState = 0;
  chargeT = 0;
  chargeVx = 0;
  chargeVy = 0;
  zoneCd = 0;
  summonCd = 0;
  noSplit = false;
  shield = false;
  knockResist = false;
  burrowT = 0;
  isBoss = false;
  bossId = "";
  cost = 1;
  roleTint = 0xffffff;
  visualActor = "";
  baseScale = 0.36;
  visualSize = 90;
  shadow?: Phaser.GameObjects.Ellipse;

  constructor(scene: Phaser.Scene, x: number, y: number) {
    super(scene, x, y, "enemy_headset_manager");
    this.setDepth(12);
    this.on(Phaser.Animations.Events.ANIMATION_UPDATE, () => this.stabilize());
    if (scene.cameras.main.visible) {
      this.shadow = scene.add.ellipse(x, y + 16, 36, 12, 0x000000, 0.22).setDepth(9).setVisible(false);
    }
  }

  spawn(x: number, y: number, def: EnemyDef, hpMul: number, spdMul: number, dmgMul: number, elite: boolean): void {
    this.defId = def.id;
    const vis = resolveVisual(def.id) ?? resolveVisual(def.sprite);
    this.visualActor = vis?.actor ?? "";
    const big = def.behavior === "tank" || def.behavior === "elite" || def.behavior === "splitter" || def.behavior === "shield";
    this.baseScale = vis?.renderScale ?? (big ? 0.42 : 0.32);
    this.setTexture(vis && this.scene.textures.exists(vis.spriteKey) ? vis.spriteKey : tex(this.scene, def.sprite));
    this.setPosition(x, y);
    this.setActive(true);
    this.setVisible(true);
    this.setAlpha(1);
    this.setScale(this.baseScale);
    this.visualSize = Math.max(this.width, this.height) * this.baseScale;
    stabilizeDisplay(this, this.visualSize);
    if (this.visualActor) playMoveAnim(this, this.visualActor, true);
    this.radius = def.radius;
    this.hp = def.hp * hpMul * (elite ? 2.2 : 1);
    this.maxHp = this.hp;
    this.moveSpeed = def.speed * spdMul * (elite ? 0.9 : 1);
    this.contactDamage = def.damage * dmgMul * (elite ? 1.4 : 1);
    this.xp = Math.round(def.xp * (elite ? 3 : 1));
    this.paperclips = def.paperclips + (elite ? 4 : 0);
    this.erratic = def.behavior === "erratic" || def.behavior === "sprinter" ? (def.behavior === "erratic" ? 1 : 0.35) : 0;
    this.role = def.behavior;
    this.ranged = def.behavior === "ranged";
    this.shootCd = 0.6 + Math.random() * 0.8;
    this.elite = elite || def.behavior === "elite" || def.behavior === "shield";
    this.hitFlash = 0;
    this.slowUntil = 0;
    this.dotDps = 0;
    this.dotUntil = 0;
    this.hitCd = {};
    this.uid = Math.random() * 1e9;
    this.chargeState = 0;
    this.chargeT = 1.4 + Math.random();
    this.zoneCd = 1.5 + Math.random() * 2;
    this.summonCd = 4 + Math.random() * 3;
    this.noSplit = false;
    this.shield = def.behavior === "shield" || def.id === "enemy_security_clone";
    this.knockResist = def.id === "enemy_corporate_mime" || Boolean(def.tags?.includes("knockback-resist"));
    this.burrowT = def.behavior === "burrower" ? 0.95 : 0;
    this.isBoss = false;
    this.bossId = "";
    this.cost = def.cost ?? 1;
    this.roleTint = tintForRole(def.behavior);
    if (def.behavior === "burrower") {
      this.setVisible(false);
      this.shadow?.setVisible(false);
    }
    this.enableBody(true, x, y, true, true);
    if (!this.body) this.scene.physics.add.existing(this);
    const body = this.body as Phaser.Physics.Arcade.Body;
    lockPhysicsCircle(this, this.radius);
    body.setImmovable(false);
    this.applyRoleTint();
    if (this.shadow) {
      this.shadow.setVisible(this.scene.cameras.main.visible);
      this.shadow.setScale(vis?.shadowScale ?? 0.8);
      this.shadow.setPosition(x, y + this.displayHeight * 0.38);
    }
  }

  private stabilize(): void {
    if (!this.active) return;
    stabilizeDisplay(this, this.visualSize);
    if (this.body) lockPhysicsCircle(this, this.radius);
  }

  tickVisual(now: number, moving: boolean): void {
    this.setDepth(12 + this.y * 0.01);
    this.shadow?.setPosition(this.x, this.y + this.displayHeight * 0.38);
    if (this.visualActor && !this.isBoss) playMoveAnim(this, this.visualActor, moving);
    if (this.role === "charger" && this.chargeState === 1) {
      this.setDisplaySize(this.visualSize * 1.12, this.visualSize * 0.86);
    } else {
      stabilizeDisplay(this, this.visualSize);
      applyActorBob(this, now, moving);
    }
    const body = this.body as Phaser.Physics.Arcade.Body;
    if (body) {
      lockPhysicsCircle(this, this.radius);
      this.setFlipX(body.velocity.x < -8);
    }
    if (this.role === "buffer" && this.hitFlash <= 0 && this.visible) this.setAlpha(0.75 + Math.sin(now * 6) * 0.2);
  }

  setBossPose(pose: 0 | 1 | 2): void {
    if (!this.visualActor) return;
    this.anims.stop();
    const key = frameKey(this.visualActor, pose);
    if (this.scene.textures.exists(key)) this.setTexture(key);
  }

  applyRoleTint(): void {
    this.setTint(this.elite ? 0xffcc66 : this.roleTint);
  }

  recycle(): void {
    this.anims.stop();
    this.disableBody(true, true);
    this.setActive(false);
    this.setVisible(false);
    this.shadow?.setVisible(false);
    this.isBoss = false;
    this.visualActor = "";
  }

  applyDot(dps: number, duration: number, now: number): void {
    this.dotDps = Math.max(this.dotDps, dps);
    this.dotUntil = now + duration;
  }
}
