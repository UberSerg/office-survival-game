import Phaser from "phaser";
import { implementedRooms } from "../data/rooms";
import type { DoorOption } from "../game/types";
import { run } from "../systems/RunState";
import { drawDoorCards } from "../ui/DoorCards";
import { shuffle } from "../utils/random";

export class CorridorScene extends Phaser.Scene {
  constructor() {
    super("CorridorScene");
  }

  create(): void {
    this.cameras.main.setBackgroundColor("#1a1420");
    const rooms = shuffle(implementedRooms().filter((r) => r.id !== run.currentRoomId));
    const extraDoors = run.extraCorridorDoors + (run.artifacts.includes("artifact_vip_pass") ? 1 : 0);
    const pick = (rooms.length >= 3 ? rooms : implementedRooms()).slice(0, 3 + extraDoors);
    const riskBump = run.roomIndex >= 4 ? "Критический" : run.roomIndex >= 2 ? "Высокий" : "Средний";
    const doors: DoorOption[] = pick.map((r) => ({
      roomId: r.id,
      risk: run.roomIndex >= 3 ? riskBump : r.risk,
    }));

    this.add
      .text(this.scale.width / 2, this.scale.height - 36, `Пройдено комнат: ${run.roomsCleared}  ·  следующая будет сложнее`, {
        fontFamily: "Segoe UI, Arial",
        fontSize: "14px",
        color: "#d7cbb8",
      })
      .setOrigin(0.5);

    drawDoorCards(this, doors, (door) => {
      run.roomIndex += 1;
      run.currentRoomId = door.roomId;
      this.scene.start("GameScene");
    });
  }
}
