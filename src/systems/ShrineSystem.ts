import Phaser from "phaser";
import { implementedShrines } from "../data/shrines";
import { Shrine } from "../entities/Shrine";
import { INTERACT_RANGE, WORLD_HEIGHT, WORLD_WIDTH } from "../game/constants";
import { DEBUG_CONFIG } from "../game/debugConfig";
import { dist } from "../utils/math";
import { chance, pick } from "../utils/random";
import { artifacts } from "./ArtifactSystem";
import type { BattleContext } from "./BattleContext";
import type { DangerZoneSystem } from "./DangerZoneSystem";
import { run } from "./RunState";
import { SynergySystem } from "./SynergySystem";
import type { UpgradeSystem } from "./UpgradeSystem";

export class ShrineSystem {
  shrines: Shrine[] = [];
  nearest: Shrine | null = null;
  private danger?: DangerZoneSystem;

  bindDanger(d: DangerZoneSystem): void {
    this.danger = d;
  }

  spawn(scene: Phaser.Scene): void {
    this.shrines.forEach((s) => s.destroy());
    this.shrines = [];
    const pool = implementedShrines();
    const count = DEBUG_CONFIG.enabled ? DEBUG_CONFIG.shrineCountPerRoom : 4;
    const start = run.roomIndex % pool.length;
    const defs = Array.from({ length: count }, (_, i) => pool[(start + i) % pool.length]);
    const spots = [
      { x: 380, y: 320 },
      { x: WORLD_WIDTH - 380, y: 320 },
      { x: 380, y: WORLD_HEIGHT - 320 },
      { x: WORLD_WIDTH - 380, y: WORLD_HEIGHT - 320 },
      { x: WORLD_WIDTH / 2, y: 260 },
      { x: WORLD_WIDTH / 2, y: WORLD_HEIGHT - 260 },
    ];
    defs.forEach((def, i) => {
      const p = spots[i % spots.length];
      const jitter = i >= spots.length ? 80 : 0;
      this.shrines.push(new Shrine(scene, p.x + jitter, p.y + (i % 2 ? jitter : 0), def));
    });
    if (artifacts.has("artifact_ceo_sign") && this.shrines[0]) run.empoweredShrine = true;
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

  prompt(): string {
    const s = this.nearest;
    if (!s || s.used) return "";
    const emp = run.empoweredShrine && s === this.shrines[0] ? " [УСИЛЕН подписью CEO] " : "";
    return `E / Пробел — ${s.def.name}${emp}\nБонус: ${s.def.effect}\nРиск: ${s.def.sideEffect}`;
  }

  activate(ctx: BattleContext, upgrades: UpgradeSystem, synergies: SynergySystem): string {
    const s = this.nearest;
    if (!s || s.used) return "";
    s.markUsed();
    const id = s.def.id;
    const now = ctx.now;
    if (id === "shrine_bonus") {
      run.shrineBonusDamage = 1.5;
      run.damageBuffUntil = now + 60;
      for (let i = 0; i < 14; i++) ctx.spawnEnemy("enemy_headset_manager");
      return `${s.def.name}: +50% урона. Коллеги уже скидываются на «подарок».`;
    }
    if (id === "shrine_overtime") {
      run.shrineCdr = 0.7;
      run.cdrBuffUntil = now + 75;
      run.extraRoomTime += 20 + Math.floor(Math.random() * 11);
      return `${s.def.name}: кулдауны −30%. Комната тоже перерабатывает.`;
    }
    if (id === "shrine_ceo") {
      if (DEBUG_CONFIG.artifactRewardsEnabled && chance(0.55)) artifacts.grantRandom(ctx);
      else {
        const card = upgrades.rareInstant();
        upgrades.apply(card);
        synergies.checkAfterUpgrade();
        ctx.toast(`CEO выдал «${card.title}».`);
      }
      ctx.spawnEnemy("enemy_lawyer_guard", undefined, undefined, true);
      for (let i = 0; i < 6; i++) ctx.spawnEnemy("enemy_headset_manager");
      return `${s.def.name}: редкая награда. Юрист уже в лифте.`;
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
      return `${s.def.name}: XP слышно через перегородку.`;
    }
    if (id === "shrine_approval") {
      const w = pick(run.weapons);
      if (w) w.level = Math.min(8, w.level + 1);
      run.playerSlowUntil = now + 20;
      return `${s.def.name}: оружие +1. Ждём апрув. Ноги ватные.`;
    }
    if (id === "shrine_yearly_review") {
      run.stats.damageMultiplier += 0.22;
      const old = run.stats.moveSpeed;
      run.stats.moveSpeed *= 0.88;
      ctx.phaser.time.delayedCall(25000, () => {
        if (Math.abs(run.stats.moveSpeed - old * 0.88) < 1) run.stats.moveSpeed = old;
      });
      return `${s.def.name}: урон вырос. Скорость временно урезали на ревью.`;
    }
    if (id === "shrine_fast_sync") {
      run.addXp(run.xpNeed());
      this.danger?.spawn(ctx.player.x + 70, ctx.player.y, 54, 10, "meeting", 0.8, 2.6);
      this.danger?.spawn(ctx.player.x - 70, ctx.player.y, 54, 10, "meeting", 0.8, 2.6);
      this.danger?.spawn(ctx.player.x, ctx.player.y + 70, 54, 10, "meeting", 0.9, 2.6);
      return `${s.def.name}: уровень получен. Календарь уже вокруг.`;
    }
    if (id === "shrine_vip_elevator") {
      run.extraCorridorDoors += 1;
      run.extraSpawnMul = Math.max(run.extraSpawnMul, 1.35);
      return `${s.def.name}: +1 дверь в коридоре. Этаж злее.`;
    }
    if (id === "shrine_server_room") {
      run.techPower = Math.max(run.techPower, 1.35);
      run.stats.companionPowerMultiplier += 0.25;
      this.danger?.spawn(ctx.player.x, ctx.player.y, 70, 12, "shock", 0.8, 3);
      this.danger?.spawn(ctx.player.x + 120, ctx.player.y - 40, 60, 12, "shock", 1, 3);
      return `${s.def.name}: техно-уроны сильнее. Пол под напряжением.`;
    }
    if (id === "shrine_budget_cut") {
      run.shrineBonusDamage = 1.7;
      run.damageBuffUntil = now + 50;
      run.healMul = 0.45;
      ctx.phaser.time.delayedCall(60000, () => {
        run.healMul = 1;
      });
      return `${s.def.name}: урон жирный. Хилы урезали, как бюджет.`;
    }
    if (id === "shrine_legal_clause") {
      run.legalClause = true;
      return `${s.def.name}: один раз смерть будет «оспорена».`;
    }
    void synergies;
    return s.def.name;
  }
}
