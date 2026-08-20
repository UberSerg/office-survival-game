import Phaser from "phaser";
import { GAME_TITLE, CEO_QUOTES } from "../game/constants";
import { DEBUG_CONFIG } from "../game/debugConfig";
import { tex } from "../game/assets";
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
        `Рекорд комнат: ${save.bestRooms}   ·   Скрепки: ${save.paperclips}   ·   Забегов: ${save.runs}\nWASD — ходить   ·   E/Пробел — шрайн   ·   TAB — статы   ·   Esc — пауза\nОдна жизнь. Debug-комната: ${DEBUG_CONFIG.roomDurationSeconds} сек. Босс ~${DEBUG_CONFIG.firstBossAtSeconds}с.`,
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

    const catX = w / 2;
    const catY = h / 2 + 110;
    const catBtn = this.add.rectangle(catX, catY, 280, 48, 0x3a2848).setInteractive({ useHandCursor: true });
    if (this.textures.exists("ui_catalog_button_v2")) {
      this.add.image(catX - 110, catY, "ui_catalog_button_v2").setDisplaySize(32, 32);
    }
    this.add
      .text(catX, catY, "КАТАЛОГ", {
        fontFamily: "Segoe UI, Arial",
        fontSize: "18px",
        color: "#fff6e8",
        fontStyle: "bold",
      })
      .setOrigin(0.5);
    catBtn.on("pointerup", () => this.scene.start("CatalogScene"));

    const autoY = h / 2 + 168;
    const autoBtn = this.add.rectangle(catX, autoY, 280, 48, 0x5a3a28).setInteractive({ useHandCursor: true });
    this.add
      .text(catX, autoY, "АВТОТЕСТЫ", {
        fontFamily: "Segoe UI, Arial",
        fontSize: "18px",
        color: "#fff6e8",
        fontStyle: "bold",
      })
      .setOrigin(0.5);
    autoBtn.on("pointerup", () => this.scene.start("AutotestScene"));

    const labY = h / 2 + 226;
    const labBtn = this.add.rectangle(catX, labY, 280, 48, 0x28485a).setInteractive({ useHandCursor: true });
    this.add
      .text(catX, labY, "ЛАБЫ V4", {
        fontFamily: "Segoe UI, Arial",
        fontSize: "18px",
        color: "#fff6e8",
        fontStyle: "bold",
      })
      .setOrigin(0.5);
    labBtn.on("pointerup", () => this.scene.start("LabsScene"));
    void tex;
  }
}
