import Phaser from "phaser";
import { getEnemy } from "../data/enemies";
import { getRoom } from "../data/rooms";
import { maxEnemies, WORLD_HEIGHT, WORLD_WIDTH } from "../game/constants";
import { DEBUG_CONFIG } from "../game/debugConfig";
import type { Enemy } from "../entities/Enemy";
import type { Shrine } from "../entities/Shrine";
import { chance, pick, rand } from "../utils/random";
import type { BattleContext } from "./BattleContext";
import type { DangerZoneSystem } from "./DangerZoneSystem";
import { scaleFor } from "./DifficultyScaler";
import { run } from "./RunState";
import { artifacts } from "./ArtifactSystem";

const ROLE_MIX = [
  "enemy_office_chair_rider",
  "enemy_micromanager",
  "enemy_calendar_assistant",
  "enemy_ventilation_gremlin",
  "enemy_meeting_ghost",
  "enemy_toxic_coach",
  "enemy_nda_bat",
];

const SPECIAL_ROLES = new Set([
  "charger",
  "area_denier",
  "burrower",
  "shrine_hunter",
  "buffer",
  "ranged",
  "shield",
]);

const EARLY_ROLES = new Set(["chaser", "sprinter", "erratic", "tank", "splitter"]);

export class EnemySpawner {
  acc = 0;
  pulseUntil = 0;
  heatUntil = 0;
  budget = 0;
  lastRate = 0.75;
  private specialCd = 0;

  spawnOne(ctx: BattleContext, id: string, x?: number, y?: number, elite?: boolean): Enemy | null {
    const group = ctx.enemies;
    if (group.countActive(true) >= maxEnemies() && id !== "enemy_lawyer_guard" && !id.startsWith("boss_")) return null;
    const en = ctx.acquireEnemy();
    if (!en) return null;
    const def = getEnemy(id);
    const sc = scaleFor(run.roomIndex);
    const room = getRoom(run.currentRoomId);
    let px = x;
    let py = y;
    if (px == null || py == null) {
      const side = Math.floor(Math.random() * 4);
      const pad = 70;
      if (side === 0) {
        px = rand(40, WORLD_WIDTH - 40);
        py = Math.max(40, ctx.player.y - ctx.phaser.cameras.main.height / 2 - pad);
      } else if (side === 1) {
        px = rand(40, WORLD_WIDTH - 40);
        py = Math.min(WORLD_HEIGHT - 40, ctx.player.y + ctx.phaser.cameras.main.height / 2 + pad);
      } else if (side === 2) {
        px = Math.max(40, ctx.player.x - ctx.phaser.cameras.main.width / 2 - pad);
        py = rand(40, WORLD_HEIGHT - 40);
      } else {
        px = Math.min(WORLD_WIDTH - 40, ctx.player.x + ctx.phaser.cameras.main.width / 2 + pad);
        py = rand(40, WORLD_HEIGHT - 40);
      }
    }
    const makeElite = elite ?? chance(sc.elite + (artifacts.has("artifact_audit_seal") ? 0.04 : 0));
    const xpMul = room.modifierId === "tank_xp" ? 1.35 : 1;
    en.spawn(px, py, def, sc.hp, sc.speed, sc.dmg, makeElite);
    en.xp = Math.round(en.xp * sc.xp * xpMul);
    this.budget += en.cost;
    if (def.behavior === "burrower") {
      ctx.spawnDanger(px, py, 42, 12, "burrow", 0.85, 0.4);
    }
    return en;
  }

  update(ctx: BattleContext, dt: number, moving: boolean, shrines: Shrine[], danger: DangerZoneSystem, afk: number): void {
    const room = getRoom(run.currentRoomId);
    const sc = scaleFor(run.roomIndex);
    const artSpawn = artifacts.has("artifact_urgent_stamp") ? 1.15 : 1;
    const late = ctx.now >= 85 ? 1.7 : ctx.now >= 55 ? 1.25 : 1;
    const rate = Math.max(0.16, 0.75 / (sc.spawn * run.extraSpawnMul * DEBUG_CONFIG.enemySpawnMultiplier * artSpawn * late));
    this.lastRate = rate;
    this.acc += dt;
    this.specialCd = Math.max(0, this.specialCd - dt);
    const n = ctx.now >= 70 || run.roomIndex >= 1 ? 2 : 1;
    const earlyPool = room.enemies.filter((id) => EARLY_ROLES.has(getEnemy(id).behavior));
    const basics = earlyPool.length ? earlyPool : room.enemies;
    if (this.acc >= rate) {
      this.acc = 0;
      for (let i = 0; i < n; i++) {
        let id = pick(ctx.now < 25 ? basics : room.enemies);
        if (ctx.now >= 70 && chance(0.28 + afk * 0.06)) id = pick(ROLE_MIX);
        else if (ctx.now >= 40 && chance(0.18 + afk * 0.05)) id = pick(ROLE_MIX);
        else if (ctx.now >= 25 && chance(0.1 + afk * 0.04)) id = pick(ROLE_MIX);
        if (room.modifierId === "tank_xp" && chance(0.28)) id = "enemy_paper_golem";
        if (ctx.now >= 25 && room.modifierId === "ceo_desk" && chance(0.08)) id = "enemy_lawyer_guard";
        if (ctx.now >= 25 && room.modifierId === "ceo_desk" && chance(0.07)) id = "enemy_printer_prophet";
        if (ctx.now >= 25 && afk > 1 && chance(0.12)) id = pick(["enemy_meeting_ghost", "enemy_micromanager"]);
        if (afk > 1.4 && chance(0.16)) id = pick(["enemy_meeting_ghost", "enemy_office_chair_rider", "enemy_micromanager"]);
        id = this.gateSpecial(ctx, id, basics);
        this.spawnOne(ctx, id);
      }
    }

    const now = ctx.now;
    if (room.modifierId === "speed_pulse" && Math.floor(ctx.now) % 60 < 10) {
      this.pulseUntil = now + 0.2;
    }
    if (room.modifierId === "heat" && Math.floor(now) % 20 < 8) this.heatUntil = now + 0.2;

    const aura = run.slowAura();
    const list = ctx.enemies.getChildren() as Enemy[];
    const coaches = list.filter((e) => e.active && e.role === "buffer");
    for (const en of list) {
      if (!en.active) continue;
      if (en.isBoss) {
        this.moveChaser(ctx, en, en.moveSpeed * 0.85, dt);
        continue;
      }
      if (en.burrowT > 0) {
        en.burrowT -= dt;
        const body = en.body as Phaser.Physics.Arcade.Body;
        body.setVelocity(0, 0);
        if (en.burrowT <= 0) {
          en.setVisible(true);
          en.setAlpha(1);
        }
        continue;
      }
      let spd = en.moveSpeed;
      if (en.role === "sprinter") spd *= 1.15;
      if (en.defId === "enemy_deadline_skeleton") spd *= 1 + Math.min(0.6, now * 0.004);
      if (now < this.pulseUntil || now < this.heatUntil) spd *= 1.35;
      if (room.modifierId === "stand_still" && !moving) spd *= 1.55;
      if (afk > 0.7 && !moving) spd *= 1 + Math.min(0.45, afk * 0.16);
      if (room.modifierId === "hungry" && en.defId === "enemy_intern_coffee") spd *= 1.2;
      if (now < en.slowUntil || now < run.enemySlowUntil) spd *= 0.5;
      if (aura > 0 && Phaser.Math.Distance.Between(en.x, en.y, ctx.player.x, ctx.player.y) < aura) {
        spd *= 0.78;
        en.slowUntil = Math.max(en.slowUntil, now + 0.15);
      }
      for (const c of coaches) {
        if (c === en) continue;
        if (Phaser.Math.Distance.Between(c.x, c.y, en.x, en.y) < 150) spd *= 1.28;
      }
      if (en.defId === "enemy_spreadsheet_zombie") {
        let nZ = 0;
        for (const o of list) {
          if (o.active && o.defId === en.defId && o !== en && Phaser.Math.Distance.Between(o.x, o.y, en.x, en.y) < 130) nZ++;
        }
        spd *= 1 + nZ * 0.12;
      }

      if (en.role === "charger") this.moveCharger(ctx, en, spd, dt);
      else if (en.role === "ranged") this.moveRanged(ctx, en, spd, dt);
      else if (en.role === "area_denier") {
        this.moveChaser(ctx, en, spd * 0.85, dt);
        this.tickDenier(ctx, en, dt, danger, afk);
      } else if (en.role === "shrine_hunter") {
        this.moveHunter(ctx, en, spd, shrines, dt, danger);
      } else if (en.role === "buffer") this.moveChaser(ctx, en, spd * 0.7, dt);
      else this.moveChaser(ctx, en, spd, dt);

      if (en.role === "ranged" || en.defId === "enemy_printer_prophet") this.tickSummon(ctx, en, dt);

      if (en.dotUntil > now) ctx.damageEnemy(en, en.dotDps * dt);
      if (en.hitFlash > 0) {
        en.hitFlash -= dt;
        if (en.hitFlash <= 0) en.applyRoleTint();
        else en.setTint(0xffffff);
      }
      if (ctx.phaser.cameras.main.visible) {
        const body = en.body as Phaser.Physics.Arcade.Body;
        const moving = !!body && Math.hypot(body.velocity.x, body.velocity.y) > 6;
        en.tickVisual(now, moving);
      }
    }
    void moving;
  }

  private moveChaser(ctx: BattleContext, en: Enemy, spd: number, _dt: number): void {
    const dx = ctx.player.x - en.x;
    const dy = ctx.player.y - en.y;
    const l = Math.hypot(dx, dy) || 1;
    const body = ctx.player.body as Phaser.Physics.Arcade.Body;
    const lead = l > 70 && l < 200 ? 0.12 : 0.05;
    let vx = (dx / l) * spd + body.velocity.x * lead;
    let vy = (dy / l) * spd + body.velocity.y * lead;
    if (en.erratic) {
      vx += Math.sin(ctx.now * 6 + en.x * 0.01) * 40 * en.erratic;
      vy += Math.cos(ctx.now * 5 + en.y * 0.01) * 40 * en.erratic;
    }
    const sl = Math.hypot(vx, vy) || 1;
    const cap = spd * 1.12;
    (en.body as Phaser.Physics.Arcade.Body).setVelocity((vx / sl) * Math.min(sl, cap), (vy / sl) * Math.min(sl, cap));
  }

  private moveCharger(ctx: BattleContext, en: Enemy, spd: number, dt: number): void {
    const body = en.body as Phaser.Physics.Arcade.Body;
    if (en.chargeState === 0) {
      this.moveChaser(ctx, en, spd * 0.7, dt);
      en.chargeT -= dt;
      if (en.chargeT <= 0) {
        en.chargeState = 1;
        en.chargeT = 0.7;
        const ang = Math.atan2(ctx.player.y - en.y, ctx.player.x - en.x);
        en.chargeVx = Math.cos(ang);
        en.chargeVy = Math.sin(ang);
        en.setTint(0xff6644);
      }
    } else if (en.chargeState === 1) {
      body.setVelocity(0, 0);
      en.chargeT -= dt;
      if (en.chargeT <= 0) {
        en.chargeState = 2;
        en.chargeT = 0.42;
      }
    } else {
      body.setVelocity(en.chargeVx * spd * 3.4, en.chargeVy * spd * 3.4);
      en.chargeT -= dt;
      if (en.chargeT <= 0) {
        en.chargeState = 0;
        en.chargeT = 2.2 + Math.random();
        en.applyRoleTint();
      }
    }
  }

  private gateSpecial(ctx: BattleContext, id: string, fallback: string[]): string {
    const def = getEnemy(id);
    if (!SPECIAL_ROLES.has(def.behavior)) return id;
    if (ctx.now < 25 || this.specialCd > 0) return pick(fallback);
    const list = ctx.enemies.getChildren() as Enemy[];
    if (list.some((e) => e.active && e.role === def.behavior)) return pick(fallback);
    this.specialCd = 8;
    return id;
  }

  private moveRanged(ctx: BattleContext, en: Enemy, spd: number, dt: number): void {
    const dx = ctx.player.x - en.x;
    const dy = ctx.player.y - en.y;
    const l = Math.hypot(dx, dy) || 1;
    let vx = (dx / l) * spd;
    let vy = (dy / l) * spd;
    const prefer = 240;
    if (l < prefer) {
      vx = -(dx / l) * spd * 0.7;
      vy = -(dy / l) * spd * 0.7;
    } else if (l < prefer + 40) {
      vx *= 0.15;
      vy *= 0.15;
    }
    (en.body as Phaser.Physics.Arcade.Body).setVelocity(vx, vy);
    en.shootCd -= dt;
    if (en.shootCd <= 0 && l < 520) {
      en.shootCd = Math.max(1.05, 1.7 - run.roomIndex * 0.04);
      const ang = Math.atan2(dy, dx);
      ctx.fireProjectile({
        x: en.x,
        y: en.y,
        vx: Math.cos(ang) * 210,
        vy: Math.sin(ang) * 210,
        dmg: en.contactDamage * 0.85,
        pierce: 0,
        life: 2.2,
        texture: "weapon_toner_v2",
        scale: 0.16,
        kind: "ink",
        hostile: true,
      });
    }
  }

  private tickDenier(ctx: BattleContext, en: Enemy, dt: number, danger: DangerZoneSystem, afk: number): void {
    en.zoneCd -= dt * (1 + afk * 0.25);
    if (en.zoneCd > 0) return;
    en.zoneCd = 3.4 - Math.min(1.2, afk * 0.4);
    const kind = en.defId === "enemy_micromanager" ? "slow" : "meeting";
    const r = en.defId === "enemy_micromanager" ? 42 : 58;
    danger.spawn(ctx.player.x, ctx.player.y, r, kind === "slow" ? 4 : 11, kind, 0.85 + Math.random() * 0.3, 2.6, kind === "slow" ? 0.45 : 0);
  }

  private moveHunter(ctx: BattleContext, en: Enemy, spd: number, shrines: Shrine[], dt: number, danger: DangerZoneSystem): void {
    const target = shrines.find((s) => !s.used);
    if (!target) {
      this.moveChaser(ctx, en, spd, dt);
      this.tickDenier(ctx, en, dt, danger, 0);
      return;
    }
    const dx = target.x - en.x;
    const dy = target.y - en.y;
    const l = Math.hypot(dx, dy) || 1;
    (en.body as Phaser.Physics.Arcade.Body).setVelocity((dx / l) * spd, (dy / l) * spd);
    if (l < 46) {
      target.markUsed();
      ctx.toast("Ассистент испортил шрайн. Календарь победил.");
      for (let i = 0; i < 3; i++) ctx.spawnEnemy("enemy_headset_manager", target.x, target.y);
    }
  }

  private tickSummon(ctx: BattleContext, en: Enemy, dt: number): void {
    if (en.defId !== "enemy_printer_prophet") return;
    en.summonCd -= dt;
    const n = ctx.enemies.countActive(true);
    if (en.summonCd > 0 || n > maxEnemies() - 8) return;
    en.summonCd = 7;
    const minion = this.spawnOne(ctx, "enemy_rat_badge", en.x + 20, en.y);
    if (minion) {
      minion.xp = Math.max(1, Math.floor(minion.xp * 0.35));
      minion.noSplit = true;
    }
  }
}
