import Phaser from "phaser";
import { PLAYER_RADIUS, WORLD_HEIGHT, WORLD_WIDTH } from "../game/constants";
import { applyActorBob, lockPhysicsCircle, playMoveAnim, resolveVisual, stabilizeDisplay } from "../game/v4/visualResolver";
import { clamp } from "../utils/math";
import { run } from "../systems/RunState";
import { tex } from "../game/assets";

export class Player extends Phaser.Physics.Arcade.Sprite {
  iframes = 0;
  moving = false;
  facing = 0;
  visualActor = "";
  baseScale = 0.46;
  visualSize = 120;
  shadow?: Phaser.GameObjects.Ellipse;

  constructor(scene: Phaser.Scene, x: number, y: number, heroId: string) {
    const vis = resolveVisual(heroId);
    super(scene, x, y, vis?.spriteKey ?? tex(scene, heroId));
    scene.add.existing(this);
    scene.physics.add.existing(this);
    this.visualActor = vis?.actor ?? "";
    this.baseScale = vis?.renderScale ?? 0.46;
    this.visualSize = Math.max(this.width, this.height) * this.baseScale;
    this.setDepth(20);
    stabilizeDisplay(this, this.visualSize);
    this.lockBody();
    const body = this.body as Phaser.Physics.Arcade.Body;
    body.setCollideWorldBounds(true);
    body.setMaxVelocity(420, 420);
    body.setDrag(0, 0);
    body.setAllowRotation(false);
    if (scene.cameras.main.visible) {
      this.shadow = scene.add.ellipse(x, y + 28, 54 * (vis?.shadowScale ?? 0.9), 18, 0x000000, 0.28).setDepth(9);
    }
    this.on(Phaser.Animations.Events.ANIMATION_UPDATE, () => this.stabilize());
    if (this.visualActor) playMoveAnim(this, this.visualActor, false);
    this.stabilize();
  }

  private stabilize(): void {
    stabilizeDisplay(this, this.visualSize);
    this.lockBody();
  }

  private lockBody(): void {
    lockPhysicsCircle(this, PLAYER_RADIUS);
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
    this.setDepth(20 + this.y * 0.01);
    if (dx < -0.05) this.setFlipX(true);
    else if (dx > 0.05) this.setFlipX(false);
    if (this.visualActor) playMoveAnim(this, this.visualActor, this.moving);
    applyActorBob(this, this.scene.time.now / 1000, this.moving);
    this.shadow?.setPosition(this.x, this.y + this.displayHeight * 0.38);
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
    this.setTint(0xffffff);
    this.scene.time.delayedCall(70, () => this.clearTint());
    return run.stats.hp <= 0;
  }
}
