import Phaser from "phaser";
import { getWeapon } from "../data/weapons";
import type { Enemy } from "../entities/Enemy";
import type { OwnedItem } from "../game/types";
import { chance } from "../utils/random";
import { artifacts } from "./ArtifactSystem";
import type { BattleContext } from "./BattleContext";
import { run } from "./RunState";

interface OrbitBody {
  sprite: Phaser.GameObjects.Sprite;
  ang: number;
  weaponId: string;
}

export class WeaponSystem {
  timers = new Map<string, number>();
  orbits: OrbitBody[] = [];
  laser?: Phaser.GameObjects.Graphics;
  cone?: Phaser.GameObjects.Graphics;
  puddleAcc = 0;
  laserAgg = 0;

  attach(ctx: BattleContext): void {
    this.laser = ctx.phaser.add.graphics().setDepth(17);
    this.cone = ctx.phaser.add.graphics().setDepth(16);
  }

  private syncOrbit(ctx: BattleContext, weaponId: string, texture: string, amount: number, radius: number): OrbitBody[] {
    const mine = this.orbits.filter((o) => o.weaponId === weaponId);
    while (mine.length > amount) {
      const dead = mine.pop();
      dead?.sprite.destroy();
      this.orbits = this.orbits.filter((o) => o !== dead);
    }
    while (mine.length < amount) {
      const spr = ctx.phaser.add.sprite(ctx.player.x, ctx.player.y, texture).setScale(0.34).setDepth(19);
      const item: OrbitBody = { sprite: spr, ang: (mine.length / Math.max(1, amount)) * Math.PI * 2, weaponId };
      mine.push(item);
      this.orbits.push(item);
    }
    void radius;
    return this.orbits.filter((o) => o.weaponId === weaponId);
  }

  stats(item: OwnedItem) {
    const def = getWeapon(item.id);
    const lv = def.levels[Math.min(item.level, def.levels.length) - 1];
    return {
      def,
      damage: lv.damage * run.stats.damageMultiplier * artifacts.weaponMul(item.id),
      cooldown: lv.cooldown * run.stats.cooldownMultiplier,
      amount: lv.amount + run.stats.projectileCountBonus,
      speed: lv.speed,
      area: lv.area * run.stats.areaMultiplier,
      duration: lv.duration * run.stats.durationMultiplier,
      pierce: lv.pierce + (run.flags.paperStapleMines && item.id === "weapon_paper_stack" ? 2 : 0) + artifacts.pierceBonus(item.id),
    };
  }

  private tickOrbit(
    ctx: BattleContext,
    weaponId: string,
    texture: string,
    st: ReturnType<WeaponSystem["stats"]>,
    dmgMul: number,
    now: number,
    extraR: number,
    dt: number,
  ): void {
    const bodies = this.syncOrbit(ctx, weaponId, texture, Math.max(1, st.amount), 68);
    const rad = (68 + extraR) * st.area;
    const hitKey = weaponId;
    for (const orb of bodies) {
      orb.ang += st.speed * dt;
      orb.sprite.setTexture(texture);
      orb.sprite.x = ctx.player.x + Math.cos(orb.ang) * rad;
      orb.sprite.y = ctx.player.y + Math.sin(orb.ang) * rad;
      orb.sprite.rotation = orb.ang;
      const hitR = 22 * st.area;
      for (const obj of ctx.enemies.getChildren()) {
        const en = obj as Enemy;
        if (!en.active) continue;
        const last = en.hitCd[hitKey] ?? 0;
        if (now - last < st.cooldown) continue;
        if (Phaser.Math.Distance.Between(orb.sprite.x, orb.sprite.y, en.x, en.y) < hitR + en.radius) {
          en.hitCd[hitKey] = now;
          ctx.damageEnemy(en, st.damage * dmgMul, orb.sprite.x, orb.sprite.y);
          if (weaponId === "weapon_rubber_duck" && run.flags.pizzaDuck && chance(0.28)) {
            ctx.groundFx.push({
              x: en.x,
              y: en.y,
              r: 32 * st.area,
              dmg: st.damage * 0.4 * dmgMul,
              life: 1.4,
              kind: "puddle",
              tick: 0,
            });
          }
        }
      }
    }
  }

  update(ctx: BattleContext, dt: number): void {
    const now = ctx.now;
    const dmgMul = run.tempDamageMul(now);
    const cdr = run.tempCdr(now);
    this.laser?.clear();
    this.cone?.clear();
    if (run.autoplay) {
      this.laser?.setVisible(false);
      this.cone?.setVisible(false);
    }

    const orbitIds = new Set<string>();

    for (const w of run.weapons) {
      const def = getWeapon(w.id);
      if (!def.implemented) continue;
      const st = this.stats(w);
      const cd = st.cooldown * cdr;
      const t = (this.timers.get(w.id) ?? 0) - dt;
      this.timers.set(w.id, t);

      if (def.behavior === "orbit") {
        orbitIds.add(w.id);
        this.tickOrbit(ctx, w.id, def.sprite, st, dmgMul, now, w.id === "weapon_rubber_duck" ? 18 : 0, dt);
        if (w.id === "weapon_mug" && run.flags.mugTonerPuddles) {
          this.puddleAcc += dt;
          const mug = this.orbits.find((o) => o.weaponId === "weapon_mug");
          if (this.puddleAcc > 0.7 && mug) {
            this.puddleAcc = 0;
            ctx.groundFx.push({
              x: mug.sprite.x,
              y: mug.sprite.y,
              r: 38 * st.area,
              dmg: st.damage * 0.35 * dmgMul,
              life: 2.2,
              kind: "puddle",
              tick: 0,
            });
          }
        }
        continue;
      }

      if (def.behavior === "laser") {
        const range = 205 * st.area;
        const target = ctx.nearestEnemies(1)[0];
        const inRange =
          !!target &&
          Phaser.Math.Distance.Between(ctx.player.x, ctx.player.y, target.x, target.y) <= range;
        const width = (run.flags.ctrlAltBurn && w.id === "weapon_laser_pointer" ? 3.4 : 2) * st.area;
        if (inRange && target && t <= 0) {
          this.timers.set(w.id, cd);
          let dmg = st.damage * dmgMul;
          if (run.flags.ctrlAltBurn) dmg *= 1.25;
          ctx.damageEnemy(target, dmg);
          if (run.flags.ctrlAltBurn) target.applyDot(8 + st.damage * 0.15, 1.6, now);
          this.laserAgg += dmg;
          if (this.laserAgg >= 24) {
            ctx.showDamage(target.x, target.y - 20, Math.round(this.laserAgg));
            this.laserAgg = 0;
          }
        }
        if (inRange && target && !run.autoplay) {
          this.laser?.lineStyle(width, run.flags.ctrlAltBurn ? 0xff6622 : 0xff3355, 0.85);
          this.laser?.beginPath();
          this.laser?.moveTo(ctx.player.x, ctx.player.y);
          this.laser?.lineTo(target.x, target.y);
          this.laser?.strokePath();
        }
        continue;
      }

      if (def.behavior === "cone") {
        const target = ctx.nearestEnemies(1)[0];
        const ang = target
          ? Math.atan2(target.y - ctx.player.y, target.x - ctx.player.x)
          : ctx.player.facing;
        const len = 120 * st.area * (run.flags.shameDeck ? 1.2 : 1);
        const half = 0.42 * st.area * (run.flags.shameDeck ? 1.15 : 1);
        if (!run.autoplay) {
          this.cone?.fillStyle(0xf4d03f, 0.16);
          this.cone?.beginPath();
          this.cone?.moveTo(ctx.player.x, ctx.player.y);
          this.cone?.arc(ctx.player.x, ctx.player.y, len, ang - half, ang + half, false);
          this.cone?.closePath();
          this.cone?.fillPath();
        }
        if (t <= 0) {
          this.timers.set(w.id, cd);
          for (const obj of ctx.enemies.getChildren()) {
            const en = obj as Enemy;
            if (!en.active) continue;
            const dx = en.x - ctx.player.x;
            const dy = en.y - ctx.player.y;
            const dist = Math.hypot(dx, dy);
            if (dist > len + en.radius) continue;
            const a = Math.atan2(dy, dx);
            let diff = a - ang;
            while (diff > Math.PI) diff -= Math.PI * 2;
            while (diff < -Math.PI) diff += Math.PI * 2;
            if (Math.abs(diff) <= half + 0.08) {
              ctx.damageEnemy(en, st.damage * dmgMul, ctx.player.x, ctx.player.y);
              en.slowUntil = Math.max(en.slowUntil, now + 0.28 * st.duration);
            }
          }
        }
        continue;
      }

      if (t > 0) continue;
      this.timers.set(w.id, cd);

      if (def.behavior === "radial") {
        this.fireRadial(ctx, st, dmgMul, now);
      } else if (def.behavior === "ricochet") {
        this.fireRicochet(ctx, st, dmgMul, def.sprite);
      } else if (def.behavior === "nearest_shot") {
        const targets = ctx.nearestEnemies(st.amount);
        for (let i = 0; i < st.amount; i++) {
          const tg = targets[i] ?? targets[0];
          if (!tg) break;
          const ang = Math.atan2(tg.y - ctx.player.y, tg.x - ctx.player.x) + (i - st.amount / 2) * 0.08;
          ctx.fireProjectile({
            x: ctx.player.x,
            y: ctx.player.y,
            vx: Math.cos(ang) * st.speed,
            vy: Math.sin(ang) * st.speed,
            dmg: st.damage * dmgMul,
            pierce: st.pierce,
            life: st.duration,
            texture: def.sprite,
            scale: 0.3 * st.area,
            kind: w.id === "weapon_paper_stack" ? "paper" : "shot",
          });
        }
      } else if (def.behavior === "burst") {
        const targets = ctx.nearestEnemies(3);
        const base = targets[0]
          ? Math.atan2(targets[0].y - ctx.player.y, targets[0].x - ctx.player.x)
          : ctx.player.facing;
        const n = st.amount;
        const spread = w.id === "weapon_business_cards" ? 1.15 : 0.7;
        for (let i = 0; i < n; i++) {
          const a = base + (n === 1 ? 0 : (i / (n - 1) - 0.5) * spread);
          ctx.fireProjectile({
            x: ctx.player.x,
            y: ctx.player.y,
            vx: Math.cos(a) * st.speed,
            vy: Math.sin(a) * st.speed,
            dmg: st.damage * dmgMul,
            pierce: st.pierce,
            life: st.duration,
            texture: def.sprite,
            scale: w.id === "weapon_business_cards" ? 0.28 : 0.26,
            kind: w.id === "weapon_business_cards" ? "card" : "staple",
            slow: w.id === "weapon_business_cards" && run.flags.shameDeck ? 0.9 : 0,
          });
        }
      } else if (def.behavior === "aoe") {
        const p = ctx.densestPoint() ?? { x: ctx.player.x, y: ctx.player.y };
        const rad = 90 * st.area;
        ctx.groundFx.push({ x: p.x, y: p.y, r: rad, dmg: st.damage * dmgMul, life: 0.35, kind: "blast", tick: 99 });
        for (const obj of ctx.enemies.getChildren()) {
          const en = obj as Enemy;
          if (!en.active) continue;
          if (Phaser.Math.Distance.Between(p.x, p.y, en.x, en.y) < rad + en.radius) {
            ctx.damageEnemy(en, st.damage * dmgMul, p.x, p.y);
          }
        }
      }
    }

    this.orbits = this.orbits.filter((o) => {
      if (orbitIds.has(o.weaponId)) return true;
      o.sprite.destroy();
      return false;
    });
  }

  fireRadial(ctx: BattleContext, st: ReturnType<WeaponSystem["stats"]>, dmgMul: number, now: number): void {
    const rad = 118 * st.area;
    ctx.groundFx.push({
      x: ctx.player.x,
      y: ctx.player.y,
      r: rad,
      dmg: st.damage * dmgMul,
      life: 0.28,
      kind: "blast",
      tick: 99,
    });
    for (const obj of ctx.enemies.getChildren()) {
      const en = obj as Enemy;
      if (!en.active) continue;
      if (Phaser.Math.Distance.Between(ctx.player.x, ctx.player.y, en.x, en.y) < rad + en.radius) {
        ctx.damageEnemy(en, st.damage * dmgMul, ctx.player.x, ctx.player.y);
        if (run.flags.ctrlAltBurn) en.applyDot(10 + st.damage * 0.12, 1.8, now);
      }
    }
    const n = Math.max(6, st.amount);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      ctx.fireProjectile({
        x: ctx.player.x,
        y: ctx.player.y,
        vx: Math.cos(a) * 260,
        vy: Math.sin(a) * 260,
        dmg: st.damage * 0.35 * dmgMul,
        pierce: 0,
        life: 0.28,
        texture: "weapon_keyboard",
        scale: 0.22 * st.area,
        kind: "key",
      });
    }
  }

  fireRicochet(ctx: BattleContext, st: ReturnType<WeaponSystem["stats"]>, dmgMul: number, texture: string): void {
    const targets = ctx.nearestEnemies(st.amount);
    const bounces = st.pierce + (run.flags.pizzaDuck ? 2 : 0);
    for (let i = 0; i < st.amount; i++) {
      const tg = targets[i] ?? targets[0];
      const ang = tg
        ? Math.atan2(tg.y - ctx.player.y, tg.x - ctx.player.x) + (i - st.amount / 2) * 0.12
        : ctx.player.facing + i * 0.2;
      ctx.fireProjectile({
        x: ctx.player.x,
        y: ctx.player.y,
        vx: Math.cos(ang) * st.speed,
        vy: Math.sin(ang) * st.speed,
        dmg: st.damage * dmgMul,
        pierce: 0,
        bounce: Math.max(2, bounces),
        life: st.duration,
        texture,
        scale: 0.32 * st.area,
        kind: "pizza",
      });
    }
  }

  onPaperHit(ctx: BattleContext, x: number, y: number, dmg: number): void {
    if (!run.flags.paperStapleMines && !run.flags.autoSnitch) return;
    const p = run.flags.autoSnitch ? 0.38 : 0.28;
    if (!chance(p)) return;
    ctx.groundFx.push({ x, y, r: 34, dmg: dmg * 0.6, life: 2.4, kind: "mine", tick: 0 });
  }

  destroy(): void {
    this.orbits.forEach((m) => m.sprite.destroy());
    this.orbits = [];
    this.laser?.destroy();
    this.cone?.destroy();
  }
}
