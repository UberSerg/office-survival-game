import { getArtifact } from "../data/artifacts";
import { getCompanion } from "../data/companions";
import { getRoom } from "../data/rooms";
import { getWeapon } from "../data/weapons";
import { TOME_SLOTS, USE_DEBUG_ROOM_DURATION, WEAPON_SLOTS, roomDuration } from "../game/constants";
import { DEBUG_CONFIG } from "../game/debugConfig";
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
  private slots: Phaser.GameObjects.Text;
  private syn: Phaser.GameObjects.Text;
  private interact: Phaser.GameObjects.Text;
  private arts: Phaser.GameObjects.Image[] = [];
  private artKey = "";
  private hpMaxW = 220;
  private xpMaxW = 260;

  constructor(scene: Phaser.Scene) {
    const ui = scene.add.container(0, 0).setScrollFactor(0).setDepth(100);
    const panel = scene.add.rectangle(0, 0, scene.scale.width, 92, 0x1a1420, 0.72).setOrigin(0, 0);
    this.hpBar = scene.add.rectangle(24, 36, this.hpMaxW, 14, 0xc0392b).setOrigin(0, 0.5);
    const hpBg = scene.add.rectangle(24, 36, this.hpMaxW, 14, 0x3a2430).setOrigin(0, 0.5);
    this.xpBar = scene.add.rectangle(24, 62, this.xpMaxW, 10, 0x3d8bfd).setOrigin(0, 0.5);
    const xpBg = scene.add.rectangle(24, 62, this.xpMaxW, 10, 0x243044).setOrigin(0, 0.5);
    this.hpText = scene.add.text(24, 8, "", { fontFamily: "Segoe UI, Arial", fontSize: "13px", color: "#fff7e8" });
    this.xpText = scene.add.text(24, 72, "", { fontFamily: "Segoe UI, Arial", fontSize: "11px", color: "#d7cbb8" });
    this.timer = scene.add
      .text(scene.scale.width / 2, 12, "", {
        fontFamily: "Segoe UI, Arial",
        fontSize: "28px",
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
    this.slots = scene.add.text(16, scene.scale.height - 78, "", {
      fontFamily: "Segoe UI, Arial",
      fontSize: "12px",
      color: "#efe6d6",
    });
    this.syn = scene.add
      .text(scene.scale.width - 16, scene.scale.height - 70, "", {
        fontFamily: "Segoe UI, Arial",
        fontSize: "12px",
        color: "#e0c35a",
        align: "right",
        wordWrap: { width: 360 },
      })
      .setOrigin(1, 1);
    this.interact = scene.add
      .text(scene.scale.width / 2, scene.scale.height - 118, "", {
        fontFamily: "Segoe UI, Arial",
        fontSize: "14px",
        color: "#ffe08a",
        align: "center",
        wordWrap: { width: 640 },
      })
      .setOrigin(0.5, 0);
    const statsBtn = scene.textures.exists("ui_stats_button_v2")
      ? scene.add.image(scene.scale.width - 48, scene.scale.height - 120, "ui_stats_button_v2").setDisplaySize(40, 40).setInteractive({ useHandCursor: true })
      : scene.add.rectangle(scene.scale.width - 48, scene.scale.height - 120, 40, 40, 0xc9a227).setInteractive({ useHandCursor: true });
    statsBtn.on("pointerup", () => scene.events.emit("toggle-stats"));
    ui.add([panel, hpBg, this.hpBar, xpBg, this.xpBar, this.hpText, this.xpText, this.timer, this.meta, this.slots, this.syn, this.interact, statsBtn]);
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
    this.hpText.setText(`HP ${Math.ceil(Math.max(0, run.stats.hp))}/${run.stats.maxHp}   ОДНА ЖИЗНЬ`);
    this.xpText.setText(`Ур. ${run.level}  ·  опыт ${Math.floor(run.xp)}/${need}`);
    this.timer.setText(formatTime(left));
    const room = getRoom(run.currentRoomId);
    const debug = USE_DEBUG_ROOM_DURATION ? `  · debug ${DEBUG_CONFIG.roomDurationSeconds}с` : "";
    this.meta.setText(
      `${room.name}\nКомната #${run.roomIndex + 1}${debug}\nУбито: ${kills}\nСкрепки: ${run.paperclips}`,
    );
    const weps = [
      ...run.weapons.map((w) => {
        const d = getWeapon(w.id);
        return `${d.name} ${w.level}`;
      }),
      ...run.companions.map((c) => {
        const d = getCompanion(c.id);
        return `${d.name} ${c.level}`;
      }),
    ];
    while (weps.length < WEAPON_SLOTS) weps.push("—");
    const tomes = run.tomes.map((t) => `${t.id.replace("tome_", "")} ${t.level}`);
    while (tomes.length < TOME_SLOTS) tomes.push("—");
    this.slots.setText(`Оружие/приспешники:\n${weps.slice(0, 6).join("  ·  ")}\nФолианты: ${tomes.slice(0, 6).join("  ·  ")}`);
    this.syn.setText(
      run.activeSynergies.length
        ? "Синергии:\n" + run.activeSynergies.map((s) => s.name).join("\n")
        : "Синергии: пока нет\nСоберите пары канцелярии",
    );
    const key = run.artifacts.join(",");
    if (key !== this.artKey) {
      this.artKey = key;
      this.arts.forEach((a) => a.destroy());
      this.arts = run.artifacts.slice(0, 8).map((id, i) => {
        const def = getArtifact(id);
        return this.root.scene.add
          .image(20 + i * 36, this.root.scene.scale.height - 24, tex(this.root.scene, def.sprite))
          .setDisplaySize(28, 28)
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
