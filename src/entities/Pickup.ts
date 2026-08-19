import Phaser from "phaser";
import { tex } from "../game/assets";
import type { PickupKind } from "../game/types";

export class Pickup extends Phaser.Physics.Arcade.Sprite {
  kind: PickupKind = "xp";
  value = 1;

  constructor(scene: Phaser.Scene, x: number, y: number) {
    super(scene, x, y, "pickup_xp_gem");
    this.setDepth(8);
  }

  spawn(x: number, y: number, kind: PickupKind, value: number): void {
    this.kind = kind;
    this.value = value;
    const key =
      kind === "xp"
        ? "pickup_xp_gem"
        : kind === "paperclip"
          ? "pickup_paperclip_currency"
          : kind === "heal"
            ? "pickup_coffee_heal"
            : kind === "magnet"
              ? "pickup_magnet"
              : "pickup_cookie";
    this.setTexture(tex(this.scene, key));
    this.setScale(kind === "xp" ? 0.22 : 0.28);
    this.enableBody(true, x, y, true, true);
    this.setActive(true);
    this.setVisible(true);
    const body = this.body as Phaser.Physics.Arcade.Body;
    body.setCircle(24, 40, 40);
    body.setVelocity(0, 0);
  }

  recycle(): void {
    this.disableBody(true, true);
    this.setActive(false);
    this.setVisible(false);
  }
}
