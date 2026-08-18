import Phaser from "phaser";
import { getEnemy } from "../data/enemies";
import { getRoom } from "../data/rooms";
import { MAX_ENEMIES, WORLD_HEIGHT, WORLD_WIDTH } from "../game/constants";
import type { Enemy } from "../entities/Enemy";
import { chance, pick, rand } from "../utils/random";
import type { BattleContext } from "./BattleContext";
import { scaleFor } from "./DifficultyScaler";
import { run } from "./RunState";

export class EnemySpawner {
  acc = 0;
  pulseUntil = 0;
  heatUntil = 0;

  spawnOne(ctx: BattleContext, id: string, x?: number, y?: number, elite?: boolean): Enemy | null {
    const group = ctx.enemies;
    if (group.countActive(true) >= MAX_ENEMIES && id !== "enemy_lawyer_guard") return null;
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
    const makeElite = elite ?? chance(sc.elite);
    let xpMul = room.modifierId === "tank_xp" ? 1.35 : 1;
    en.spawn(px, py, def, sc.hp, sc.speed, sc.dmg, makeElite);
    en.xp = Math.round(en.xp * sc.xp * xpMul);
    return en;
  }

  update(ctx: BattleContext, dt: number, moving: boolean): void {
    const room = getRoom(run.currentRoomId);
    const sc = scaleFor(run.roomIndex);
    const rate = Math.max(0.1, 0.55 / (sc.spawn * run.extraSpawnMul));
    this.acc += dt;
    const n = run.roomIndex >= 4 ? 3 : run.roomIndex >= 2 ? 2 : 1;
    if (this.acc >= rate) {
      this.acc = 0;
      for (let i = 0; i < n; i++) {
        let id = pick(room.enemies);
        if (room.modifierId === "tank_xp" && chance(0.35)) id = "enemy_paper_golem";
        if (room.modifierId === "ceo_desk" && chance(0.12)) id = "enemy_lawyer_guard";
        if (room.modifierId === "ceo_desk" && chance(0.1)) id = "enemy_printer_prophet";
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
    for (const en of list) {
      if (!en.active) continue;
      let spd = en.moveSpeed;
      if (now < this.pulseUntil || now < this.heatUntil) spd *= 1.35;
      if (room.modifierId === "stand_still" && !moving) spd *= 1.55;
      if (room.modifierId === "hungry" && en.defId === "enemy_intern_coffee") spd *= 1.2;
      if (now < en.slowUntil || now < run.enemySlowUntil) spd *= 0.5;
      if (aura > 0 && Phaser.Math.Distance.Between(en.x, en.y, ctx.player.x, ctx.player.y) < aura) {
        spd *= 0.62;
        en.slowUntil = Math.max(en.slowUntil, now + 0.15);
      }
      const dx = ctx.player.x - en.x;
      const dy = ctx.player.y - en.y;
      const l = Math.hypot(dx, dy) || 1;
      let vx = (dx / l) * spd;
      let vy = (dy / l) * spd;
      if (en.erratic) {
        vx += Math.sin(now * 6 + en.x * 0.01) * 40;
        vy += Math.cos(now * 5 + en.y * 0.01) * 40;
      }
      if (en.ranged) {
        const prefer = 240;
        if (l < prefer) {
          vx = -(dx / l) * spd * 0.7;
          vy = -(dy / l) * spd * 0.7;
        } else if (l < prefer + 40) {
          vx *= 0.15;
          vy *= 0.15;
        }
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
            texture: "weapon_toner",
            scale: 0.2,
            kind: "ink",
            hostile: true,
          });
        }
      }
      const body = en.body as Phaser.Physics.Arcade.Body;
      body.setVelocity(vx, vy);
      if (en.dotUntil > now) {
        ctx.damageEnemy(en, en.dotDps * dt);
      }
      if (en.hitFlash > 0) {
        en.hitFlash -= dt;
        en.setTint(0xffffff);
      }
    }
  }
}
