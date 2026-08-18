import Phaser from "phaser";
import type { UpgradeCard } from "../game/types";
import { UpgradeSystem } from "../systems/UpgradeSystem";
import { drawUpgradeCards } from "../ui/UpgradeCards";

export class UpgradeScene extends Phaser.Scene {
  constructor() {
    super("UpgradeScene");
  }

  create(data: { cards: UpgradeCard[]; onDone: () => void }): void {
    const sys = new UpgradeSystem();
    const cards = data.cards?.length ? data.cards : sys.buildCards();
    drawUpgradeCards(this, cards, (card) => {
      sys.apply(card);
      this.scene.stop();
      data.onDone?.();
    });
  }
}
