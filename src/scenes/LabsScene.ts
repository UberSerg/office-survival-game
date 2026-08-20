import Phaser from "phaser";
import { COMPANIONS } from "../data/companions";
import { BOSSES } from "../data/bosses";
import { ENEMIES } from "../data/enemies";
import { HEROES } from "../data/heroes";
import { SHRINES } from "../data/shrines";
import { WEAPONS } from "../data/weapons";
import { ROOMS } from "../data/rooms";
import { tex } from "../game/assets";
import { DEBUG_CONFIG } from "../game/debugConfig";
import { V4_ACTORS, VFX_SHEETS } from "../game/v4/visualCatalog";
import { resolveVisual } from "../game/v4/visualResolver";
import { themeForRoom } from "../systems/RoomVisuals";
import { vfx } from "../systems/VfxSystem";

type LabTab = "heroes" | "enemies" | "bosses" | "companions" | "shrines" | "weapons" | "vfx" | "rooms";

const TABS: Array<[LabTab, string]> = [
  ["heroes", "Герои"],
  ["enemies", "Враги"],
  ["bosses", "Боссы"],
  ["companions", "Приспешники"],
  ["shrines", "Шрайны"],
  ["weapons", "Оружие"],
  ["vfx", "VFX"],
  ["rooms", "Комнаты"],
];

export class LabsScene extends Phaser.Scene {
  private tab: LabTab = "heroes";
  private index = 0;
  private actor?: Phaser.GameObjects.Sprite;
  private shadow?: Phaser.GameObjects.Ellipse;
  private label!: Phaser.GameObjects.Text;
  private hint!: Phaser.GameObjects.Text;

  constructor() {
    super("LabsScene");
  }

  create(): void {
    const w = this.scale.width;
    const h = this.scale.height;
    this.cameras.main.setBackgroundColor("#161018");
    this.add.text(24, 16, "Лаборатории V4", {
      fontFamily: "Segoe UI, Arial",
      fontSize: "22px",
      color: "#fff6e8",
      fontStyle: "bold",
    });
    this.add.text(24, 44, `Шрайнов в комнате: ${DEBUG_CONFIG.shrineCountPerRoom}   ·   FX: ${DEBUG_CONFIG.fxQuality}`, {
      fontFamily: "Segoe UI, Arial",
      fontSize: "13px",
      color: "#d7cbb8",
    });

    TABS.forEach(([id, title], i) => {
      const x = 24 + i * 118;
      const btn = this.add.rectangle(x, 86, 110, 28, 0x3a2848).setOrigin(0, 0.5).setInteractive({ useHandCursor: true });
      this.add.text(x + 55, 86, title, { fontFamily: "Segoe UI, Arial", fontSize: "12px", color: "#fff6e8" }).setOrigin(0.5);
      btn.on("pointerup", () => {
        this.tab = id;
        this.index = 0;
        this.refresh();
      });
    });

    const back = this.add.rectangle(w - 90, 28, 140, 36, 0xc9a227).setInteractive({ useHandCursor: true });
    this.add.text(w - 90, 28, "Назад", { fontFamily: "Segoe UI, Arial", fontSize: "16px", color: "#1c1404", fontStyle: "bold" }).setOrigin(0.5);
    back.on("pointerup", () => this.scene.start("MainMenuScene"));

    this.shadow = this.add.ellipse(w / 2, h / 2 + 70, 90, 28, 0x000000, 0.28);
    this.actor = this.add.sprite(w / 2, h / 2 + 20, "hero_clerk_v2").setScale(0.7);
    this.label = this.add.text(w / 2, h - 90, "", {
      fontFamily: "Segoe UI, Arial",
      fontSize: "16px",
      color: "#fff6e8",
      align: "center",
    }).setOrigin(0.5);
    this.hint = this.add.text(w / 2, h - 56, "← → листать   ·   клик по VFX чтобы проиграть", {
      fontFamily: "Segoe UI, Arial",
      fontSize: "13px",
      color: "#b8ae9e",
    }).setOrigin(0.5);

    vfx.bind(this);
    this.input.keyboard!.on("keydown-LEFT", () => this.shift(-1));
    this.input.keyboard!.on("keydown-RIGHT", () => this.shift(1));
    this.input.on("pointerup", () => {
      if (this.tab !== "vfx") return;
      const id = this.ids()[this.index];
      vfx.play(id, this.scale.width / 2, this.scale.height / 2 + 10, 0.9);
    });
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => vfx.unbind());
    this.refresh();
  }

  private ids(): string[] {
    if (this.tab === "heroes") return HEROES.map((h) => h.id);
    if (this.tab === "enemies") return ENEMIES.map((e) => e.id);
    if (this.tab === "bosses") return BOSSES.map((b) => b.id);
    if (this.tab === "companions") return COMPANIONS.map((c) => c.id);
    if (this.tab === "shrines") return SHRINES.map((s) => s.id);
    if (this.tab === "weapons") return WEAPONS.map((w) => w.id);
    if (this.tab === "vfx") return VFX_SHEETS.map((s) => s.key);
    return ROOMS.map((r) => r.id);
  }

  private shift(dir: number): void {
    const list = this.ids();
    this.index = (this.index + dir + list.length) % list.length;
    this.refresh();
  }

  private refresh(): void {
    const list = this.ids();
    const id = list[this.index];
    const w = this.scale.width;
    const h = this.scale.height;
    if (!this.actor) return;
    this.actor.anims.stop();
    this.actor.setVisible(this.tab !== "rooms");
    this.shadow?.setVisible(this.tab !== "rooms" && this.tab !== "vfx" && this.tab !== "weapons");

    if (this.tab === "vfx") {
      this.actor.setVisible(false);
      this.label.setText(`${id}\nклик — проиграть`);
      return;
    }
    if (this.tab === "rooms") {
      const theme = themeForRoom(id);
      this.cameras.main.setBackgroundColor(theme.bg);
      this.label.setText(`${id}  ·  тема ${theme.id}\nпол: ${theme.floor}`);
      return;
    }
    if (this.tab === "weapons") {
      const wep = WEAPONS.find((x) => x.id === id);
      this.actor.setTexture(tex(this, wep?.sprite ?? id)).setScale(0.7);
      this.label.setText(`${wep?.name ?? id}\nиконка оружия, боевой спрайт пока v2`);
      return;
    }
    if (this.tab === "shrines") {
      const key = tex(this, id);
      this.actor.setTexture(key).setScale(0.55);
      const s = SHRINES.find((x) => x.id === id);
      this.label.setText(`${s?.name ?? id}\nidle glow в бою + burst на активации`);
      return;
    }
    const vis = resolveVisual(id);
    if (vis && this.textures.exists(vis.spriteKey)) {
      this.actor.setTexture(vis.spriteKey).setScale(vis.renderScale * 1.35);
      if (this.anims.exists(vis.walk)) this.actor.play(vis.walk);
      const extra = V4_ACTORS.find((a) => a.actor === vis.actor);
      this.label.setText(`${id}\nактор ${vis.actor}  ·  ${extra?.frames ?? 0} кадров  ·  ${extra?.fps ?? 0} fps`);
    } else {
      this.actor.setTexture(tex(this, id)).setScale(0.7);
      this.label.setText(`${id}\nнет V4-кадров — процедурный fallback`);
    }
  }
}
