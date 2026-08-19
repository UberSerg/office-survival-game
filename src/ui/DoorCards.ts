import { getEnemy } from "../data/enemies";
import { getRoom } from "../data/rooms";
import type { DoorOption } from "../game/types";

export function drawDoorCards(
  scene: Phaser.Scene,
  doors: DoorOption[],
  onPick: (door: DoorOption) => void,
): Phaser.GameObjects.Container {
  const w = scene.scale.width;
  const h = scene.scale.height;
  const root = scene.add.container(0, 0);
  root.add(
    scene.add
      .text(w / 2, 48, "Коридор бесконечных согласований", {
        fontFamily: "Segoe UI, Arial",
        fontSize: "28px",
        color: "#fff6e8",
        fontStyle: "bold",
      })
      .setOrigin(0.5),
  );
  root.add(
    scene.add
        .text(w / 2, 88, "Двери. Все ведут к страданию. Выберите формат.", {
        fontFamily: "Segoe UI, Arial",
        fontSize: "14px",
        color: "#d7cbb8",
      })
      .setOrigin(0.5),
  );

  const cardW = doors.length > 3 ? 210 : 280;
  const gap = doors.length > 3 ? 14 : 22;
  const total = doors.length * cardW + (doors.length - 1) * gap;
  const startX = w / 2 - total / 2 + cardW / 2;

  doors.forEach((door, i) => {
    const room = getRoom(door.roomId);
    const x = startX + i * (cardW + gap);
    const y = h / 2 + 24;
    const box = scene.add.rectangle(x, y, cardW, 360, 0xfffaf2).setStrokeStyle(3, 0x3a2848);
    const names = room.enemies.map((id) => getEnemy(id).name).join(", ");
    const title = scene.add
      .text(x, y - 150, room.name, {
        fontFamily: "Segoe UI, Arial",
        fontSize: "18px",
        color: "#23182f",
        fontStyle: "bold",
        align: "center",
        wordWrap: { width: 250 },
      })
      .setOrigin(0.5, 0);
    const body = scene.add
      .text(
        x,
        y - 70,
        `Риск: ${door.risk}\n\nВраги: ${names}\n\nМодификатор: ${room.modifier}\n\nНаграда: ${room.reward}\n\n«${room.joke}»`,
        {
          fontFamily: "Segoe UI, Arial",
          fontSize: "13px",
          color: "#4a4251",
          align: "center",
          wordWrap: { width: 250 },
        },
      )
      .setOrigin(0.5, 0);
    const hit = scene.add.rectangle(x, y, cardW, 360, 0xffffff, 0.001).setInteractive({ useHandCursor: true });
    hit.on("pointerover", () => box.setStrokeStyle(3, 0xc9a227));
    hit.on("pointerout", () => box.setStrokeStyle(3, 0x3a2848));
    hit.on("pointerup", () => onPick(door));
    root.add([box, title, body, hit]);
  });
  return root;
}
