import Phaser from "phaser";
import { tex } from "../game/assets";
import { pickupKeyFor } from "../game/v4/visualCatalog";
import type { PickupKind } from "../game/types";

export class Pickup extends Phaser.Physics.Arcade.Sprite {
  kind: PickupKind = "xp";
  value = 1;
  baseScale = 0.32;
  pulseT = Math.random() * 6;

  constructor(scene: Phaser.Scene, x: number, y: number) {
    super(scene, x, y, "pickup_xp_gem");
    this.setDepth(8);
  }

  spawn(x: number, y: number, kind: PickupKind, value: number): void {
    this.kind = kind;
    this.value = value;
    this.pulseT = Math.random() * 6;
    const v4 = pickupKeyFor(kind, value);
    const key = this.scene.textures.exists(v4)
      ? v4
      : tex(
          this.scene,
          kind === "xp"
            ? "pickup_xp_gem"
            : kind === "paperclip"
              ? "pickup_paperclip_currency"
              : kind === "heal"
                ? "pickup_coffee_heal"
                : kind === "magnet"
                  ? "pickup_magnet"
                  : "pickup_cookie",
        );
    this.setTexture(key);
    this.baseScale = kind === "xp" ? 0.34 : 0.3;
    this.setScale(this.baseScale);
    this.clearTint();
    if (kind === "xp") this.setTint(0xb8f0ff);
    this.enableBody(true, x, y, true, true);
    this.setActive(true);
    this.setVisible(true);
    const body = this.body as Phaser.Physics.Arcade.Body;
    const srcR = 12 / this.baseScale;
    body.setCircle(srcR, this.width / 2 - srcR, this.height / 2 - srcR);
    body.setVelocity(0, 0);
  }

  tickFloat(now: number): void {
    const body = this.body as Phaser.Physics.Arcade.Body;
    const pulling = body && Math.hypot(body.velocity.x, body.velocity.y) > 12;
    const pulse = Math.sin(now * (pulling ? 10 : 4) + this.pulseT);
    this.setScale(this.baseScale * (1 + pulse * (this.kind === "xp" ? 0.12 : 0.07)));
    this.setAngle(this.kind === "paperclip" ? now * 40 : pulling ? 0 : pulse * 6);
    this.setDepth(8 + this.y * 0.001);
  }

  recycle(): void {
    this.disableBody(true, true);
    this.setActive(false);
    this.setVisible(false);
  }
}
