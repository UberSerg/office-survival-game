import Phaser from "phaser";
import { DEBUG_CONFIG } from "../game/debugConfig";
import { VFX_SHEETS, type VfxSheet } from "../game/v4/visualCatalog";
import { ObjectPool } from "./ObjectPool";

const BY_KEY = new Map(VFX_SHEETS.map((s) => [s.key, s]));

export type VfxKind = (typeof VFX_SHEETS)[number]["key"];

export class VfxSystem {
  private pool?: ObjectPool<Phaser.GameObjects.Sprite>;
  private scene?: Phaser.Scene;
  private live = 0;
  private maxLive = 28;

  bind(scene: Phaser.Scene): void {
    this.scene = scene;
    this.live = 0;
    this.pool = new ObjectPool(
      () => scene.add.sprite(-80, -80, VFX_SHEETS[0].key).setVisible(false).setDepth(22),
      (s) => {
        s.anims.stop();
        s.setVisible(false).setActive(false);
      },
      28,
    );
  }

  unbind(): void {
    this.pool = undefined;
    this.scene = undefined;
    this.live = 0;
  }

  play(kind: string, x: number, y: number, scale = 0.55): void {
    if (!this.scene || !this.pool) return;
    if (DEBUG_CONFIG.fxQuality === "off") return;
    if (DEBUG_CONFIG.fxQuality === "low" && this.live > 10) return;
    if (this.live >= this.maxLive) return;
    const sheet = BY_KEY.get(kind) as VfxSheet | undefined;
    if (!sheet || !this.scene.textures.exists(sheet.key)) return;
    const spr = this.pool.acquire();
    if (!spr) return;
    this.live += 1;
    spr.setTexture(sheet.key, 0);
    spr.setPosition(x, y);
    spr.setScale(scale);
    spr.setVisible(true).setActive(true).setAlpha(1).setDepth(22);
    const anim = sheet.key;
    const finish = (): void => {
      this.live = Math.max(0, this.live - 1);
      this.pool?.release(spr);
    };
    if (this.scene.anims.exists(anim)) {
      spr.once(Phaser.Animations.Events.ANIMATION_COMPLETE, finish);
      spr.play(anim);
    } else {
      this.scene.tweens.add({
        targets: spr,
        alpha: 0,
        scale: scale * 1.25,
        duration: sheet.lifeMs,
        onComplete: finish,
      });
    }
  }

  hitForKind(projKind: string, x: number, y: number): void {
    if (projKind === "paper" || projKind === "card" || projKind === "complaint") this.play("vfx_paper_impact", x, y, 0.5);
    else if (projKind === "staple") this.play("vfx_stapler_burst", x, y, 0.48);
    else if (projKind === "shot") this.play("vfx_laser_hit", x, y, 0.5);
    else if (projKind === "blast" || projKind === "pizza") this.play("vfx_small_explosion", x, y, 0.55);
    else if (projKind === "key") this.play("vfx_muzzle_flash", x, y, 0.45);
    else this.play("vfx_paper_impact", x, y, 0.42);
  }
}

export const vfx = new VfxSystem();
