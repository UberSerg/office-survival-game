import type Phaser from "phaser";
import {
  actorForEntity,
  actorVisual,
  idleAnim,
  idleKey,
  shrineKeyFor,
  walkAnim,
  type ActorVisual,
} from "./visualCatalog";

export interface ResolvedVisual {
  actor: string;
  spriteKey: string;
  iconKey: string;
  idle: string;
  walk: string;
  renderScale: number;
  shadowScale: number;
  depthOffset: number;
  def: ActorVisual;
}

export function resolveVisual(id: string): ResolvedVisual | undefined {
  const actor = actorForEntity(id);
  if (!actor) return undefined;
  const def = actorVisual(actor);
  if (!def) return undefined;
  const spriteKey = idleKey(actor);
  return {
    actor,
    spriteKey,
    iconKey: spriteKey,
    idle: idleAnim(actor),
    walk: walkAnim(actor),
    renderScale: def.renderScale,
    shadowScale: def.shadowScale,
    depthOffset: def.depthOffset,
    def,
  };
}

export function v4Tex(scene: Phaser.Scene, id: string): string | undefined {
  const vis = resolveVisual(id);
  if (vis && scene.textures.exists(vis.spriteKey)) return vis.spriteKey;
  const shrine = shrineKeyFor(id);
  if (shrine && scene.textures.exists(shrine)) return shrine;
  return undefined;
}

export function playMoveAnim(sprite: Phaser.GameObjects.Sprite, actor: string, moving: boolean): void {
  const key = moving ? walkAnim(actor) : idleAnim(actor);
  if (!sprite.scene.anims.exists(key)) return;
  if (sprite.anims.currentAnim?.key === key && sprite.anims.isPlaying) return;
  sprite.play(key, true);
}

/** Keep on-screen size fixed — V4 frames are cropped to different pixel sizes. */
export function stabilizeDisplay(sprite: Phaser.GameObjects.Sprite, worldSize: number): void {
  if (worldSize <= 0) return;
  const flip = sprite.flipX;
  sprite.setDisplaySize(worldSize, worldSize);
  sprite.setFlipX(flip);
}

export function lockPhysicsCircle(sprite: Phaser.Physics.Arcade.Sprite, worldRadius: number): void {
  const body = sprite.body as Phaser.Physics.Arcade.Body | null;
  if (!body || worldRadius <= 0) return;
  const sx = Math.abs(sprite.scaleX) || 1;
  const srcR = worldRadius / sx;
  body.setCircle(srcR, sprite.width / 2 - srcR, sprite.height / 2 - srcR);
}

/** Bob via origin so Arcade body / camera follow stay still. */
export function applyActorBob(sprite: Phaser.GameObjects.Sprite, now: number, moving: boolean): void {
  const bob = moving ? Math.sin(now * 10) * 0.01 : Math.sin(now * 4) * 0.005;
  sprite.setOrigin(0.5, 0.52 + bob);
}
