import Phaser from "phaser";
import { GAME_TITLE, CEO_QUOTES } from "../game/constants";
import { SaveSystem } from "../systems/SaveSystem";
import { pick } from "../utils/random";

export class MainMenuScene extends Phaser.Scene {
  constructor() {
    super("MainMenuScene");
  }

  create(): void {
    const w = this.scale.width;
    const h = this.scale.height;
    this.cameras.main.setBackgroundColor("#1a1420");
    this.add.rectangle(w / 2, h / 2, w, h, 0x1a1420);
    this.add
      .text(w / 2, 70, "ООО «Вампирские Технологии»", {
        fontFamily: "Segoe UI, Arial",
        fontSize: "14px",
        color: "#c9a227",
      })
      .setOrigin(0.5);
    this.add
      .text(w / 2, 130, GAME_TITLE, {
        fontFamily: "Segoe UI, Arial",
        fontSize: "42px",
        color: "#fff6e8",
        fontStyle: "bold",
        align: "center",
        wordWrap: { width: w - 80 },
      })
      .setOrigin(0.5);
    this.add
      .text(w / 2, 210, "Bullet-heaven про офис, из которого нельзя выйти. Перерыв отменён.", {
        fontFamily: "Segoe UI, Arial",
        fontSize: "16px",
        color: "#d7cbb8",
      })
      .setOrigin(0.5);

    const save = SaveSystem.load();
    this.add
      .text(
        w / 2,
        270,
        `Рекорд комнат: ${save.bestRooms}   ·   Скрепки: ${save.paperclips}   ·   Забегов: ${save.runs}\nWASD — ходить   ·   E/Пробел — шрайн   ·   Esc — пауза\nОдна жизнь. Debug-комната: 90 секунд (релиз — 10 минут).`,
        {
          fontFamily: "Segoe UI, Arial",
          fontSize: "14px",
          color: "#b8ae9e",
          align: "center",
        },
      )
      .setOrigin(0.5);

    this.add
      .text(w / 2, h - 90, `CEO: «${pick(CEO_QUOTES)}»`, {
        fontFamily: "Segoe UI, Arial",
        fontSize: "14px",
        color: "#e0c35a",
        align: "center",
        wordWrap: { width: 700 },
      })
      .setOrigin(0.5);

    const btn = this.add
      .rectangle(w / 2, h / 2 + 40, 280, 56, 0xc9a227)
      .setInteractive({ useHandCursor: true });
    const label = this.add
      .text(w / 2, h / 2 + 40, "ВЫЙТИ НА РАБОТУ", {
        fontFamily: "Segoe UI, Arial",
        fontSize: "18px",
        color: "#1c1404",
        fontStyle: "bold",
      })
      .setOrigin(0.5);
    btn.on("pointerup", () => this.scene.start("CharacterSelectScene"));
    void label;
  }
}
