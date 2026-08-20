import type { UpgradeCard } from "../game/types";
import { Pickup } from "../entities/Pickup";
import { WORLD_HEIGHT, WORLD_WIDTH } from "../game/constants";
import { dist } from "../utils/math";
import type { BattleContext } from "./BattleContext";
import type { DangerZoneSystem } from "./DangerZoneSystem";
import { run } from "./RunState";
import type { AutotestPolicy } from "./AutotestSession";
import type { ShrineSystem } from "./ShrineSystem";

export class BotController {
  wantsShrine = false;
  private shrineCd = 0;
  private strafe = 1;
  private flipT = 3;

  pickUpgrade(cards: UpgradeCard[], policy: AutotestPolicy): UpgradeCard {
    if (!cards.length) throw new Error("empty upgrade cards");
    if (policy === "owned") {
      const owned = cards.find((c) => /Улучшение|ур\. [2-9]|Фолиант · ур|Приспешник · ур/.test(c.levelLabel));
      if (owned) return owned;
    }
    return cards[Math.floor(Math.random() * cards.length)];
  }

  steer(ctx: BattleContext, dt: number, danger: DangerZoneSystem, shrines: ShrineSystem): void {
    this.shrineCd = Math.max(0, this.shrineCd - dt);
    this.flipT -= dt;
    if (this.flipT <= 0) {
      this.strafe *= -1;
      this.flipT = 2.2 + Math.random() * 2;
    }
    this.wantsShrine = false;
    const p = ctx.player;
    let ax = 0;
    let ay = 0;

    if (shrines.nearest && this.shrineCd <= 0 && run.stats.hp / Math.max(1, run.stats.maxHp) < 0.72) {
      const s = shrines.nearest;
      const d = dist(p.x, p.y, s.x, s.y);
      if (d < 90) {
        this.wantsShrine = true;
        this.shrineCd = 8;
      } else if (d < 240) {
        ax += (s.x - p.x) / d;
        ay += (s.y - p.y) / d;
      }
    }

    for (const z of danger.zones) {
      const d = dist(p.x, p.y, z.x, z.y);
      const keep = z.r + 52;
      if (d < keep && d > 1) {
        const w = (keep - d) / keep;
        ax += ((p.x - z.x) / d) * (1.6 + w);
        ay += ((p.y - z.y) / d) * (1.6 + w);
      }
    }

    const foe = ctx.nearestEnemies(1)[0];
    if (foe) {
      const d = dist(p.x, p.y, foe.x, foe.y);
      if (d < 1) {
        ax += 1;
      } else if (d < 92) {
        ax += (p.x - foe.x) / d * 2.2;
        ay += (p.y - foe.y) / d * 2.2;
      } else if (d > 170) {
        ax += (foe.x - p.x) / d * 0.7;
        ay += (foe.y - p.y) / d * 0.7;
      } else {
        ax += (-(foe.y - p.y) / d) * this.strafe;
        ay += ((foe.x - p.x) / d) * this.strafe;
      }
    }

    const gems = ctx.pickups.getChildren() as Pickup[];
    let best: Pickup | null = null;
    let bestD = 220;
    for (const g of gems) {
      if (!g.active || g.kind !== "xp") continue;
      const d = dist(p.x, p.y, g.x, g.y);
      if (d < bestD) {
        bestD = d;
        best = g;
      }
    }
    if (best && bestD > 40) {
      ax += (best.x - p.x) / bestD * 0.55;
      ay += (best.y - p.y) / bestD * 0.55;
    }

    const margin = 80;
    if (p.x < margin) ax += 1.4;
    if (p.x > WORLD_WIDTH - margin) ax -= 1.4;
    if (p.y < margin) ay += 1.4;
    if (p.y > WORLD_HEIGHT - margin) ay -= 1.4;

    if (Math.abs(ax) + Math.abs(ay) < 0.15) {
      ax = Math.sin(ctx.now * 1.7);
      ay = Math.cos(ctx.now * 1.3);
    }

    p.updateMove(ax, ay, dt);
  }
}
