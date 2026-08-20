import Phaser from "phaser";
import { bossForRoom, getBoss } from "../data/bosses";
import { getEnemy } from "../data/enemies";
import { DEBUG_CONFIG } from "../game/debugConfig";
import { chance } from "../utils/random";
import { artifacts } from "./ArtifactSystem";
import type { BattleContext } from "./BattleContext";
import type { DangerZoneSystem } from "./DangerZoneSystem";
import { run } from "./RunState";
import type { Enemy } from "../entities/Enemy";
import { vfx } from "./VfxSystem";

export class BossSystem {
  spawned = false;
  boss: Enemy | null = null;
  atkA = 6;
  atkB = 9;
  coneAng = 0;
  defId = "boss_middle_manager";

  reset(): void {
    this.spawned = false;
    this.boss = null;
    this.atkA = 6;
    this.atkB = 9;
  }

  maybeSpawn(ctx: BattleContext, roomTime: number): void {
    if (!DEBUG_CONFIG.bossSpawnEnabled) return;
    const t = DEBUG_CONFIG.enabled ? DEBUG_CONFIG.firstBossAtSeconds : 90 + run.roomIndex * 20;
    if (this.spawned || roomTime < t) return;
    this.spawned = true;
    const def = bossForRoom(run.roomIndex);
    this.defId = def.id;
    const en = ctx.acquireEnemy();
    if (!en) return;
    const fake = {
      ...getEnemy("enemy_middle_manager"),
      id: def.id,
      name: def.name,
      sprite: def.sprite,
      hp: def.maxHealth,
      speed: def.moveSpeed,
      damage: def.damage,
      radius: 36,
      xp: def.xpReward,
      paperclips: 12,
      behavior: "tank" as const,
    };
    en.spawn(ctx.player.x + 220, ctx.player.y - 40, fake, 1, 1, 1, true);
    en.isBoss = true;
    en.bossId = def.id;
    en.setScale(en.baseScale);
    en.setBossPose(0);
    this.boss = en;
    vfx.play("vfx_boss_warning", en.x, en.y, 1.1);
    ctx.toast(`Босc: ${def.name}. ${def.desc}`);
  }

  update(ctx: BattleContext, dt: number, danger: DangerZoneSystem): void {
    if (!this.boss || !this.boss.active) {
      if (this.boss && this.spawned && !this.boss.active) this.boss = null;
      return;
    }
    const b = this.boss;
    const phase2 = b.hp < b.maxHp * 0.5;
    this.atkA -= dt * (phase2 ? 1.35 : 1);
    this.atkB -= dt * (phase2 ? 1.25 : 1);
    const id = b.bossId || this.defId;

    if (this.atkA <= 0) {
      this.atkA = id === "boss_printer_colossus" ? 7 : 8;
      b.setBossPose(phase2 ? 2 : 1);
      ctx.phaser.time.delayedCall(420, () => {
        if (b.active) b.setBossPose(phase2 ? 2 : 0);
      });
      if (id === "boss_middle_manager" || id === "boss_ceo_assistant") {
        for (let i = 0; i < (phase2 ? 4 : 2); i++) ctx.spawnEnemy("enemy_headset_manager", b.x + (i - 1) * 28, b.y + 40);
        ctx.toast("Срочный созвон. Коллеги уже в комнате.");
      } else if (id === "boss_printer_colossus") {
        for (let i = 0; i < (phase2 ? 3 : 2); i++) ctx.spawnEnemy("enemy_paper_golem", b.x + i * 36, b.y);
        ctx.groundFx.push({ x: b.x, y: b.y, r: 90, dmg: 22, life: 2.4, kind: "puddle", tick: 0 });
      } else if (id === "boss_chief_accountant") {
        for (let i = 0; i < 3; i++) ctx.spawnEnemy("enemy_spreadsheet_zombie");
        ctx.toast("Главбух: «Где первичка?»");
      } else if (id === "boss_treasury_chief") {
        for (let i = 0; i < 4; i++) ctx.spawnEnemy("enemy_budget_vampire");
      } else if (id === "boss_hr_director") {
        run.playerSlowUntil = ctx.now + 3;
        danger.spawn(ctx.player.x, ctx.player.y, 80, 10, "slow", 0.7, 3, 0.5);
      } else if (id === "boss_calendar_hydra") {
        for (let i = 0; i < 2; i++) {
          danger.spawn(ctx.player.x + Math.cos(i * 3.1) * 90, ctx.player.y + Math.sin(i * 3.1) * 90, 50, 12, "meeting", 0.8, 2.5);
        }
      } else {
        for (let i = 0; i < 4; i++) ctx.spawnEnemy("enemy_headset_manager");
        run.extraSpawnMul = Math.max(run.extraSpawnMul, 1.25);
      }
    }

    if (this.atkB <= 0) {
      this.atkB = phase2 ? 5.5 : 7.5;
      const ang = Math.atan2(ctx.player.y - b.y, ctx.player.x - b.x);
      this.coneAng = ang;
      if (id === "boss_printer_colossus") {
        for (let i = 0; i < (phase2 ? 3 : 2); i++) {
          danger.spawn(ctx.player.x + (Math.random() - 0.5) * 220, ctx.player.y + (Math.random() - 0.5) * 180, 48, 16, "call", 1, 2.2);
        }
      } else if (id === "boss_ceo_assistant") {
        b.x = ctx.player.x + (Math.random() < 0.5 ? 180 : -180);
        b.y = ctx.player.y + (Math.random() < 0.5 ? 120 : -120);
        danger.spawn(ctx.player.x, ctx.player.y, 70, 12, "meeting", 0.7, 2.4);
      } else {
        const dist = 70;
        danger.spawn(b.x + Math.cos(ang) * dist, b.y + Math.sin(ang) * dist, 62, 18, "cone", 0.75, 1.6);
        if (phase2) {
          danger.spawn(ctx.player.x, ctx.player.y, 56, 10, "meeting", 0.9, 2.8);
        }
      }
    }
  }

  onBossKilled(ctx: BattleContext, en: Enemy): void {
    const def = getBoss(en.bossId || this.defId);
    run.addXp(def.xpReward);
    run.paperclips += 18;
    ctx.toast(`${def.name} оптимизирован. Премия символическая.`);
    if (DEBUG_CONFIG.artifactRewardsEnabled && chance(def.artifactDropChance)) {
      artifacts.grantRandom(ctx);
    }
    this.boss = null;
  }
}
