import Phaser from "phaser";
import { DEBUG_CONFIG } from "../game/debugConfig";
import type { Enemy } from "../entities/Enemy";

export class BossHealthBar {
  root: Phaser.GameObjects.Container;
  bar: Phaser.GameObjects.Rectangle;
  name: Phaser.GameObjects.Text;
  maxW = 420;

  constructor(scene: Phaser.Scene) {
    const x = scene.scale.width / 2;
    this.root = scene.add.container(x, 88).setScrollFactor(0).setDepth(130);
    const warn = scene.textures.exists("ui_boss_warning_v2")
      ? scene.add.image(-230, 0, "ui_boss_warning_v2").setDisplaySize(28, 28)
      : scene.add.rectangle(-230, 0, 28, 28, 0xc0392b);
    const bg = scene.add.rectangle(0, 18, this.maxW, 14, 0x3a2430).setOrigin(0.5, 0.5);
    this.bar = scene.add.rectangle(-this.maxW / 2, 18, this.maxW, 14, 0xc0392b).setOrigin(0, 0.5);
    this.name = scene.add
      .text(0, -4, "", { fontFamily: "Segoe UI, Arial", fontSize: "14px", color: "#ffe08a", fontStyle: "bold" })
      .setOrigin(0.5, 1);
    this.root.add([warn, bg, this.bar, this.name]);
    this.root.setVisible(false);
  }

  update(boss: Enemy | null, label: string): void {
    if (!boss || !boss.active) {
      this.root.setVisible(false);
      return;
    }
    this.root.setVisible(true);
    this.name.setText(label);
    this.bar.width = Math.max(4, (boss.hp / Math.max(1, boss.maxHp)) * this.maxW);
  }

  destroy(): void {
    this.root.destroy(true);
  }
}

export class DebugOverlay {
  text: Phaser.GameObjects.Text;

  constructor(scene: Phaser.Scene) {
    this.text = scene.add
      .text(scene.scale.width - 16, 110, "", {
        fontFamily: "Consolas, monospace",
        fontSize: "12px",
        color: "#9fe8a0",
        align: "right",
      })
      .setOrigin(1, 0)
      .setScrollFactor(0)
      .setDepth(120);
    this.text.setVisible(DEBUG_CONFIG.showDebugOverlay && DEBUG_CONFIG.enabled);
  }

  toggle(): void {
    this.text.setVisible(!this.text.visible);
  }

  update(info: {
    roomTime: number;
    enemies: number;
    projectiles: number;
    budget: number;
    rate: number;
    bossIn: number;
    afk: number;
  }): void {
    if (!this.text.visible) return;
    this.text.setText(
      [
        "DEBUG overlay",
        `t ${info.roomTime.toFixed(1)}s  spawn ${info.rate.toFixed(2)}s`,
        `enemies ${info.enemies}  proj ${info.projectiles}`,
        `budget ${info.budget.toFixed(0)}  AFK ${info.afk.toFixed(2)}`,
        `boss in ${Math.max(0, info.bossIn).toFixed(0)}s`,
      ].join("\n"),
    );
  }

  destroy(): void {
    this.text.destroy();
  }
}
