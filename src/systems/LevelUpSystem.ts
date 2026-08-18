import { SynergySystem } from "./SynergySystem";
import { run } from "./RunState";

/** Явная очередь level-up: RunState копит, эта система отдаёт карточки по одной. */
export class LevelUpSystem {
  remaining(): number {
    return run.pendingLevelUps;
  }

  hasPending(): boolean {
    return this.remaining() > 0;
  }

  consume(): boolean {
    if (run.pendingLevelUps <= 0) return false;
    run.pendingLevelUps -= 1;
    return true;
  }

  afterChoice(synergies: SynergySystem): ReturnType<SynergySystem["checkAfterUpgrade"]> {
    this.consume();
    return synergies.checkAfterUpgrade();
  }
}
