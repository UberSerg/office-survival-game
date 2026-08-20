import { getArtifact } from "../data/artifacts";
import { getRoom } from "../data/rooms";
import { roomDuration } from "../game/constants";
import { tex } from "../game/assets";
import { run } from "../systems/RunState";
import { formatTime } from "../utils/math";

export class Hud {
  private root: Phaser.GameObjects.Container;
  private hpText: Phaser.GameObjects.Text;
  private hpBar: Phaser.GameObjects.Rectangle;
  private xpBar: Phaser.GameObjects.Rectangle;
  private xpText: Phaser.GameObjects.Text;
  private timer: Phaser.GameObjects.Text;
  private meta: Phaser.GameObjects.Text;
  private interact: Phaser.GameObjects.Text;
  private arts: Phaser.GameObjects.Image[] = [];
  private artKey = "";
  private hpMaxW = 220;
  private xpMaxW = 260;

  constructor(scene: Phaser.Scene) {
    const ui = scene.add.container(0, 0).setScrollFactor(0).setDepth(100);
    const panel = scene.add.rectangle(0, 0, scene.scale.width, 78, 0x1a1420, 0.72).setOrigin(0, 0);
    this.hpBar = scene.add.rectangle(24, 32, this.hpMaxW, 14, 0xc0392b).setOrigin(0, 0.5);
    const hpBg = scene.add.rectangle(24, 32, this.hpMaxW, 14, 0x3a2430).setOrigin(0, 0.5);
    this.xpBar = scene.add.rectangle(24, 54, this.xpMaxW, 8, 0x3d8bfd).setOrigin(0, 0.5);
    const xpBg = scene.add.rectangle(24, 54, this.xpMaxW, 8, 0x243044).setOrigin(0, 0.5);
    this.hpText = scene.add.text(24, 6, "", { fontFamily: "Segoe UI, Arial", fontSize: "13px", color: "#fff7e8" });
    this.xpText = scene.add.text(260, 46, "", { fontFamily: "Segoe UI, Arial", fontSize: "11px", color: "#d7cbb8" });
    this.timer = scene.add
      .text(scene.scale.width / 2, 10, "", {
        fontFamily: "Segoe UI, Arial",
        fontSize: "26px",
        color: "#fff7e8",
        fontStyle: "bold",
      })
      .setOrigin(0.5, 0);
    this.meta = scene.add
      .text(scene.scale.width - 20, 10, "", {
        fontFamily: "Segoe UI, Arial",
        fontSize: "13px",
        color: "#fff7e8",
        align: "right",
      })
      .setOrigin(1, 0);
    this.interact = scene.add
      .text(scene.scale.width / 2, scene.scale.height - 36, "", {
        fontFamily: "Segoe UI, Arial",
        fontSize: "15px",
        color: "#ffe08a",
        align: "center",
      })
      .setOrigin(0.5, 0);
    const statsBtn = scene.textures.exists("ui_stats_button_v2")
      ? scene.add.image(scene.scale.width - 36, scene.scale.height - 36, "ui_stats_button_v2").setDisplaySize(32, 32).setInteractive({ useHandCursor: true })
      : scene.add.rectangle(scene.scale.width - 36, scene.scale.height - 36, 32, 32, 0xc9a227).setInteractive({ useHandCursor: true });
    statsBtn.on("pointerup", () => scene.events.emit("toggle-stats"));
    const dbgBtn = scene.textures.exists("ui_debug_button_v2")
      ? scene.add.image(scene.scale.width - 76, scene.scale.height - 36, "ui_debug_button_v2").setDisplaySize(28, 28).setInteractive({ useHandCursor: true })
      : scene.add.rectangle(scene.scale.width - 76, scene.scale.height - 36, 28, 28, 0x3a2848).setInteractive({ useHandCursor: true });
    dbgBtn.on("pointerup", () => scene.events.emit("toggle-debug"));
    ui.add([panel, hpBg, this.hpBar, xpBg, this.xpBar, this.hpText, this.xpText, this.timer, this.meta, this.interact, statsBtn, dbgBtn]);
    this.hpBar.setDepth(1);
    this.root = ui;
  }

  setInteract(text: string): void {
    this.interact.setText(text);
  }

  update(roomTime: number, kills: number): void {
    const dur = roomDuration() + run.extraRoomTime;
    const left = Math.max(0, dur - roomTime);
    const hpW = (run.stats.hp / Math.max(1, run.stats.maxHp)) * this.hpMaxW;
    this.hpBar.width = Math.max(0, hpW);
    const need = run.xpNeed();
    this.xpBar.width = (run.xp / need) * this.xpMaxW;
    this.hpText.setText(`HP ${Math.ceil(Math.max(0, run.stats.hp))}/${run.stats.maxHp}`);
    this.xpText.setText(`Ур. ${run.level}  ${Math.floor(run.xp)}/${need}`);
    this.timer.setText(formatTime(left));
    const room = getRoom(run.currentRoomId);
    this.meta.setText(`${room.name}\n#${run.roomIndex + 1}  ·  убито ${kills}  ·  скрепки ${run.paperclips}`);
    const key = run.artifacts.join(",");
    if (key !== this.artKey) {
      this.artKey = key;
      this.arts.forEach((a) => a.destroy());
      this.arts = run.artifacts.slice(0, 8).map((id, i) => {
        const def = getArtifact(id);
        return this.root.scene.add
          .image(20 + i * 32, this.root.scene.scale.height - 22, tex(this.root.scene, def.sprite))
          .setDisplaySize(24, 24)
          .setScrollFactor(0)
          .setDepth(101);
      });
    }
  }

  destroy(): void {
    this.arts.forEach((a) => a.destroy());
    this.root.destroy(true);
  }
}
