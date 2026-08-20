import Phaser from "phaser";
import { BootScene } from "../scenes/BootScene";
import { AutotestScene } from "../scenes/AutotestScene";
import { CatalogScene } from "../scenes/CatalogScene";
import { CharacterSelectScene } from "../scenes/CharacterSelectScene";
import { CorridorScene } from "../scenes/CorridorScene";
import { GameOverScene } from "../scenes/GameOverScene";
import { GameScene } from "../scenes/GameScene";
import { LabsScene } from "../scenes/LabsScene";
import { MainMenuScene } from "../scenes/MainMenuScene";
import { UpgradeScene } from "../scenes/UpgradeScene";

export const gameConfig: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO,
  parent: "app",
  backgroundColor: "#1a1420",
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
    width: 1280,
    height: 720,
  },
  physics: {
    default: "arcade",
    arcade: {
      gravity: { x: 0, y: 0 },
      debug: false,
    },
  },
  scene: [BootScene, MainMenuScene, CatalogScene, LabsScene, AutotestScene, CharacterSelectScene, GameScene, UpgradeScene, CorridorScene, GameOverScene],
  roundPixels: false,
};
