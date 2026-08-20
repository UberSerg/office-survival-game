import Phaser from "phaser";
import type { Enemy } from "../entities/Enemy";
import type { Player } from "../entities/Player";
import { artifacts } from "./ArtifactSystem";
import type { BattleContext } from "./BattleContext";
import { run } from "./RunState";

export class CollisionSystem {
  tickPlayerHits(player: Player, enemies: Phaser.Physics.Arcade.Group, onHit: (dmg: number, source: string) => boolean): void {
    const list = enemies.getChildren() as Enemy[];
    for (const en of list) {
      if (!en.active) continue;
      if (Phaser.Math.Distance.Between(player.x, player.y, en.x, en.y) < en.radius + 20) {
        if (en.defId === "enemy_budget_vampire") {
          run.pickupPenaltyUntil = 6;
          run.recomputeFromTomes();
        }
        onHit(en.contactDamage, en.isBoss ? `boss:${en.bossId || en.defId}` : en.defId);
        return;
      }
    }
  }

  tickGround(ctx: BattleContext, dt: number): void {
    for (let i = ctx.groundFx.length - 1; i >= 0; i--) {
      const g = ctx.groundFx[i];
      g.life -= dt;
      g.tick -= dt;
      if (g.kind !== "blast" && g.tick <= 0) {
        g.tick = 0.35;
        for (const obj of ctx.enemies.getChildren()) {
          const en = obj as Enemy;
          if (!en.active) continue;
          if (Phaser.Math.Distance.Between(g.x, g.y, en.x, en.y) < g.r + en.radius) {
            ctx.damageEnemy(en, g.dmg * (artifacts.has("artifact_toxic_mug") && g.kind === "puddle" ? 1.45 : 1));
            if (g.kind === "puddle") en.slowUntil = ctx.now + 0.4;
          }
        }
      }
      if (g.life <= 0) ctx.groundFx.splice(i, 1);
    }
  }
}
