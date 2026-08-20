import Phaser from "phaser";
import { gameConfig } from "./game/GameConfig";
import { autotest } from "./systems/AutotestSession";

const game = new Phaser.Game(gameConfig);

type AutotestOpts = { count?: number; speed?: number; heroId?: string; policy?: "random" | "owned"; maxTime?: number };

const win = window as unknown as {
  game: Phaser.Game;
  __pendingAutotest?: AutotestOpts;
  __lastErr?: string;
  officeAutotest: {
    start: (opts?: AutotestOpts) => void;
    busy: () => boolean;
    progress: () => { done: number; total: number };
    report: () => string;
    digest: () => ReturnType<typeof autotest.digest>;
    pump: (steps?: number) => number;
  };
};

window.onerror = (msg) => {
  win.__lastErr = String(msg);
};

win.game = game;
win.officeAutotest = {
  start(opts = {}) {
    win.__pendingAutotest = opts;
    ["MainMenuScene", "CatalogScene", "LabsScene", "CharacterSelectScene", "UpgradeScene", "CorridorScene", "GameOverScene"].forEach(
      (key) => {
        if (game.scene.isActive(key) || game.scene.isPaused(key)) game.scene.stop(key);
      },
    );
    try {
      if (game.scene.getScene("GameScene")) game.scene.stop("GameScene");
    } catch {
      /* SHUTDOWN физики уже охраняется */
    }
    if (game.scene.isActive("AutotestScene")) {
      game.events.emit("autotest-run", opts);
      win.__pendingAutotest = undefined;
    } else {
      game.scene.start("AutotestScene");
    }
  },
  busy: () => autotest.running,
  progress: () => ({ done: autotest.doneCount, total: autotest.jobs.length }),
  report: () => (autotest.results.length ? autotest.buildReport() : ""),
  digest: () => autotest.digest(),
  pump(steps = 40) {
    const t0 = performance.now();
    for (let i = 0; i < steps; i++) game.step(t0 + i * 16.67, 16.67);
    return autotest.doneCount;
  },
};
