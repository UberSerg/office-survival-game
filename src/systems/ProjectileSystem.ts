import Phaser from "phaser";
import { WORLD_HEIGHT, WORLD_WIDTH } from "../game/constants";
import type { Enemy } from "../entities/Enemy";
import type { Projectile } from "../entities/Projectile";
import type { BattleContext } from "./BattleContext";
import type { WeaponSystem } from "./WeaponSystem";
import { vfx } from "./VfxSystem";

export class ProjectileSystem {
  update(ctx: BattleContext, dt: number, weapons: WeaponSystem): void {
    const list = ctx.projectiles.getChildren() as Projectile[];
    for (const p of list) {
      if (!p.active) continue;
      p.life -= dt;
      if (p.life <= 0) {
        ctx.releaseProjectile(p);
        continue;
      }
      if (p.homing && !p.hostile) {
        const t = ctx.nearestEnemies(1)[0];
        if (t) {
          const body = p.body as Phaser.Physics.Arcade.Body;
          const spd = body.velocity.length() || 360;
          const ang = Math.atan2(t.y - p.y, t.x - p.x);
          body.setVelocity(Math.cos(ang) * spd, Math.sin(ang) * spd);
          p.setRotation(ang);
        }
      }

      if (p.hostile) {
        if (Phaser.Math.Distance.Between(p.x, p.y, ctx.player.x, ctx.player.y) < 26) {
          ctx.hurtPlayer(p.dmg, `proj:${p.kind}`);
          ctx.releaseProjectile(p);
        }
        continue;
      }

      if (p.bounce > 0) {
        const body = p.body as Phaser.Physics.Arcade.Body;
        if (p.x < 24 || p.x > WORLD_WIDTH - 24) {
          body.setVelocityX(-body.velocity.x);
          p.x = Phaser.Math.Clamp(p.x, 28, WORLD_WIDTH - 28);
        }
        if (p.y < 24 || p.y > WORLD_HEIGHT - 24) {
          body.setVelocityY(-body.velocity.y);
          p.y = Phaser.Math.Clamp(p.y, 28, WORLD_HEIGHT - 28);
        }
        p.setRotation(Math.atan2(body.velocity.y, body.velocity.x));
      }

      for (const obj of ctx.enemies.getChildren()) {
        const en = obj as Enemy;
        if (!en.active || p.hit.has(en.uid)) continue;
        if (Phaser.Math.Distance.Between(p.x, p.y, en.x, en.y) > en.radius + 14) continue;
        p.hit.add(en.uid);
        ctx.damageEnemy(en, p.dmg, p.x, p.y);
        if (ctx.phaser.cameras.main.visible) vfx.hitForKind(p.kind, en.x, en.y);
        if (p.slow > 0) en.slowUntil = Math.max(en.slowUntil, ctx.now + p.slow);
        if (p.kind === "paper" || p.kind === "complaint") weapons.onPaperHit(ctx, p.x, p.y, p.dmg);
        if (p.bounce > 0) {
          p.bounce -= 1;
          const next = (ctx.enemies.getChildren() as Enemy[])
            .filter((e) => e.active && !p.hit.has(e.uid))
            .sort((a, b) => {
              const da = Phaser.Math.Distance.Squared(a.x, a.y, p.x, p.y);
              const db = Phaser.Math.Distance.Squared(b.x, b.y, p.x, p.y);
              return da - db;
            })[0];
          const body = p.body as Phaser.Physics.Arcade.Body;
          const spd = body.velocity.length() || 300;
          if (next) {
            const ang = Math.atan2(next.y - p.y, next.x - p.x);
            body.setVelocity(Math.cos(ang) * spd, Math.sin(ang) * spd);
            p.setRotation(ang);
          } else {
            body.setVelocity(-body.velocity.x, -body.velocity.y);
          }
          if (p.bounce <= 0 && p.pierce < 0) {
            ctx.releaseProjectile(p);
            break;
          }
          continue;
        }
        p.pierce -= 1;
        if (p.pierce < 0) {
          ctx.releaseProjectile(p);
          break;
        }
      }
    }
  }
}
