import Phaser from "phaser";
import { DEATH_QUOTES } from "../game/constants";
import { run } from "../systems/RunState";
import { SaveSystem } from "../systems/SaveSystem";
import { formatTime } from "../utils/math";
import { pick } from "../utils/random";

export class GameOverScene extends Phaser.Scene {
  constructor() {
    super("GameOverScene");
  }

  create(): void {
    SaveSystem.recordRun(run.roomsCleared, run.paperclips, run.heroId);
    const w = this.scale.width;
    const h = this.scale.height;
    this.cameras.main.setBackgroundColor("#1a1420");
    this.add
      .text(w / 2, 70, "Performance Review — Needs Improvement", {
        fontFamily: "Segoe UI, Arial",
        fontSize: "16px",
        color: "#c9a227",
      })
      .setOrigin(0.5);
    this.add
      .text(w / 2, 120, "Испытательный не пройден", {
        fontFamily: "Segoe UI, Arial",
        fontSize: "36px",
        color: "#fff6e8",
        fontStyle: "bold",
      })
      .setOrigin(0.5);
    this.add
      .text(w / 2, 180, pick(DEATH_QUOTES), {
        fontFamily: "Segoe UI, Arial",
        fontSize: "16px",
        color: "#e0c35a",
        align: "center",
        wordWrap: { width: 640 },
      })
      .setOrigin(0.5);

    const syn = run.activeSynergies.map((s) => s.name).join(", ") || "нет";
    this.add
      .text(
        w / 2,
        280,
        `Комнат пройдено: ${run.roomsCleared}\nВремя забега: ${formatTime(run.runTime)}\nУбито: ${run.kills}\nСкрепки: ${run.paperclips}\nСинергии: ${syn}\nГрейд: ${run.level}`,
        {
          fontFamily: "Segoe UI, Arial",
          fontSize: "16px",
          color: "#efe6d6",
          align: "center",
        },
      )
      .setOrigin(0.5, 0);

    const restart = this.add.rectangle(w / 2 - 140, h - 90, 220, 48, 0xc9a227).setInteractive({ useHandCursor: true });
    this.add
      .text(w / 2 - 140, h - 90, "ЕЩЁ РАЗ", {
        fontFamily: "Segoe UI, Arial",
        fontSize: "16px",
        color: "#1c1404",
        fontStyle: "bold",
      })
      .setOrigin(0.5);
    restart.on("pointerup", () => {
      run.start(run.heroId);
      this.scene.start("GameScene");
    });

    const menu = this.add.rectangle(w / 2 + 140, h - 90, 220, 48, 0x3d5a80).setInteractive({ useHandCursor: true });
    this.add
      .text(w / 2 + 140, h - 90, "ГЛАВНОЕ МЕНЮ", {
        fontFamily: "Segoe UI, Arial",
        fontSize: "16px",
        color: "#fff6e8",
        fontStyle: "bold",
      })
      .setOrigin(0.5);
    menu.on("pointerup", () => this.scene.start("MainMenuScene"));
  }
}
