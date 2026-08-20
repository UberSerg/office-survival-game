import { getCompanion } from "../data/companions";
import { getTome } from "../data/tomes";
import { getWeapon } from "../data/weapons";
import Phaser from "phaser";
import { run } from "../systems/RunState";
import { scaleFor } from "../systems/DifficultyScaler";

export class StatsPanel {
  root: Phaser.GameObjects.Container;
  text: Phaser.GameObjects.Text;
  visible = false;

  constructor(scene: Phaser.Scene) {
    const w = 360;
    const h = 420;
    this.root = scene.add.container(16, 110).setScrollFactor(0).setDepth(140);
    const bg = scene.add.rectangle(0, 0, w, h, 0x1a1420, 0.88).setOrigin(0, 0).setStrokeStyle(2, 0xc9a227);
    this.text = scene.add.text(12, 10, "", {
      fontFamily: "Segoe UI, Arial",
      fontSize: "13px",
      color: "#fff6e8",
      lineSpacing: 3,
    });
    this.root.add([bg, this.text]);
    this.root.setVisible(false);
  }

  toggle(force?: boolean): void {
    this.visible = force ?? !this.visible;
    this.root.setVisible(this.visible);
    if (this.visible) this.refresh();
  }

  refresh(): void {
    if (!this.visible) return;
    const s = run.stats;
    const sc = scaleFor(run.roomIndex);
    const weps = run.weapons.map((w) => `${getWeapon(w.id).name} ${w.level}`).join(", ") || "—";
    const comps = run.companions.map((c) => `${getCompanion(c.id).name} ${c.level}`).join(", ") || "—";
    const tomes = run.tomes.map((t) => `${getTome(t.id).name} ${t.level}`).join(", ") || "—";
    const syn = run.activeSynergies.length ? run.activeSynergies.map((s) => s.name).join(", ") : "пока нет";
    this.text.setText(
      [
        "Карточка страдальца  ·  TAB скрыть",
        `HP ${Math.ceil(s.hp)}/${s.maxHp}   ур. ${run.level}`,
        `Скорость ${Math.round(s.moveSpeed)}`,
        `Урон ×${s.damageMultiplier.toFixed(2)}   CDR ×${s.cooldownMultiplier.toFixed(2)}`,
        `Снаряды +${s.projectileCountBonus}   площадь ×${s.areaMultiplier.toFixed(2)}`,
        `Длительность ×${s.durationMultiplier.toFixed(2)}`,
        `Подбор ${Math.round(s.pickupRadius)}   броня ${s.armor}`,
        `Крит ${(s.critChance * 100).toFixed(0)}% ×${s.critMultiplier.toFixed(2)}`,
        `Удача ${s.luck.toFixed(2)}   реген ${s.regen.toFixed(1)}`,
        `Приспешники ×${s.companionPowerMultiplier.toFixed(2)}`,
        `Оружие: ${weps}`,
        `Приспешники: ${comps}`,
        `Фолианты: ${tomes}`,
        `Синергии: ${syn}`,
        `Артефакты ${run.artifacts.length}  ·  комната #${run.roomIndex + 1}  HP×${sc.hp.toFixed(2)}`,
      ].join("\n"),
    );
  }

  destroy(): void {
    this.root.destroy(true);
  }
}
