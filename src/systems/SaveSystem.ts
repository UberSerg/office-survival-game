const KEY = "office-survival-save-v1";

export interface SaveData {
  bestRooms: number;
  paperclips: number;
  lastHero: string;
  runs: number;
}

const empty = (): SaveData => ({ bestRooms: 0, paperclips: 0, lastHero: "hero_clerk", runs: 0 });

export const SaveSystem = {
  load(): SaveData {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return empty();
      return { ...empty(), ...JSON.parse(raw) };
    } catch {
      return empty();
    }
  },
  write(data: SaveData): void {
    localStorage.setItem(KEY, JSON.stringify(data));
  },
  recordRun(roomsCleared: number, paperclips: number, heroId: string): void {
    const s = this.load();
    s.bestRooms = Math.max(s.bestRooms, roomsCleared);
    s.paperclips += paperclips;
    s.lastHero = heroId;
    s.runs += 1;
    this.write(s);
  },
};
