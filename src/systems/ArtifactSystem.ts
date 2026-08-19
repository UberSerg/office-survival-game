import Phaser from "phaser";
import { ARTIFACTS, getArtifact } from "../data/artifacts";
import { DEBUG_CONFIG } from "../game/debugConfig";
import { chance, pick } from "../utils/random";
import type { BattleContext } from "./BattleContext";
import { run } from "./RunState";

const PAPER = new Set(["weapon_paper_stack", "weapon_stapler", "weapon_business_cards"]);
const TECH = new Set(["weapon_laser_pointer", "weapon_toner", "weapon_keyboard"]);
const KEY_DUCK = new Set(["weapon_keyboard", "weapon_rubber_duck"]);

export class ArtifactSystem {
  whistleT = 12;
  badgeT = 38;

  reset(): void {
    this.whistleT = 12;
    this.badgeT = 38;
  }

  has(id: string): boolean {
    return run.artifacts.includes(id);
  }

  grant(ctx: BattleContext | null, id: string): boolean {
    if (!DEBUG_CONFIG.artifactRewardsEnabled) return false;
    if (run.artifacts.includes(id)) return false;
    if (!DEBUG_CONFIG.enabled && run.artifacts.length >= 8) return false;
    run.artifacts.push(id);
    run.refreshSynergies();
    run.recomputeFromTomes();
    const def = getArtifact(id);
    ctx?.toast(`Артефакт: ${def.name}. ${def.desc}`);
    return true;
  }

  grantRandom(ctx: BattleContext): string | null {
    const pool = ARTIFACTS.filter((a) => a.implemented && !run.artifacts.includes(a.id));
    if (!pool.length) return null;
    const def = pick(pool);
    this.grant(ctx, def.id);
    return def.id;
  }

  weaponMul(weaponId: string): number {
    let m = 1;
    if (this.has("artifact_golden_stapler") && PAPER.has(weaponId)) m *= 1.25;
    if ((this.has("artifact_server_key") || run.techPower > 1) && TECH.has(weaponId)) m *= Math.max(1.3, run.techPower);
    if (this.has("artifact_f4") && KEY_DUCK.has(weaponId)) m *= 1.2;
    return m;
  }

  pierceBonus(weaponId: string): number {
    return this.has("artifact_golden_stapler") && PAPER.has(weaponId) ? 1 : 0;
  }

  onHitEnemy(ctx: BattleContext, en: import("../entities/Enemy").Enemy, dmg: number): number {
    let dealt = dmg;
    if (this.has("artifact_audit_seal") && en.elite) dealt *= 1.35;
    if (this.has("artifact_tax_folder") && en.maxHp >= 70) {
      en.hitCd.tax = (en.hitCd.tax ?? 0) + 1;
      dealt *= 1 + Math.min(0.4, en.hitCd.tax * 0.04);
    }
    if (this.has("artifact_f4") && en.hp < en.maxHp * 0.18 && en.hp <= 22 && chance(0.12)) {
      dealt = en.hp + 1;
      ctx.showDamage(en.x, en.y - 24, 404);
    }
    if (this.has("artifact_hr_mask") && chance(0.08)) {
      en.slowUntil = Math.max(en.slowUntil, ctx.now + 1.4);
    }
    return dealt;
  }

  onKill(ctx: BattleContext, en: import("../entities/Enemy").Enemy): void {
    if (this.has("artifact_printer_soul") && chance(0.18)) {
      ctx.groundFx.push({
        x: en.x,
        y: en.y,
        r: 70,
        dmg: 18 * run.stats.damageMultiplier,
        life: 0.3,
        kind: "blast",
        tick: 99,
      });
      for (const obj of ctx.enemies.getChildren()) {
        const other = obj as import("../entities/Enemy").Enemy;
        if (!other.active || other === en) continue;
        if (Phaser.Math.Distance.Between(en.x, en.y, other.x, other.y) < 78) ctx.damageEnemy(other, 16);
      }
    }
    run.killBurst += 1;
    run.killBurstT = ctx.now + 1.2;
    if (this.has("artifact_inbox_zero") && run.killBurst >= 8) {
      run.inboxCdrUntil = ctx.now + 4;
      run.killBurst = 0;
      ctx.toast("Inbox Zero: очередь расчищена. Кулдауны короче.");
    }
  }

  healAmount(base: number): number {
    let v = base * run.healMul;
    if (this.has("artifact_bottomless_mug")) v *= 1.4;
    if (this.has("artifact_toxic_mug")) v *= 0.75;
    if (this.has("artifact_black_budget")) v *= 0.75;
    return v;
  }

  extraUpgradeOptions(): number {
    return this.has("artifact_destiny_memo") && chance(0.45) ? 1 : 0;
  }

  update(ctx: BattleContext, dt: number): void {
    if (run.pickupPenaltyUntil > 0) {
      run.pickupPenaltyUntil -= dt;
      if (run.pickupPenaltyUntil <= 0) run.recomputeFromTomes();
    }
    if (run.stats.regen > 0) {
      run.stats.hp = Math.min(run.stats.maxHp, run.stats.hp + run.stats.regen * dt);
    }
    if (run.killBurstT < ctx.now) run.killBurst = 0;
    if (this.has("artifact_whistle")) {
      this.whistleT -= dt;
      if (this.whistleT <= 0) {
        this.whistleT = 14;
        const foes = ctx.nearestEnemies(8);
        for (const en of foes) {
          const ang = Math.atan2(en.y - ctx.player.y, en.x - ctx.player.x);
          const body = en.body as Phaser.Physics.Arcade.Body;
          body.setVelocity(Math.cos(ang) * 340, Math.sin(ang) * 340);
        }
        for (let i = 0; i < 4; i++) ctx.spawnEnemy("enemy_intern_coffee");
        ctx.toast("Свисток тревоги. Спринтеры уже в коридоре.");
      }
    }
    if (this.has("artifact_ex_badge")) {
      this.badgeT -= dt;
      if (this.badgeT <= 0) {
        this.badgeT = 36 + Math.random() * 16;
        for (let i = 0; i < 8; i++) ctx.spawnEnemy(chance(0.5) ? "enemy_nda_bat" : "enemy_rat_badge");
        ctx.toast("Чужой пропуск сработал. Странная волна.");
      }
    }
    if (this.has("artifact_last_cookie") && !run.cookieUsed && run.stats.hp / run.stats.maxHp < 0.25) {
      run.cookieUsed = true;
      run.stats.hp = Math.min(run.stats.maxHp, run.stats.hp + run.stats.maxHp * 0.45);
      ctx.toast("Последняя печенька. Больше не будет.");
    }
  }
}

export const artifacts = new ArtifactSystem();
