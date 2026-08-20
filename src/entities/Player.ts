import Phaser from "phaser";
import { PLAYER_RADIUS, WORLD_HEIGHT, WORLD_WIDTH } from "../game/constants";
import { clamp } from "../utils/math";
import { run } from "../systems/RunState";

export class Player extends Phaser.Physics.Arcade.Sprite {
  iframes = 0;
  moving = false;
  facing = 0;

  constructor(scene: Phaser.Scene, x: number, y: number, texture: string) {
    super(scene, x, y, texture);
    scene.add.existing(this);
    scene.physics.add.existing(this);
    this.setDepth(20);
    this.setScale(0.55);
    this.setCircle(40, 24, 24);
    const body = this.body as Phaser.Physics.Arcade.Body;
    body.setCollideWorldBounds(true);
    body.setMaxVelocity(420, 420);
    body.setDrag(0, 0);
  }

  updateMove(ax: number, ay: number, dt: number): void {
    const body = this.body as Phaser.Physics.Arcade.Body;
    const l = Math.hypot(ax, ay);
    let dx = 0;
    let dy = 0;
    if (l > 0.05) {
      dx = ax / l;
      dy = ay / l;
      this.facing = Math.atan2(dy, dx);
      this.moving = true;
    } else {
      this.moving = false;
    }
    const speed = run.stats.moveSpeed;
    body.setVelocity(dx * speed, dy * speed);
    this.x = clamp(this.x, PLAYER_RADIUS, WORLD_WIDTH - PLAYER_RADIUS);
    this.y = clamp(this.y, PLAYER_RADIUS, WORLD_HEIGHT - PLAYER_RADIUS);
    if (this.iframes > 0) {
      this.iframes -= dt;
      this.setAlpha(Math.floor(this.scene.time.now / 80) % 2 ? 0.45 : 1);
    } else {
      this.setAlpha(1);
    }
  }

  updatePlayer(cursors: Phaser.Types.Input.Keyboard.CursorKeys, wasd: Record<string, Phaser.Input.Keyboard.Key>, dt: number): void {
    let dx = 0;
    let dy = 0;
    if (cursors.left.isDown || wasd.A.isDown) dx -= 1;
    if (cursors.right.isDown || wasd.D.isDown) dx += 1;
    if (cursors.up.isDown || wasd.W.isDown) dy -= 1;
    if (cursors.down.isDown || wasd.S.isDown) dy += 1;
    this.updateMove(dx, dy, dt);
  }

  hurt(amount: number): boolean {
    if (this.iframes > 0) return false;
    const reduced = Math.max(1, amount - run.stats.armor);
    run.stats.hp -= reduced;
    this.iframes = 0.67;
    return run.stats.hp <= 0;
  }
}
