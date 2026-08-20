import Phaser from "phaser";
import { HEROES } from "../data/heroes";
import { getWeapon } from "../data/weapons";
import { tex } from "../game/assets";
import { resolveVisual } from "../game/v4/visualResolver";
import { run } from "../systems/RunState";

export class CharacterSelectScene extends Phaser.Scene {
  constructor() {
    super("CharacterSelectScene");
  }

  create(): void {
    const w = this.scale.width;
    const h = this.scale.height;
    this.cameras.main.setBackgroundColor("#1a1420");
    this.add
      .text(w / 2, 36, "Выбор страдальца", {
        fontFamily: "Segoe UI, Arial",
        fontSize: "28px",
        color: "#fff6e8",
        fontStyle: "bold",
      })
      .setOrigin(0.5);
    this.add
      .text(w / 2, 72, "Шесть страдальцев. HR всё согласовал — это плохой знак.", {
        fontFamily: "Segoe UI, Arial",
        fontSize: "14px",
        color: "#d7cbb8",
      })
      .setOrigin(0.5);

    HEROES.forEach((hero, i) => {
      const col = i % 3;
      const row = Math.floor(i / 3);
      const x = w / 2 + (col - 1) * 300;
      const y = 220 + row * 250;
      const box = this.add.rectangle(x, y, 270, 220, 0xfffaf2).setStrokeStyle(2, 0x3a2848);
      const vis = resolveVisual(hero.id);
      const portrait = this.add.sprite(x, y - 58, vis?.spriteKey ?? tex(this, hero.sprite)).setScale(vis ? vis.renderScale * 0.85 : 0.55);
      if (vis && this.anims.exists(vis.walk)) portrait.play(vis.walk);
      this.add
        .text(x, y + 8, hero.name, {
          fontFamily: "Segoe UI, Arial",
          fontSize: "15px",
          color: "#23182f",
          fontStyle: "bold",
          align: "center",
          wordWrap: { width: 240 },
        })
        .setOrigin(0.5, 0);
      const wep = getWeapon(hero.startWeapon).name;
      this.add
        .text(x, y + 52, `${hero.trait}\nСтарт: ${wep}`, {
          fontFamily: "Segoe UI, Arial",
          fontSize: "12px",
          color: "#4a4251",
          align: "center",
          wordWrap: { width: 240 },
        })
        .setOrigin(0.5, 0);
      const hit = this.add.rectangle(x, y, 270, 220, 0xffffff, 0.001).setInteractive({ useHandCursor: true });
      hit.on("pointerover", () => box.setStrokeStyle(3, 0xc9a227));
      hit.on("pointerout", () => box.setStrokeStyle(2, 0x3a2848));
      hit.on("pointerup", () => {
        run.start(hero.id);
        this.scene.start("GameScene");
      });
    });
  }
}
