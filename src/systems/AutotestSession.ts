import { getCompanion } from "../data/companions";
import { HEROES, getHero } from "../data/heroes";
import { getTome } from "../data/tomes";
import { getWeapon } from "../data/weapons";
import { formatTime } from "../utils/math";
import { run } from "./RunState";

export type AutotestOutcome = "death" | "time_cap" | "room_cap" | "abort";
export type AutotestPolicy = "random" | "owned";

export interface AutotestRunResult {
  index: number;
  heroId: string;
  heroName: string;
  outcome: AutotestOutcome;
  deathKind: string;
  deathSource: string;
  time: number;
  roomsCleared: number;
  roomId: string;
  level: number;
  kills: number;
  paperclips: number;
  damageDealt: number;
  damageTaken: number;
  bossReached: boolean;
  bossKilled: boolean;
  weapons: string[];
  tomes: string[];
  companions: string[];
  synergies: string[];
  picks: string[];
  shrines: string[];
}

export interface AutotestJob {
  index: number;
  heroId: string;
  status: "queued" | "running" | "done";
  result?: AutotestRunResult;
}

export interface AutotestLive {
  time: number;
  hp: number;
  maxHp: number;
  level: number;
  kills: number;
  enemies: number;
  roomId: string;
  roomsCleared: number;
}

function mean(xs: number[]): number {
  if (!xs.length) return 0;
  return xs.reduce((a, b) => a + b, 0) / xs.length;
}

function percentile(xs: number[], p: number): number {
  if (!xs.length) return 0;
  const s = xs.slice().sort((a, b) => a - b);
  const i = (s.length - 1) * p;
  const lo = Math.floor(i);
  const hi = Math.ceil(i);
  if (lo === hi) return s[lo];
  return s[lo] * (hi - i) + s[hi] * (i - lo);
}

function fmt(n: number, d = 1): string {
  return n.toFixed(d);
}

function countMap(items: string[]): [string, number][] {
  const m = new Map<string, number>();
  for (const x of items) m.set(x, (m.get(x) ?? 0) + 1);
  return [...m.entries()].sort((a, b) => b[1] - a[1]);
}

export class AutotestSession {
  jobs: AutotestJob[] = [];
  speed = 10;
  policy: AutotestPolicy = "random";
  heroFilter = "all";
  maxRooms = 2;
  maxTime = 300;
  aborted = false;
  running = false;
  live: AutotestLive | null = null;
  lastHitKind = "none";
  lastHitSource = "none";
  damageDealt = 0;
  damageTaken = 0;
  bossReached = false;
  bossKilled = false;
  picks: string[] = [];
  shrines: string[] = [];

  get current(): AutotestJob | undefined {
    return this.jobs.find((j) => j.status === "running");
  }

  get doneCount(): number {
    return this.jobs.filter((j) => j.status === "done").length;
  }

  get results(): AutotestRunResult[] {
    return this.jobs.map((j) => j.result).filter((r): r is AutotestRunResult => !!r);
  }

  configure(opts: { count: number; heroId: string; speed: number; policy: AutotestPolicy; maxTime?: number }): void {
    this.speed = opts.speed;
    this.policy = opts.policy;
    this.heroFilter = opts.heroId;
    if (typeof opts.maxTime === "number" && opts.maxTime > 0) this.maxTime = opts.maxTime;
    this.aborted = false;
    this.running = true;
    this.live = null;
    const heroes = opts.heroId === "all" ? HEROES.map((h) => h.id) : [opts.heroId];
    this.jobs = Array.from({ length: opts.count }, (_, i) => ({
      index: i,
      heroId: heroes[i % heroes.length],
      status: "queued",
    }));
  }

  beginNext(): AutotestJob | null {
    const job = this.jobs.find((j) => j.status === "queued");
    if (!job) {
      this.running = false;
      this.live = null;
      return null;
    }
    job.status = "running";
    this.lastHitKind = "none";
    this.lastHitSource = "none";
    this.damageDealt = 0;
    this.damageTaken = 0;
    this.bossReached = false;
    this.bossKilled = false;
    this.picks = [];
    this.shrines = [];
    this.live = {
      time: 0,
      hp: 100,
      maxHp: 100,
      level: 1,
      kills: 0,
      enemies: 0,
      roomId: "room_eternal_call",
      roomsCleared: 0,
    };
    return job;
  }

  noteHit(kind: string, source: string, amount: number): void {
    this.lastHitKind = kind;
    this.lastHitSource = source;
    this.damageTaken += amount;
  }

  noteDamage(amount: number): void {
    this.damageDealt += amount;
  }

  notePick(kind: string, id: string, title: string): void {
    this.picks.push(`${kind}:${id}:${title}`);
  }

  noteShrine(id: string): void {
    this.shrines.push(id);
  }

  pulse(enemies: number): void {
    if (!this.live) return;
    this.live = {
      time: run.runTime,
      hp: run.stats.hp,
      maxHp: run.stats.maxHp,
      level: run.level,
      kills: run.kills,
      enemies,
      roomId: run.currentRoomId,
      roomsCleared: run.roomsCleared,
    };
  }

  completeCurrent(outcome: AutotestOutcome): AutotestRunResult | null {
    const job = this.current;
    if (!job) return null;
    const result: AutotestRunResult = {
      index: job.index,
      heroId: job.heroId,
      heroName: getHero(job.heroId).name,
      outcome,
      deathKind: outcome === "death" ? this.lastHitKind : outcome,
      deathSource: outcome === "death" ? this.lastHitSource : outcome,
      time: run.runTime,
      roomsCleared: run.roomsCleared,
      roomId: run.currentRoomId,
      level: run.level,
      kills: run.kills,
      paperclips: run.paperclips,
      damageDealt: this.damageDealt,
      damageTaken: this.damageTaken,
      bossReached: this.bossReached,
      bossKilled: this.bossKilled,
      weapons: run.weapons.map((w) => `${getWeapon(w.id).name} ${w.level}`),
      tomes: run.tomes.map((t) => `${getTome(t.id).name} ${t.level}`),
      companions: run.companions.map((c) => `${getCompanion(c.id).name} ${c.level}`),
      synergies: run.activeSynergies.map((s) => s.name),
      picks: this.picks.slice(),
      shrines: this.shrines.slice(),
    };
    job.status = "done";
    job.result = result;
    if (!this.jobs.some((j) => j.status === "queued")) this.running = false;
    this.live = null;
    return result;
  }

  abort(): void {
    this.aborted = true;
    this.running = false;
    if (this.current) this.completeCurrent("abort");
    for (const j of this.jobs) {
      if (j.status === "queued") j.status = "done";
    }
    this.live = null;
  }

  digest(): {
    n: number;
    deaths: number;
    time_cap: number;
    room_cap: number;
    mean_t: number;
    median_t: number;
    boss_reached: number;
    boss_killed: number;
    top_death: string;
    heroes: Record<string, { n: number; mean_t: number; deaths: number; caps: number; taken: number; boss: number }>;
  } {
    const rows = this.results;
    const n = rows.length;
    const times = rows.map((r) => r.time).sort((a, b) => a - b);
    const deaths = rows.filter((r) => r.outcome === "death");
    const deathMap = new Map<string, number>();
    for (const r of deaths) {
      const k = `${r.deathKind}:${r.deathSource}`;
      deathMap.set(k, (deathMap.get(k) ?? 0) + 1);
    }
    const top = [...deathMap.entries()].sort((a, b) => b[1] - a[1])[0];
    const heroes: Record<string, { n: number; mean_t: number; deaths: number; caps: number; taken: number; boss: number }> = {};
    for (const r of rows) {
      const h = heroes[r.heroId] ?? { n: 0, mean_t: 0, deaths: 0, caps: 0, taken: 0, boss: 0 };
      h.n += 1;
      h.mean_t += r.time;
      h.taken += r.damageTaken;
      if (r.outcome === "death") h.deaths += 1;
      if (r.outcome === "time_cap") h.caps += 1;
      if (r.bossReached) h.boss += 1;
      heroes[r.heroId] = h;
    }
    for (const h of Object.values(heroes)) {
      h.mean_t = h.n ? h.mean_t / h.n : 0;
      h.taken = h.n ? h.taken / h.n : 0;
    }
    return {
      n,
      deaths: deaths.length,
      time_cap: rows.filter((r) => r.outcome === "time_cap").length,
      room_cap: rows.filter((r) => r.outcome === "room_cap").length,
      mean_t: n ? times.reduce((a, b) => a + b, 0) / n : 0,
      median_t: n ? times[Math.floor((n - 1) / 2)] : 0,
      boss_reached: n ? rows.filter((r) => r.bossReached).length / n : 0,
      boss_killed: n ? rows.filter((r) => r.bossKilled).length / n : 0,
      top_death: top ? `${top[0]} (${top[1]})` : "—",
      heroes,
    };
  }

  buildReport(): string {
    const rows = this.results;
    const n = rows.length;
    const times = rows.map((r) => r.time);
    const levels = rows.map((r) => r.level);
    const kills = rows.map((r) => r.kills);
    const dps = rows.map((r) => (r.time > 0.1 ? r.damageDealt / r.time : 0));
    const deaths = rows.filter((r) => r.outcome === "death");
    const lines: string[] = [
      "=== OFFICE SURVIVAL AUTOTEST ===",
      `date: ${new Date().toISOString()}`,
      `speed: x${this.speed}  policy: ${this.policy}  heroes: ${this.heroFilter}`,
      `runs: ${n}/${this.jobs.length}  maxRooms: ${this.maxRooms}  maxTime: ${this.maxTime}s`,
      "",
      "## Сводка",
      `mean_t ${fmt(mean(times))}s  median ${fmt(percentile(times, 0.5))}s  p25 ${fmt(percentile(times, 0.25))}s  p75 ${fmt(percentile(times, 0.75))}s`,
      `mean_lvl ${fmt(mean(levels))}  mean_kills ${fmt(mean(kills))}  mean_dps ${fmt(mean(dps))}`,
      `rooms_mean ${fmt(mean(rows.map((r) => r.roomsCleared)))}  boss_reached ${fmt((rows.filter((r) => r.bossReached).length / Math.max(1, n)) * 100, 0)}%  boss_killed ${fmt((rows.filter((r) => r.bossKilled).length / Math.max(1, n)) * 100, 0)}%`,
      `deaths ${deaths.length}/${n}  time_cap ${rows.filter((r) => r.outcome === "time_cap").length}  room_cap ${rows.filter((r) => r.outcome === "room_cap").length}`,
      "",
      "## По героям",
      "hero | n | mean_t | med_t | mean_lvl | mean_kills | dps | boss% | top_death",
    ];

    const heroIds = [...new Set(rows.map((r) => r.heroId))];
    for (const id of heroIds) {
      const hs = rows.filter((r) => r.heroId === id);
      const ht = hs.map((r) => r.time);
      const hd = countMap(hs.map((r) => `${r.deathKind}:${r.deathSource}`));
      lines.push(
        [
          getHero(id).name,
          hs.length,
          fmt(mean(ht)),
          fmt(percentile(ht, 0.5)),
          fmt(mean(hs.map((r) => r.level))),
          fmt(mean(hs.map((r) => r.kills))),
          fmt(mean(hs.map((r) => (r.time > 0.1 ? r.damageDealt / r.time : 0)))),
          `${fmt((hs.filter((r) => r.bossReached).length / hs.length) * 100, 0)}%`,
          hd[0] ? `${hd[0][0]} (${hd[0][1]})` : "—",
        ].join(" | "),
      );
    }

    lines.push("", "## Причины смерти");
    for (const [k, c] of countMap(deaths.map((r) => `${r.deathKind}:${r.deathSource}`))) {
      lines.push(`- ${k}: ${c} (${fmt((c / Math.max(1, deaths.length)) * 100, 0)}%)`);
    }

    lines.push("", "## Пики апгрейдов");
    for (const [k, c] of countMap(rows.flatMap((r) => r.picks.map((p) => p.split(":").slice(0, 2).join(":")))).slice(0, 18)) {
      lines.push(`- ${k}: ${c}`);
    }

    lines.push("", "## Билды на финише");
    for (const [k, c] of countMap(rows.map((r) => r.weapons.join(" + ") || "—")).slice(0, 12)) {
      lines.push(`- ${k}: ${c}`);
    }

    lines.push("", "## Отдельные забеги");
    for (const r of rows) {
      lines.push(
        `#${r.index + 1} ${r.heroName}  ${formatTime(r.time)}  ${r.outcome}  ${r.deathKind}/${r.deathSource}  lvl ${r.level}  kills ${r.kills}  rooms ${r.roomsCleared}  dmg ${fmt(r.damageDealt, 0)}/${fmt(r.damageTaken, 0)}  weapons: ${r.weapons.join(", ") || "—"}`,
      );
    }

    lines.push("", "## Заметки для ребаланса");
    lines.push(...this.insights(rows));
    lines.push("");
    return lines.join("\n");
  }

  private insights(rows: AutotestRunResult[]): string[] {
    if (!rows.length) return ["- нет данных"];
    const out: string[] = [];
    const times = rows.map((r) => r.time);
    const mt = mean(times);
    const ml = mean(rows.map((r) => r.level));
    const deaths = rows.filter((r) => r.outcome === "death");
    const contact = deaths.filter((r) => r.deathKind === "contact").length / Math.max(1, deaths.length);
    const zone = deaths.filter((r) => r.deathKind === "zone").length / Math.max(1, deaths.length);
    const bossPct = rows.filter((r) => r.bossReached).length / rows.length;
    if (mt < 25) out.push("- средняя жизнь <25с: ранний спавн/урон слишком жёсткий, или бот не успевает кайтить.");
    else if (mt < 50) out.push("- средняя жизнь 25–50с: ранний гейм давит, босс на 110с почти не встречается.");
    else if (mt > 140) out.push("- средняя жизнь >140с: пачка слишком жирная или угроза слабая.");
    if (ml < 2.2) out.push("- средний уровень <2.2: XP медленный или смерти слишком ранние.");
    else if (ml > 6) out.push("- средний уровень >6 за короткий забег: XP/офферы слишком щедрые.");
    if (contact > 0.7) out.push("- >70% смертей от контакта: плотность чейсеров или урон касания высоки.");
    if (zone > 0.35) out.push("- много смертей от зон: AFK/денер/шрайны слишком часто режут.");
    if (bossPct < 0.08 && mt < 100) out.push("- босс почти не достигается: либо рано умирают, либо 110с слишком поздно для текущей кривой.");
    if (bossPct > 0.5) out.push("- босс в половине забегов: ранний гейм проходится слишком спокойно.");

    const byHero = new Map<string, number[]>();
    for (const r of rows) {
      const arr = byHero.get(r.heroId) ?? [];
      arr.push(r.time);
      byHero.set(r.heroId, arr);
    }
    const heroMeans = [...byHero.entries()].map(([id, ts]) => ({ id, t: mean(ts) }));
    if (heroMeans.length >= 2) {
      heroMeans.sort((a, b) => b.t - a.t);
      const best = heroMeans[0];
      const worst = heroMeans[heroMeans.length - 1];
      if (best.t > worst.t * 1.45 && worst.t > 1) {
        out.push(`- ${getHero(best.id).name} живёт заметно дольше (${fmt(best.t)}с vs ${fmt(worst.t)}с у ${getHero(worst.id).name}). Стартовое оружие/трейт, скорее всего, имба.`);
      }
    }
    const laser = rows.filter((r) => r.heroId === "hero_it");
    const paper = rows.filter((r) => r.heroId === "hero_clerk");
    if (laser.length && paper.length) {
      const lt = mean(laser.map((r) => r.time));
      const pt = mean(paper.map((r) => r.time));
      const ld = mean(laser.map((r) => (r.time > 0.1 ? r.damageDealt / r.time : 0)));
      const pd = mean(paper.map((r) => (r.time > 0.1 ? r.damageDealt / r.time : 0)));
      out.push(`- клерк vs айтишник: жизнь ${fmt(pt)}с / ${fmt(lt)}с, dps ${fmt(pd)} / ${fmt(ld)}.`);
      if (ld > pd * 1.6) out.push("- лазерный DPS сильно выше бумаги — указку ещё можно резать.");
    }
    if (!out.length) out.push("- явных красных флагов нет, смотри таблицы по героям и причинам смерти.");
    return out;
  }

  toBatch(): {
    id: string;
    savedAt: string;
    speed: number;
    policy: AutotestPolicy;
    heroFilter: string;
    count: number;
    report: string;
    results: AutotestRunResult[];
  } {
    return {
      id: `batch-${Date.now()}-${Math.floor(Math.random() * 1e6)}`,
      savedAt: new Date().toISOString(),
      speed: this.speed,
      policy: this.policy,
      heroFilter: this.heroFilter,
      count: this.results.length,
      report: this.buildReport(),
      results: this.results,
    };
  }
}

export const autotest = new AutotestSession();
