import type { UpgradeCard } from "../game/types";
import { tex } from "../game/assets";

const RARITY_COLOR: Record<string, string> = {
  common: "#9aa4b2",
  rare: "#5dade2",
  epic: "#af7ac5",
  legendary: "#f4d03f",
};

export function drawUpgradeCards(
  scene: Phaser.Scene,
  cards: UpgradeCard[],
  onPick: (card: UpgradeCard) => void,
): Phaser.GameObjects.Container {
  const w = scene.scale.width;
  const h = scene.scale.height;
  const root = scene.add.container(0, 0).setDepth(200);
  root.add(scene.add.rectangle(w / 2, h / 2, w, h, 0x120c18, 0.78));
  root.add(
    scene.add
      .text(w / 2, 56, "Заявление на повышение", {
        fontFamily: "Segoe UI, Arial",
        fontSize: "28px",
        color: "#fff6e8",
        fontStyle: "bold",
      })
      .setOrigin(0.5),
  );
  root.add(
    scene.add
      .text(w / 2, 92, "Вас повысили. Почти. Выберите ровно одну инициативу.", {
        fontFamily: "Segoe UI, Arial",
        fontSize: "14px",
        color: "#d7cbb8",
      })
      .setOrigin(0.5),
  );

  const cardW = 240;
  const gap = 24;
  const total = cards.length * cardW + (cards.length - 1) * gap;
  const startX = w / 2 - total / 2 + cardW / 2;

  cards.forEach((card, i) => {
    const x = startX + i * (cardW + gap);
    const y = h / 2 + 20;
    const box = scene.add.rectangle(x, y, cardW, 320, 0xfffaf2, 1).setStrokeStyle(3, 0x3a2848);
    const kind = scene.add
      .text(x, y - 140, card.kind.toUpperCase(), {
        fontFamily: "Segoe UI, Arial",
        fontSize: "11px",
        color: RARITY_COLOR[card.rarity],
      })
      .setOrigin(0.5);
    let icon: Phaser.GameObjects.GameObject | null = null;
    if (card.icon) {
      const key = tex(scene, card.icon);
      if (scene.textures.exists(key)) icon = scene.add.image(x, y - 88, key).setDisplaySize(56, 56);
    }
    const title = scene.add
      .text(x, y - 44, card.title, {
        fontFamily: "Segoe UI, Arial",
        fontSize: "16px",
        color: "#23182f",
        fontStyle: "bold",
        align: "center",
        wordWrap: { width: 210 },
      })
      .setOrigin(0.5, 0);
    const desc = scene.add
      .text(x, y + 24, card.desc, {
        fontFamily: "Segoe UI, Arial",
        fontSize: "13px",
        color: "#4a4251",
        align: "center",
        wordWrap: { width: 210 },
      })
      .setOrigin(0.5, 0);
    const meta = scene.add
      .text(x, y + 128, card.levelLabel, {
        fontFamily: "Segoe UI, Arial",
        fontSize: "12px",
        color: "#217346",
      })
      .setOrigin(0.5);
    const hit = scene.add.rectangle(x, y, cardW, 320, 0xffffff, 0.001).setInteractive({ useHandCursor: true });
    hit.on("pointerover", () => box.setStrokeStyle(3, 0xc9a227));
    hit.on("pointerout", () => box.setStrokeStyle(3, 0x3a2848));
    hit.on("pointerup", () => onPick(card));
    root.add([box, kind, title, desc, meta, hit]);
    if (icon) root.add(icon);
  });
  return root;
}
