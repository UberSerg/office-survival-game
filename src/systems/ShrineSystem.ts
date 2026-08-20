import Phaser from "phaser";
import { implementedShrines } from "../data/shrines";
import { Shrine } from "../entities/Shrine";
import { INTERACT_RANGE, WORLD_HEIGHT, WORLD_WIDTH, maxEnemies } from "../game/constants";
import { DEBUG_CONFIG } from "../game/debugConfig";
import { dist } from "../utils/math";
import { chance, pick } from "../utils/random";
import { artifacts } from "./ArtifactSystem";
import type { BattleContext } from "./BattleContext";
import type { DangerZoneSystem } from "./DangerZoneSystem";
import { run } from "./RunState";
import { SynergySystem } from "./SynergySystem";
import type { UpgradeSystem } from "./UpgradeSystem";
import { vfx } from "./VfxSystem";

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
    const count = DEBUG_CONFIG.enabled
      ? Math.max(1, Math.min(6, DEBUG_CONFIG.shrineCountPerRoom))
      : run.roomIndex === 0
        ? 2
        : Math.min(4, 2 + run.roomIndex);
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
      if (!s.used) s.tickIdle(ctx.now);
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
    const emp = run.empoweredShrine && s === this.shrines[0] ? " усилен." : "";
    const risk = s.def.sideEffect.split(/[.(]/)[0];
    return `E — ${s.def.name.replace("Шрайн ", "")}.${emp} Риск: ${risk}`;
  }

  private wave(ctx: BattleContext, id: string, n: number): void {
    const room = Math.max(0, maxEnemies() - ctx.enemies.countActive(true) - 6);
    const k = Math.min(n, room, 6);
    for (let i = 0; i < k; i++) ctx.spawnEnemy(id);
  }

  activate(ctx: BattleContext, upgrades: UpgradeSystem, synergies: SynergySystem): string {
    const s = this.nearest;
    if (!s || s.used) return "";
    s.markUsed();
    const id = s.def.id;
    const now = ctx.now;
    vfx.play("vfx_shrine_activation", s.x, s.y, 0.7);
    if (id === "shrine_bonus") {
      run.shrineBonusDamage = 1.5;
      run.damageBuffUntil = now + 60;
      this.wave(ctx, "enemy_headset_manager", 5);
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
      this.wave(ctx, "enemy_headset_manager", 4);
      return `${s.def.name}: редкая награда. Юрист уже в лифте.`;
    }
    if (id === "shrine_cookie") {
      run.stats.hp = run.stats.maxHp;
      this.wave(ctx, "enemy_intern_coffee", 6);
      return `${s.def.name}: вы сыты. Стажёры — нет.`;
    }
    if (id === "shrine_open_space") {
      run.shrinePickupBonus += 48;
      run.extraSpawnMul = Math.max(run.extraSpawnMul, 1.25);
      run.recomputeFromTomes();
      this.wave(ctx, "enemy_headset_manager", 4);
      this.wave(ctx, "enemy_rat_badge", 2);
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
      this.danger?.spawn(ctx.player.x, ctx.player.y, 54, 10, "meeting", 0.9, 2.6);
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
