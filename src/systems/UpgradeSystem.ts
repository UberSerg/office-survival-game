import { COMPANIONS } from "../data/companions";
import { getTome, TOMES } from "../data/tomes";
import { getWeapon, WEAPONS } from "../data/weapons";
import { TOME_SLOTS, WEAPON_SLOTS } from "../game/constants";
import type { Rarity, UpgradeCard } from "../game/types";
import { chance, shuffle } from "../utils/random";
import { artifacts } from "./ArtifactSystem";
import { run } from "./RunState";

function rarityOf(r: Rarity): number {
  if (r === "legendary") return 4;
  if (r === "epic") return 3;
  if (r === "rare") return 2;
  return 1;
}

export class UpgradeSystem {
  buildCards(): UpgradeCard[] {
    const pool: UpgradeCard[] = [];
    const luck = run.stats.luck;

    for (const w of WEAPONS.filter((x) => x.implemented)) {
      const owned = run.getWeapon(w.id);
      if (!owned && run.weaponCount() >= WEAPON_SLOTS) continue;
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

    for (const c of COMPANIONS.filter((x) => x.implemented)) {
      const owned = run.companions.find((x) => x.id === c.id);
      if (!owned && run.weaponCount() >= WEAPON_SLOTS) continue;
      if (owned && owned.level >= c.maxLevel) continue;
      pool.push({
        kind: "companion",
        id: c.id,
        title: c.name,
        desc: c.desc,
        icon: c.sprite,
        rarity: c.rarity,
        levelLabel: owned ? `Приспешник · ур. ${owned.level + 1}` : "Приспешник · занимает слот оружия",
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

    const weighted = shuffle(pool).sort((a, b) => {
      const ra = rarityOf(a.rarity) + (chance(luck) ? 1 : 0);
      const rb = rarityOf(b.rarity);
      return rb - ra + Math.random() - 0.5;
    });

    const picked: UpgradeCard[] = [];
    const used = new Set<string>();
    const extra = artifacts.extraUpgradeOptions();
    for (const c of weighted) {
      const key = c.kind + c.id;
      if (used.has(key)) continue;
      used.add(key);
      picked.push(c);
      if (picked.length === 3 + extra) break;
    }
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
      const def = getTome(card.id);
      if (card.id === "tome_reverse_labor_code") {
        run.stats.hp = Math.min(run.stats.maxHp, run.stats.hp + 12);
      }
      void def;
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
    void getWeapon;
  }

  rareInstant(): UpgradeCard {
    const rares = this.buildCards().filter((c) => c.kind !== "stat");
    return rares[0] ?? this.buildCards()[0];
  }
}
