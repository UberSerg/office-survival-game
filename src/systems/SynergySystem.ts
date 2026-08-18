import type { SynergyDef } from "../game/types";
import { run } from "./RunState";

export class SynergySystem {
  private known = new Set<string>();

  refresh(): void {
    run.refreshSynergies();
  }

  /** Сверяет лоадаут после апгрейда и возвращает только новые синергии. */
  checkAfterUpgrade(): SynergyDef[] {
    const before = new Set(run.activeSynergies.map((s) => s.id));
    this.refresh();
    const unlocked = run.activeSynergies.filter((s) => !before.has(s.id) && !this.known.has(s.id));
    for (const s of unlocked) this.known.add(s.id);
    for (const s of run.activeSynergies) this.known.add(s.id);
    return unlocked;
  }

  reset(): void {
    this.known.clear();
    this.refresh();
    for (const s of run.activeSynergies) this.known.add(s.id);
  }
}
