import Phaser from "phaser";
import { artifacts } from "../systems/ArtifactSystem";
import { run } from "../systems/RunState";
import type { BattleContext } from "../systems/BattleContext";

export type ZoneKind = "meeting" | "shock" | "call" | "cone" | "slow" | "burrow";

export interface DangerZone {
  x: number;
  y: number;
  r: number;
  warn: number;
  life: number;
  dmg: number;
  slow: number;
  kind: ZoneKind;
  active: boolean;
}

export class DangerZoneSystem {
  zones: DangerZone[] = [];
  afkT = 0;
  afkPressure = 0;
  lastX = 0;
  lastY = 0;

  reset(): void {
    this.zones = [];
    this.afkT = 0;
    this.afkPressure = 0;
  }

  spawn(x: number, y: number, r: number, dmg: number, kind: ZoneKind, warn = 0.9, life = 3.2, slow = 0): void {
    if (this.zones.length >= 4) return;
    const extra = artifacts.has("artifact_calendar_shard") ? 1.25 : 1;
    this.zones.push({
      x,
      y,
      r,
      warn: warn * extra,
      life: life * extra,
      dmg,
      slow,
      kind,
      active: false,
    });
  }

  updateAfk(ctx: BattleContext, dt: number, moving: boolean): void {
    const body = ctx.player.body as Phaser.Physics.Arcade.Body;
    const spd = body ? Math.hypot(body.velocity.x, body.velocity.y) : 0;
    if (!moving || spd < 10) this.afkT += dt;
    else this.afkT = Math.max(0, this.afkT - dt * 1.6);
    if (this.afkT > 2.2) {
      this.afkPressure = Math.min(3, this.afkPressure + dt * 0.55);
      if (this.zones.length < 4 && Math.random() < dt * (0.22 + this.afkPressure * 0.14)) {
        this.spawn(ctx.player.x + (Math.random() - 0.5) * 110, ctx.player.y + (Math.random() - 0.5) * 110, 58, 10, "meeting", 0.7, 2.6, 0.4);
        if (this.afkPressure > 1.2 && Math.random() < 0.18) ctx.toast("CEO: «Вы замерли. Календарь уже рядом.»");
      }
    } else {
      this.afkPressure = Math.max(0, this.afkPressure - dt * 0.5);
    }
  }

  update(ctx: BattleContext, dt: number): void {
    for (let i = this.zones.length - 1; i >= 0; i--) {
      const z = this.zones[i];
      if (!z.active) {
        z.warn -= dt;
        if (z.warn <= 0) z.active = true;
        continue;
      }
      z.life -= dt;
      const d = Phaser.Math.Distance.Between(ctx.player.x, ctx.player.y, z.x, z.y);
      if (d < z.r + 18) {
        ctx.hurtPlayer(z.dmg * dt, `zone:${z.kind}`);
        if (z.slow > 0) run.playerSlowUntil = Math.max(run.playerSlowUntil, ctx.now + z.slow);
      }
      if (z.life <= 0) this.zones.splice(i, 1);
    }
  }

  draw(g: Phaser.GameObjects.Graphics): void {
    for (const z of this.zones) {
      if (!z.active) {
        g.lineStyle(3, 0xe74c3c, 0.9);
        g.strokeCircle(z.x, z.y, z.r);
        g.fillStyle(0xe74c3c, 0.05);
        g.fillCircle(z.x, z.y, z.r);
      } else {
        const color = z.kind === "shock" ? 0x5dade2 : z.kind === "slow" ? 0xaf7ac5 : 0xc0392b;
        g.lineStyle(2, color, 0.7);
        g.strokeCircle(z.x, z.y, z.r);
        g.fillStyle(color, 0.12);
        g.fillCircle(z.x, z.y, z.r);
      }
    }
  }
}
