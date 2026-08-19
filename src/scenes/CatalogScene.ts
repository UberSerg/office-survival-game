import Phaser from "phaser";
import { ARTIFACTS } from "../data/artifacts";
import { BOSSES } from "../data/bosses";
import { COMPANIONS } from "../data/companions";
import { ENEMIES } from "../data/enemies";
import { HEROES } from "../data/heroes";
import { SHRINES } from "../data/shrines";
import { SYNERGIES } from "../data/synergies";
import { TOMES } from "../data/tomes";
import { WEAPONS } from "../data/weapons";
import { tex } from "../game/assets";
import { DEBUG_CONFIG } from "../game/debugConfig";

type Tab = "heroes" | "weapons" | "tomes" | "companions" | "enemies" | "shrines" | "artifacts" | "bosses" | "synergies";

interface Card {
  id: string;
  name: string;
  type: string;
  rarity: string;
  desc: string;
  mechanic: string;
  stats: string;
  tags: string;
  sprite?: string;
  syn: string;
}

const TABS: Array<[Tab, string]> = [
  ["heroes", "Герои"],
  ["weapons", "Оружие"],
  ["tomes", "Фолианты"],
  ["companions", "Приспешники"],
  ["enemies", "Враги"],
  ["shrines", "Шрайны"],
  ["artifacts", "Артефакты"],
  ["bosses", "Боссы"],
  ["synergies", "Синергии"],
];

function synFor(id: string): string {
  return SYNERGIES.filter((s) => s.requires.includes(id))
    .map((s) => s.name)
    .join("; ");
}

export class CatalogScene extends Phaser.Scene {
  private tab: Tab = "heroes";
  private cards: Card[] = [];
  private selected = 0;
  private grid!: Phaser.GameObjects.Container;
  private detail!: Phaser.GameObjects.Text;
  private icon?: Phaser.GameObjects.Image;

  constructor() {
    super("CatalogScene");
  }

  create(): void {
    const w = this.scale.width;
    const h = this.scale.height;
    this.cameras.main.setBackgroundColor("#1a1420");
    this.add.text(24, 16, "Каталог ООО «Вампирские Технологии»", {
      fontFamily: "Segoe UI, Arial",
      fontSize: "22px",
      color: "#fff6e8",
      fontStyle: "bold",
    });
    this.add.text(24, 44, DEBUG_CONFIG.forceUnlockAllContent ? "Debug: весь контент открыт" : "Часть позиций ещё на согласовании", {
      fontFamily: "Segoe UI, Arial",
      fontSize: "13px",
      color: "#d7cbb8",
    });

    TABS.forEach(([id, label], i) => {
      const x = 24 + (i % 9) * 138;
      const btn = this.add.rectangle(x, 86, 128, 28, 0x3a2848).setOrigin(0, 0.5).setInteractive({ useHandCursor: true });
      this.add.text(x + 64, 86, label, { fontFamily: "Segoe UI, Arial", fontSize: "12px", color: "#fff6e8" }).setOrigin(0.5);
      btn.on("pointerup", () => {
        this.tab = id;
        this.selected = 0;
        this.refresh();
      });
    });

    const back = this.add.rectangle(w - 90, 28, 140, 36, 0xc9a227).setInteractive({ useHandCursor: true });
    this.add.text(w - 90, 28, "Назад", { fontFamily: "Segoe UI, Arial", fontSize: "16px", color: "#1c1404", fontStyle: "bold" }).setOrigin(0.5);
    back.on("pointerup", () => this.scene.start("MainMenuScene"));

    this.grid = this.add.container(0, 0);
    this.detail = this.add.text(24, h - 150, "", {
      fontFamily: "Segoe UI, Arial",
      fontSize: "14px",
      color: "#efe6d6",
      wordWrap: { width: w - 160 },
    });
    this.refresh();
  }

  private build(): Card[] {
    if (this.tab === "heroes") {
      return HEROES.map((h) => ({
        id: h.id,
        name: h.name,
        type: "Герой",
        rarity: "—",
        desc: h.blurb,
        mechanic: h.trait,
        stats: `старт: ${h.startWeapon}`,
        tags: "",
        sprite: h.sprite,
        syn: synFor(h.startWeapon),
      }));
    }
    if (this.tab === "weapons") {
      return WEAPONS.map((w) => ({
        id: w.id,
        name: w.name,
        type: "Оружие",
        rarity: w.rarity,
        desc: w.desc,
        mechanic: w.mechanic ?? w.behavior,
        stats: `урон ${w.levels[0].damage}  cd ${w.levels[0].cooldown}  pierce ${w.levels[0].pierce}`,
        tags: (w.tags ?? []).join(", "),
        sprite: w.sprite,
        syn: synFor(w.id),
      }));
    }
    if (this.tab === "tomes") {
      return TOMES.map((t) => ({
        id: t.id,
        name: t.name,
        type: "Фолиант",
        rarity: t.rarity,
        desc: t.desc,
        mechanic: t.effect,
        stats: `макс. ур. ${t.maxLevel}`,
        tags: (t.tags ?? []).join(", "),
        sprite: t.sprite,
        syn: synFor(t.id),
      }));
    }
    if (this.tab === "companions") {
      return COMPANIONS.map((c) => ({
        id: c.id,
        name: c.name,
        type: "Приспешник",
        rarity: c.rarity,
        desc: c.desc,
        mechanic: c.mechanic ?? c.behavior,
        stats: `AI: ${c.behavior}`,
        tags: (c.tags ?? []).join(", "),
        sprite: c.sprite,
        syn: synFor(c.id),
      }));
    }
    if (this.tab === "enemies") {
      return ENEMIES.map((e) => ({
        id: e.id,
        name: e.name,
        type: "Враг",
        rarity: e.behavior,
        desc: e.desc ?? "",
        mechanic: e.behavior,
        stats: `HP ${e.hp}  spd ${e.speed}  dmg ${e.damage}  xp ${e.xp}`,
        tags: (e.tags ?? []).join(", "),
        sprite: e.sprite,
        syn: "",
      }));
    }
    if (this.tab === "shrines") {
      return SHRINES.map((s) => ({
        id: s.id,
        name: s.name,
        type: "Шрайн",
        rarity: s.rarity ?? "rare",
        desc: s.effect,
        mechanic: `риск: ${s.sideEffect}`,
        stats: s.mechanic ?? "",
        tags: (s.tags ?? []).join(", "),
        sprite: s.sprite,
        syn: "",
      }));
    }
    if (this.tab === "artifacts") {
      return ARTIFACTS.map((a) => ({
        id: a.id,
        name: a.name,
        type: "Артефакт",
        rarity: a.rarity,
        desc: a.desc,
        mechanic: a.mechanic,
        stats: "уникальный, без уровней",
        tags: (a.tags ?? []).join(", "),
        sprite: a.sprite,
        syn: synFor(a.id),
      }));
    }
    if (this.tab === "bosses") {
      return BOSSES.map((b) => ({
        id: b.id,
        name: b.name,
        type: "Босс",
        rarity: "boss",
        desc: b.desc,
        mechanic: b.attacks.join(", "),
        stats: `HP ${b.maxHealth}  dmg ${b.damage}  spd ${b.moveSpeed}`,
        tags: b.tags.join(", "),
        sprite: b.sprite,
        syn: "",
      }));
    }
    return SYNERGIES.map((s) => ({
      id: s.id,
      name: s.name,
      type: "Синергия",
      rarity: s.implemented ? "on" : "off",
      desc: s.desc,
      mechanic: s.requires.join(" + "),
      stats: s.implemented ? "меняет бой" : "заготовка",
      tags: "",
      syn: s.requires.join(", "),
    }));
  }

  private refresh(): void {
    this.cards = this.build();
    this.grid.removeAll(true);
    const cols = 8;
    this.cards.forEach((c, i) => {
      const col = i % cols;
      const row = Math.floor(i / cols);
      const x = 70 + col * 150;
      const y = 140 + row * 88;
      const box = this.add.rectangle(x, y, 140, 78, i === this.selected ? 0x4a3a20 : 0x2a2230).setStrokeStyle(1, 0xc9a227);
      box.setInteractive({ useHandCursor: true });
      const bits: Phaser.GameObjects.GameObject[] = [box];
      if (c.sprite) {
        bits.push(this.add.image(x - 44, y, tex(this, c.sprite)).setDisplaySize(36, 36));
      }
      bits.push(
        this.add
          .text(x + 12, y, c.name, {
            fontFamily: "Segoe UI, Arial",
            fontSize: "11px",
            color: "#fff6e8",
            wordWrap: { width: 90 },
            align: "left",
          })
          .setOrigin(0.15, 0.5),
      );
      box.on("pointerup", () => {
        this.selected = i;
        this.refresh();
      });
      this.grid.add(bits);
    });
    const c = this.cards[this.selected];
    if (!c) {
      this.detail.setText("");
      return;
    }
    this.icon?.destroy();
    if (c.sprite) {
      this.icon = this.add.image(this.scale.width - 70, this.scale.height - 80, tex(this, c.sprite)).setDisplaySize(72, 72);
    }
    this.detail.setText(
      `${c.name}  ·  ${c.type}  ·  ${c.rarity}\n${c.desc}\nМеханика: ${c.mechanic}\n${c.stats}${c.tags ? `\nТеги: ${c.tags}` : ""}${c.syn ? `\nСинергии: ${c.syn}` : ""}\nСтатус: ${DEBUG_CONFIG.forceUnlockAllContent ? "открыто (debug)" : "открыто"}`,
    );
  }
}
