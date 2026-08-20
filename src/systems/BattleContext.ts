import Phaser from "phaser";
import type { Player } from "../entities/Player";
import type { Enemy } from "../entities/Enemy";
import type { PickupKind } from "../game/types";

export interface GroundFx {
  x: number;
  y: number;
  r: number;
  dmg: number;
  life: number;
  kind: "mine" | "puddle" | "blast";
  tick: number;
}

export interface BattleContext {
  phaser: Phaser.Scene;
  player: Player;
  enemies: Phaser.Physics.Arcade.Group;
  projectiles: Phaser.Physics.Arcade.Group;
  pickups: Phaser.Physics.Arcade.Group;
  groundFx: GroundFx[];
  now: number;
  spawnEnemy(id: string, x?: number, y?: number, elite?: boolean): void;
  spawnPickup(x: number, y: number, kind: PickupKind, value: number): void;
  fireProjectile(opts: {
    x: number;
    y: number;
    vx: number;
    vy: number;
    dmg: number;
    pierce: number;
    life: number;
    texture: string;
    scale: number;
    kind: string;
    homing?: boolean;
    bounce?: number;
    hostile?: boolean;
    slow?: number;
  }): void;
  acquireEnemy(): Enemy | null;
  releaseEnemy(en: Enemy): void;
  releaseProjectile(p: import("../entities/Projectile").Projectile): void;
  releasePickup(p: import("../entities/Pickup").Pickup): void;
  hurtPlayer(amount: number, source?: string): boolean;
  damageEnemy(en: Enemy, dmg: number, hx?: number, hy?: number): void;
  showDamage(x: number, y: number, n: number): void;
  toast(msg: string): void;
  nearestEnemies(n: number): Enemy[];
  densestPoint(): { x: number; y: number } | null;
  spawnDanger(x: number, y: number, r: number, dmg: number, kind: string, warn?: number, life?: number, slow?: number): void;
}
