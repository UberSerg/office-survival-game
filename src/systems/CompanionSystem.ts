import Phaser from "phaser";
import { getCompanion } from "../data/companions";
import { Companion } from "../entities/Companion";
import type { Enemy } from "../entities/Enemy";
import { chance } from "../utils/random";
import type { BattleContext } from "./BattleContext";
import { run } from "./RunState";

export class CompanionSystem {
  sprites: Companion[] = [];

  sync(ctx: BattleContext): void {
    const ids = run.companions.map((c) => c.id).join(",");
    const have = this.sprites.map((s) => s.def.id).join(",");
    if (ids === have && this.sprites.length === run.companions.length) {
      this.sprites.forEach((s) => {
        const owned = run.companions.find((c) => c.id === s.def.id);
        if (owned) s.level = owned.level;
      });
      return;
    }
    this.sprites.forEach((s) => s.destroy());
    this.sprites = run.companions.map((c, i) => {
      const def = getCompanion(c.id);
      const spr = new Companion(ctx.phaser, ctx.player.x + 30 + i * 10, ctx.player.y, def, c.level);
      spr.orbitAng = i * 2.1;
      return spr;
    });
  }

  update(ctx: BattleContext, dt: number): void {
    this.sync(ctx);
    const pow = run.stats.companionPowerMultiplier * run.stats.damageMultiplier * run.tempDamageMul(ctx.now);
    this.sprites.forEach((c, idx) => {
      c.timer -= dt;
      const followA = idx * 2.1;
      const fx = ctx.player.x + Math.cos(ctx.now + followA) * (42 + idx * 16);
      const fy = ctx.player.y + Math.sin(ctx.now + followA) * (42 + idx * 16);

      if (c.def.behavior === "dog_dash") {
        this.tickDash(ctx, c, fx, fy, pow, dt);
      } else if (c.def.behavior === "cat_pounce") {
        this.tickCat(ctx, c, fx, fy, pow);
      } else if (c.def.behavior === "pigeon_smoke") {
        c.x += (fx + 24 - c.x) * 0.1;
        c.y += (fy - 30 - c.y) * 0.1;
        if (c.timer <= 0) {
          c.timer = Math.max(1.1, 2.2 - c.level * 0.18);
          const dens = ctx.densestPoint() ?? { x: c.x, y: c.y };
          c.x = dens.x;
          c.y = dens.y - 20;
          const r = (70 + c.level * 8) * (run.flags.pigeonShame ? 1.35 : 1);
          ctx.groundFx.push({
            x: dens.x,
            y: dens.y,
            r,
            dmg: (10 + c.level * 4) * pow * (run.flags.pigeonShame ? 1.25 : 1),
            life: 2.4,
            kind: "puddle",
            tick: 0,
          });
          if (run.flags.pigeonShame) {
            for (const obj of ctx.enemies.getChildren()) {
              const en = obj as Enemy;
              if (en.active && Phaser.Math.Distance.Between(dens.x, dens.y, en.x, en.y) < r) {
                en.slowUntil = Math.max(en.slowUntil, ctx.now + 1.2);
              }
            }
          }
        }
      } else if (c.def.behavior === "cactus_orbit") {
        c.orbitAng += (1.8 + c.level * 0.15) * dt * (run.flags.cactusMug ? 1.35 : 1);
        const rad = (54 + c.level * 4) * (run.flags.cactusMug ? 1.25 : 1);
        c.x = ctx.player.x + Math.cos(c.orbitAng) * rad;
        c.y = ctx.player.y + Math.sin(c.orbitAng) * rad;
        if (c.timer <= 0) {
          c.timer = Math.max(0.22, 0.38 - c.level * 0.02);
          const hitR = 26 + c.level * 2;
          const dmg = (8 + c.level * 3) * pow * (run.flags.cactusMug ? 1.3 : 1);
          for (const obj of ctx.enemies.getChildren()) {
            const en = obj as Enemy;
            if (!en.active) continue;
            const last = en.hitCd.cactus ?? 0;
            if (ctx.now - last < 0.28) continue;
            if (Phaser.Math.Distance.Between(c.x, c.y, en.x, en.y) < hitR + en.radius) {
              en.hitCd.cactus = ctx.now;
              ctx.damageEnemy(en, dmg, c.x, c.y);
            }
          }
        }
      } else if (c.def.behavior === "roomba") {
        c.orbitAng += (1.2 + c.level * 0.1) * dt;
        const rad = run.flags.roombaMagnet ? 110 : 80;
        c.x = ctx.player.x + Math.cos(c.orbitAng) * rad;
        c.y = ctx.player.y + Math.sin(c.orbitAng) * rad;
        if (c.timer <= 0) {
          c.timer = run.flags.roombaMagnet ? 0.28 : 0.42;
          for (const obj of ctx.enemies.getChildren()) {
            const en = obj as Enemy;
            if (!en.active) continue;
            if (Phaser.Math.Distance.Between(c.x, c.y, en.x, en.y) < 28 + en.radius) {
              ctx.damageEnemy(en, (10 + c.level * 3) * pow, c.x, c.y);
            }
          }
          const pickups = ctx.pickups.getChildren() as import("../entities/Pickup").Pickup[];
          for (const p of pickups) {
            if (!p.active || p.kind !== "xp") continue;
            if (Phaser.Math.Distance.Between(c.x, c.y, p.x, p.y) < (run.flags.roombaMagnet ? 90 : 50)) {
              p.x += (ctx.player.x - p.x) * 0.35;
              p.y += (ctx.player.y - p.y) * 0.35;
            }
          }
        }
      } else if (c.def.behavior === "drone") {
        c.x += (fx - c.x) * 0.08;
        c.y += (fy - 40 - c.y) * 0.08;
        if (c.timer <= 0) {
          c.timer = run.flags.coffeeRaid ? 2.2 : 3.6;
          ctx.spawnPickup(c.x, c.y, "heal", run.flags.coffeeRaid ? 16 : 10);
          for (const obj of ctx.enemies.getChildren()) {
            const en = obj as Enemy;
            if (en.active && Phaser.Math.Distance.Between(c.x, c.y, en.x, en.y) < 50) {
              ctx.damageEnemy(en, (8 + c.level * 3) * pow * (run.flags.coffeeRaid ? 1.4 : 1));
            }
          }
        }
      } else if (c.def.behavior === "goblin_grid") {
        c.x += (ctx.player.x - 90 - c.x) * 0.06;
        c.y += (ctx.player.y - 40 - c.y) * 0.06;
        if (c.timer <= 0) {
          const excel = run.hasItem("tome_unsaved_excel");
          c.timer = excel ? 1.4 : 2.2;
          const cell = excel ? 56 : 48;
          const dmg = (7 + c.level * 3) * pow * (excel ? 1.3 : 1);
          for (let gx = -2; gx <= 2; gx++) {
            for (let gy = -2; gy <= 2; gy++) {
              if ((gx + gy) % 2 !== 0) continue;
              ctx.groundFx.push({
                x: ctx.player.x + gx * cell,
                y: ctx.player.y + gy * cell,
                r: 22,
                dmg,
                life: 1.1,
                kind: "blast",
                tick: 99,
              });
            }
          }
        }
      } else if (c.def.behavior === "crab_trap") {
        c.x += (fx + Math.sin(ctx.now * 2) * 40 - c.x) * 0.12;
        c.y += (fy - c.y) * 0.12;
        if (c.timer <= 0) {
          c.timer = Math.max(0.9, 1.8 - c.level * 0.1);
          const stapler = run.hasItem("weapon_stapler");
          ctx.groundFx.push({
            x: c.x,
            y: c.y,
            r: stapler ? 44 : 34,
            dmg: (12 + c.level * 4) * pow * (stapler ? 1.35 : 1),
            life: 3.2,
            kind: "mine",
            tick: 0,
          });
        }
      } else if (c.def.behavior === "hamster") {
        c.x += (fx - c.x) * 0.22;
        c.y += (fy - c.y) * 0.22;
        if (c.timer <= 0) {
          c.timer = 2.4;
          if (Math.random() < 0.45) {
            run.stats.moveSpeed *= 1.15;
            ctx.phaser.time.delayedCall(2500, () => {
              run.stats.moveSpeed /= 1.15;
            });
          } else {
            const duck = run.hasItem("weapon_rubber_duck");
            ctx.groundFx.push({
              x: c.x,
              y: c.y,
              r: duck ? 90 : 70,
              dmg: (16 + c.level * 5) * pow,
              life: 0.3,
              kind: "blast",
              tick: 99,
            });
          }
        }
      } else if (c.def.behavior === "pc_aura") {
        c.x += (ctx.player.x - 28 - c.x) * 0.05;
        c.y += (ctx.player.y + 20 - c.y) * 0.05;
        if (c.timer <= 0) {
          const volt = run.hasItem("artifact_server_key");
          c.timer = volt ? 0.28 : 0.4;
          const r = (58 + c.level * 4) * (volt ? 1.4 : 1);
          const dmg = (6 + c.level * 2) * pow * (volt ? 1.35 : 1);
          for (const obj of ctx.enemies.getChildren()) {
            const en = obj as Enemy;
            if (!en.active) continue;
            if (Phaser.Math.Distance.Between(c.x, c.y, en.x, en.y) < r + en.radius) ctx.damageEnemy(en, dmg);
          }
        }
      } else if (c.def.behavior === "printer_homing") {
        c.x += (fx - 20 - c.x) * 0.14;
        c.y += (fy + 18 - c.y) * 0.14;
        if (c.timer <= 0) {
          const snitch = run.flags.autoSnitch;
          c.timer = Math.max(0.55, (snitch ? 1.05 : 1.5) - c.level * 0.1);
          const t = ctx.nearestEnemies(1)[0];
          if (t) {
            const ang = Math.atan2(t.y - c.y, t.x - c.x);
            const spd = 320;
            ctx.fireProjectile({
              x: c.x,
              y: c.y,
              vx: Math.cos(ang) * spd,
              vy: Math.sin(ang) * spd,
              dmg: (12 + c.level * 4) * pow,
              pierce: snitch ? 3 : 1,
              life: 1.6,
              texture: "weapon_paper_stack",
              scale: 0.26,
              kind: "complaint",
              homing: true,
            });
          }
        }
      }
      if (ctx.phaser.cameras.main.visible) c.tickVisual(ctx.now);
    });
  }

  private tickDash(ctx: BattleContext, c: Companion, fx: number, fy: number, pow: number, dt: number): void {
    const rat = c.def.id === "companion_rat_server";
    if (c.dashT > 0) {
      c.dashT -= dt;
      c.x += (c.tx - c.x) * Math.min(1, (rat ? 11 : 8) * dt);
      c.y += (c.ty - c.y) * Math.min(1, (rat ? 11 : 8) * dt);
    } else {
      c.x += (fx - c.x) * 0.12;
      c.y += (fy - c.y) * 0.12;
    }
    if (c.timer <= 0) {
      c.timer = rat ? Math.max(0.7, 1.45 - c.level * 0.14) : Math.max(1.1, 2.4 - c.level * 0.2);
      const prey =
        (ctx.enemies.getChildren() as Enemy[])
          .filter((e) => e.active)
          .sort((a, b) => (rat ? Phaser.Math.Distance.Between(c.x, c.y, a.x, a.y) - Phaser.Math.Distance.Between(c.x, c.y, b.x, b.y) : b.hp - a.hp))[0] ??
        null;
      if (prey) {
        c.tx = prey.x;
        c.ty = prey.y;
        c.dashT = rat ? 0.2 : 0.28;
        const dmg = ((rat ? 14 : 18) + c.level * (rat ? 5 : 6)) * pow;
        ctx.damageEnemy(prey, dmg, c.x, c.y);
        const body = prey.body as Phaser.Physics.Arcade.Body;
        const ang = Math.atan2(prey.y - ctx.player.y, prey.x - ctx.player.x);
        body.setVelocity(Math.cos(ang) * (rat ? 200 : 280), Math.sin(ang) * (rat ? 200 : 280));
        if (run.flags.dogStapleDot && !rat) prey.applyDot(12 + c.level * 3, 2.5, ctx.now);
        if (rat) {
          prey.applyDot((run.flags.cyberRat ? 16 : 8) + c.level * 2, 1.6, ctx.now);
          ctx.groundFx.push({
            x: prey.x,
            y: prey.y,
            r: run.flags.cyberRat ? 48 : 36,
            dmg: (run.flags.cyberRat ? 14 : 8) + c.level * 2,
            life: 2.2,
            kind: "mine",
            tick: 0,
          });
        }
      }
    }
  }

  private tickCat(ctx: BattleContext, c: Companion, fx: number, fy: number, pow: number): void {
    c.x += (fx - c.x) * 0.2;
    c.y += (fy - c.y) * 0.2;
    if (c.timer <= 0) {
      c.timer = Math.max(0.9, 1.8 - c.level * 0.12);
      const foes = (ctx.enemies.getChildren() as Enemy[]).filter((e) => e.active);
      const prey = foes[Math.floor(Math.random() * foes.length)];
      if (prey) {
        c.x = prey.x;
        c.y = prey.y;
        ctx.damageEnemy(prey, (14 + c.level * 5) * pow, c.x, c.y);
        const blast = run.flags.catKeyboard || chance(0.18 + c.level * 0.04);
        if (blast) {
          const r = run.flags.catKeyboard ? 88 : 70;
          const dmg = (20 + c.level * 6) * pow * (run.flags.catKeyboard ? 1.25 : 1);
          ctx.groundFx.push({ x: prey.x, y: prey.y, r, dmg, life: 0.25, kind: "blast", tick: 99 });
          for (const en of foes) {
            if (Phaser.Math.Distance.Between(prey.x, prey.y, en.x, en.y) < r) {
              ctx.damageEnemy(en, dmg);
              if (run.flags.catKeyboard) en.applyDot(7 + c.level * 2, 1.2, ctx.now);
            }
          }
        }
      }
    }
  }

  destroy(): void {
    this.sprites.forEach((s) => s.destroy());
    this.sprites = [];
  }
}
