import Phaser from "phaser";

export class Projectile extends Phaser.Physics.Arcade.Sprite {
  dmg = 0;
  pierce = 0;
  life = 0;
  kind = "paper";
  homing = false;
  bounce = 0;
  hostile = false;
  slow = 0;
  hit = new Set<number>();

  constructor(scene: Phaser.Scene, x: number, y: number) {
    super(scene, x, y, "weapon_paper_stack");
    this.setDepth(18);
  }

  fire(opts: {
    x: number;
    y: number;
    vx: number;
    vy: number;
    dmg: number;
    pierce: number;
    life: number;
    texture: string;
    scale: number;
    kind: string;
    homing?: boolean;
    bounce?: number;
    hostile?: boolean;
    slow?: number;
  }): void {
    this.kind = opts.kind;
    this.dmg = opts.dmg;
    this.pierce = opts.pierce;
    this.life = opts.life;
    this.homing = !!opts.homing;
    this.bounce = opts.bounce ?? 0;
    this.hostile = !!opts.hostile;
    this.slow = opts.slow ?? 0;
    this.hit = new Set();
    this.setTexture(opts.texture);
    const scale = opts.hostile ? opts.scale * 0.85 : opts.scale * 1.22;
    this.setScale(scale);
    this.clearTint();
    if (opts.hostile) this.setTint(0x5a4a62);
    else this.setTint(0xfff4d6);
    this.setRotation(Math.atan2(opts.vy, opts.vx));
    this.enableBody(true, opts.x, opts.y, true, true);
    this.setActive(true);
    this.setVisible(true);
    const body = this.body as Phaser.Physics.Arcade.Body;
    body.setAllowGravity(false);
    body.setCircle(18, 46, 46);
    body.setVelocity(opts.vx, opts.vy);
  }

  recycle(): void {
    this.disableBody(true, true);
    this.setActive(false);
    this.setVisible(false);
  }
}
