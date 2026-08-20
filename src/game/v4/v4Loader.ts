import type Phaser from "phaser";
import {
  ENV_FILES,
  PICKUP_FILES,
  SHRINE_FILES,
  V4_ACTORS,
  VFX_SHEETS,
  frameKey,
  framePath,
  idleAnim,
  idleKey,
  walkAnim,
} from "./visualCatalog";

export function preloadV4(scene: Phaser.Scene): void {
  for (const actor of V4_ACTORS) {
    for (let i = 0; i < actor.frames; i++) {
      scene.load.image(frameKey(actor.actor, i), framePath(actor.category, actor.actor, i));
    }
  }
  for (const name of PICKUP_FILES) scene.load.image(`v4_${name}`, `assets/v4/pickups/${name}.png`);
  for (const name of ENV_FILES) scene.load.image(`v4_${name}`, `assets/v4/environment/${name}.png`);
  for (const name of SHRINE_FILES) scene.load.image(`v4_${name}`, `assets/v4/shrines/${name}.png`);
  for (const sheet of VFX_SHEETS) {
    scene.load.spritesheet(sheet.key, `assets/v4/vfx/${sheet.file}`, {
      frameWidth: sheet.frameWidth,
      frameHeight: sheet.frameHeight,
    });
  }
}

export function registerV4Animations(scene: Phaser.Scene): void {
  for (const actor of V4_ACTORS) {
    const walk = walkAnim(actor.actor);
    const idle = idleAnim(actor.actor);
    if (!scene.anims.exists(walk)) {
      scene.anims.create({
        key: walk,
        frames: Array.from({ length: actor.frames }, (_, i) => ({ key: frameKey(actor.actor, i) })),
        frameRate: actor.fps,
        repeat: -1,
      });
    }
    if (!scene.anims.exists(idle)) {
      const idleFrames =
        actor.category === "heroes" && actor.frames > 1
          ? [{ key: frameKey(actor.actor, 0) }, { key: frameKey(actor.actor, 1) }]
          : [{ key: idleKey(actor.actor) }];
      scene.anims.create({
        key: idle,
        frames: idleFrames,
        frameRate: Math.max(3, Math.round(actor.fps * 0.45)),
        repeat: -1,
      });
    }
  }
  for (const sheet of VFX_SHEETS) {
    if (scene.anims.exists(sheet.key)) continue;
    const tex = scene.textures.get(sheet.key);
    const names = tex.getFrameNames();
    const count = Math.max(1, Math.min(sheet.frameCount, names.length || sheet.frameCount));
    scene.anims.create({
      key: sheet.key,
      frames: scene.anims.generateFrameNumbers(sheet.key, { start: 0, end: count - 1 }),
      frameRate: sheet.fps,
      repeat: 0,
    });
  }
}
