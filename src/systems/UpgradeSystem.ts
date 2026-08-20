import { COMPANIONS } from "../data/companions";
import { TOMES } from "../data/tomes";
import { WEAPONS } from "../data/weapons";
import { TOME_SLOTS, WEAPON_SLOTS } from "../game/constants";
import type { Rarity, UpgradeCard, UpgradeKind } from "../game/types";
import { artifacts } from "./ArtifactSystem";
import { run } from "./RunState";

function keyOf(c: UpgradeCard): string {
  return `${c.kind}:${c.id}`;
}

function rarityWeight(r: Rarity, luck: number): number {
  let w = r === "legendary" ? 5 : r === "epic" ? 15 : r === "rare" ? 30 : 50;
  if (r === "common") w = Math.max(22, w - luck * 28);
  else w += luck * 36;
  return w;
}

function kindWeights(level: number): Record<UpgradeKind, number> {
  if (level <= 4) return { weapon: 45, tome: 25, stat: 20, companion: 10 };
  if (level <= 8) return { weapon: 32, tome: 22, stat: 16, companion: 30 };
  return { weapon: 28, tome: 20, stat: 14, companion: 38 };
}

function isOwned(card: UpgradeCard): boolean {
  if (card.kind === "weapon") return Boolean(run.getWeapon(card.id));
  if (card.kind === "tome") return run.tomes.some((t) => t.id === card.id);
  if (card.kind === "companion") return run.companions.some((c) => c.id === card.id);
  return false;
}

function pickWeighted(cards: UpgradeCard[], luck: number): UpgradeCard | null {
  if (!cards.length) return null;
  const weights = cards.map((c) => rarityWeight(c.rarity, luck));
  let sum = 0;
  for (const w of weights) sum += w;
  let roll = Math.random() * sum;
  for (let i = 0; i < cards.length; i++) {
    roll -= weights[i];
    if (roll <= 0) return cards[i];
  }
  return cards[cards.length - 1];
}

function pickByKind(cards: UpgradeCard[], luck: number): UpgradeCard | null {
  if (!cards.length) return null;
  const kw = kindWeights(run.level);
  const kinds = [...new Set(cards.map((c) => c.kind))];
  let sum = 0;
  const ws = kinds.map((k) => {
    const w = kw[k];
    sum += w;
    return w;
  });
  let roll = Math.random() * sum;
  let kind = kinds[0];
  for (let i = 0; i < kinds.length; i++) {
    roll -= ws[i];
    if (roll <= 0) {
      kind = kinds[i];
      break;
    }
  }
  const ofKind = cards.filter((c) => c.kind === kind);
  return pickWeighted(ofKind.length ? ofKind : cards, luck);
}

function take(from: UpgradeCard[], used: Set<string>, luck: number, preferKind?: boolean): UpgradeCard | null {
  const open = from.filter((c) => !used.has(keyOf(c)));
  const card = preferKind ? pickByKind(open, luck) : pickWeighted(open, luck);
  if (!card) return null;
  used.add(keyOf(card));
  return card;
}

export class UpgradeSystem {
  private collectPool(): UpgradeCard[] {
    const pool: UpgradeCard[] = [];
    const slots = run.weaponCount();
    const canNewWeapon = run.level >= 3 && slots < 4;
    const canNewCompanion = run.weapons.length >= 2 && slots < WEAPON_SLOTS && slots < 4;
    const companionDefs = COMPANIONS.filter((x) => x.implemented);
    const companionPool = run.level <= 4 ? companionDefs.slice(0, 6) : companionDefs;

    for (const w of WEAPONS.filter((x) => x.implemented)) {
      const owned = run.getWeapon(w.id);
      if (!owned && (slots >= WEAPON_SLOTS || !canNewWeapon)) continue;
      if (owned && owned.level >= w.maxLevel) continue;
      const next = (owned?.level ?? 0) + 1;
      pool.push({
        kind: "weapon",
        id: w.id,
        title: w.name,
        desc: w.desc,
        icon: w.sprite,
        rarity: w.rarity,
        levelLabel: owned ? `Улучшение · ур. ${next}` : "Новое оружие · ур. 1",
      });
    }

    for (const t of TOMES.filter((x) => x.implemented)) {
      const owned = run.tomes.find((x) => x.id === t.id);
      if (!owned && run.tomes.length >= TOME_SLOTS) continue;
      if (owned && owned.level >= t.maxLevel) continue;
      pool.push({
        kind: "tome",
        id: t.id,
        title: t.name,
        desc: `${t.desc} ${t.effect}`,
        rarity: t.rarity,
        levelLabel: owned ? `Фолиант · ур. ${owned.level + 1}` : "Новый фолиант · ур. 1",
      });
    }

    for (const c of companionPool) {
      const owned = run.companions.find((x) => x.id === c.id);
      if (!owned && (!canNewCompanion || slots >= WEAPON_SLOTS)) continue;
      if (owned && owned.level >= c.maxLevel) continue;
      pool.push({
        kind: "companion",
        id: c.id,
        title: c.name,
        desc: owned ? c.desc : `${c.desc} Занимает слот оружия.`,
        icon: c.sprite,
        rarity: c.rarity,
        levelLabel: owned ? `Приспешник · ур. ${owned.level + 1}` : "ЗАНИМАЕТ СЛОТ ОРУЖИЯ",
      });
    }

    pool.push(
      {
        kind: "stat",
        id: "stat_hp",
        title: "Больничный задним числом",
        desc: "+20 max HP и лечение. HR сделает вид, что так и было.",
        rarity: "common",
        levelLabel: "Стат",
      },
      {
        kind: "stat",
        id: "stat_speed",
        title: "Бег до кулера",
        desc: "+8% скорости. Перерыв всё равно отменён.",
        rarity: "common",
        levelLabel: "Стат",
      },
    );

    return pool;
  }

  buildCards(): UpgradeCard[] {
    const pool = this.collectPool();
    const luck = run.stats.luck;
    const used = new Set<string>();
    const picked: UpgradeCard[] = [];
    const extra = artifacts.extraUpgradeOptions();
    const need = 3 + extra;
    const recent = new Set(run.recentOfferIds);

    const owned = pool.filter((c) => isOwned(c));
    const fresh = pool.filter((c) => !isOwned(c) && c.kind !== "stat" && !recent.has(keyOf(c)));
    const freshFallback = pool.filter((c) => !isOwned(c) && c.kind !== "stat");
    const stats = pool.filter((c) => c.kind === "stat");

    const a = take(owned, used, luck, true);
    if (a) picked.push(a);

    const b = take(fresh.length ? fresh : freshFallback, used, luck, true);
    if (b) picked.push(b);

    const leftover = pool.filter((c) => !used.has(keyOf(c)));
    const wildPool = leftover.length ? leftover : pool;
    if (stats.some((c) => !used.has(keyOf(c))) && Math.random() < 0.55) {
      const s = take(stats, used, luck);
      if (s) picked.push(s);
    }
    while (picked.length < need) {
      const next = take(wildPool, used, luck, true) ?? take(pool, used, luck);
      if (!next) break;
      picked.push(next);
    }

    run.recentOfferIds.push(...picked.map(keyOf));
    if (run.recentOfferIds.length > 18) run.recentOfferIds.splice(0, run.recentOfferIds.length - 18);
    return picked;
  }

  apply(card: UpgradeCard): void {
    if (card.kind === "weapon") {
      const owned = run.getWeapon(card.id);
      if (owned) owned.level += 1;
      else run.weapons.push({ id: card.id, level: 1 });
    } else if (card.kind === "tome") {
      const owned = run.tomes.find((t) => t.id === card.id);
      if (owned) owned.level += 1;
      else run.tomes.push({ id: card.id, level: 1 });
      run.recomputeFromTomes();
      if (card.id === "tome_reverse_labor_code") {
        run.stats.hp = Math.min(run.stats.maxHp, run.stats.hp + 12);
      }
    } else if (card.kind === "companion") {
      const owned = run.companions.find((c) => c.id === card.id);
      if (owned) owned.level += 1;
      else run.companions.push({ id: card.id, level: 1 });
    } else if (card.id === "stat_hp") {
      run.stats.maxHp += 20;
      run.stats.hp = Math.min(run.stats.maxHp, run.stats.hp + 20);
    } else if (card.id === "stat_speed") {
      run.stats.moveSpeed *= 1.08;
    }
  }

  rareInstant(): UpgradeCard {
    const pool = this.collectPool().filter((c) => c.kind !== "stat");
    return pickWeighted(pool, run.stats.luck + 0.25) ?? this.collectPool()[0];
  }
}
