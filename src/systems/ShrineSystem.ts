import Phaser from "phaser";
import { WORLD_HEIGHT, WORLD_WIDTH } from "../game/constants";
import { implementedShrines } from "../data/shrines";
import { Shrine } from "../entities/Shrine";
import { INTERACT_RANGE } from "../game/constants";
import { dist } from "../utils/math";
import { USE_DEBUG_ROOM_DURATION } from "../game/constants";
import type { BattleContext } from "./BattleContext";
import { run } from "./RunState";
import type { UpgradeSystem } from "./UpgradeSystem";
import { SynergySystem } from "./SynergySystem";

export class ShrineSystem {
  shrines: Shrine[] = [];
  nearest: Shrine | null = null;

  spawn(scene: Phaser.Scene): void {
    this.shrines.forEach((s) => s.destroy());
    this.shrines = [];
    const pool = implementedShrines();
    const start = run.roomIndex % pool.length;
    const defs = Array.from({ length: 4 }, (_, i) => pool[(start + i) % pool.length]);
    const spots = [
      { x: 420, y: 380 },
      { x: WORLD_WIDTH - 420, y: 380 },
      { x: 420, y: WORLD_HEIGHT - 380 },
      { x: WORLD_WIDTH - 420, y: WORLD_HEIGHT - 380 },
    ];
    defs.forEach((def, i) => {
      const p = spots[i];
      this.shrines.push(new Shrine(scene, p.x, p.y, def));
    });
  }

  update(ctx: BattleContext): Shrine | null {
    this.nearest = null;
    let best = INTERACT_RANGE;
    for (const s of this.shrines) {
      if (s.used) continue;
      const d = dist(ctx.player.x, ctx.player.y, s.x, s.y);
      if (d < best) {
        best = d;
        this.nearest = s;
      }
    }
    return this.nearest;
  }

  activate(ctx: BattleContext, upgrades: UpgradeSystem, synergies: SynergySystem): string {
    const s = this.nearest;
    if (!s || s.used) return "";
    s.markUsed();
    const id = s.def.id;
    const now = ctx.now;
    if (id === "shrine_bonus") {
      run.shrineBonusDamage = 1.5;
      run.damageBuffUntil = now + 45;
      for (let i = 0; i < 14; i++) ctx.spawnEnemy("enemy_headset_manager");
      return `${s.def.name}: +50% урона. Коллеги уже бегут на планёрку.`;
    }
    if (id === "shrine_overtime") {
      run.shrineCdr = 0.7;
      run.cdrBuffUntil = now + 60;
      if (!USE_DEBUG_ROOM_DURATION) run.extraRoomTime += 30;
      return `${s.def.name}: кулдауны −30%. Переработка — это образ жизни.`;
    }
    if (id === "shrine_ceo") {
      const card = upgrades.rareInstant();
      upgrades.apply(card);
      synergies.checkAfterUpgrade();
      ctx.spawnEnemy("enemy_lawyer_guard", undefined, undefined, true);
      return `CEO выдал «${card.title}». Юрист уже в лифте.`;
    }
    if (id === "shrine_cookie") {
      run.stats.hp = run.stats.maxHp;
      for (let i = 0; i < 16; i++) ctx.spawnEnemy("enemy_intern_coffee");
      return `${s.def.name}: вы сыты. Стажёры — нет.`;
    }
    if (id === "shrine_open_space") {
      run.shrinePickupBonus += 48;
      run.extraSpawnMul = Math.max(run.extraSpawnMul, 1.45);
      run.recomputeFromTomes();
      for (let i = 0; i < 12; i++) ctx.spawnEnemy(i % 2 ? "enemy_rat_badge" : "enemy_headset_manager");
      return `${s.def.name}: XP слышно через перегородку. И коллег тоже.`;
    }
    if (id === "shrine_approval") {
      const card = upgrades.rareInstant();
      upgrades.apply(card);
      synergies.checkAfterUpgrade();
      run.enemySlowUntil = now + 18;
      for (const obj of ctx.enemies.getChildren()) {
        const en = obj as import("../entities/Enemy").Enemy;
        if (en.active) en.slowUntil = Math.max(en.slowUntil, now + 18);
      }
      return `Согласовано: «${card.title}». Очередь на подпись замедлила этаж.`;
    }
    return s.def.name;
  }
}
