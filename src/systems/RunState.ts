import { getHero } from "../data/heroes";
import { getTome } from "../data/tomes";
import { SYNERGIES } from "../data/synergies";
import { DEBUG_CONFIG } from "../game/debugConfig";
import type { OwnedItem, PlayerStats, SynergyDef, SynergyFlag } from "../game/types";

function baseStats(): PlayerStats {
  return {
    maxHp: 100,
    hp: 100,
    moveSpeed: 200,
    damageMultiplier: 0.82,
    cooldownMultiplier: 1,
    areaMultiplier: 1,
    durationMultiplier: 1,
    projectileCountBonus: 0,
    pickupRadius: 52,
    xpMultiplier: 1,
    armor: 0,
    critChance: 0.05,
    critMultiplier: 1.5,
    luck: 0,
    companionPowerMultiplier: 1,
    regen: 0,
  };
}

function emptyFlags(): SynergyFlag {
  return {
    paperStapleMines: false,
    mugTonerPuddles: false,
    dogStapleDot: false,
    ctrlAltBurn: false,
    shameDeck: false,
    pizzaDuck: false,
    catKeyboard: false,
    autoSnitch: false,
    cyberRat: false,
    cactusMug: false,
    pigeonShame: false,
    roombaMagnet: false,
    coffeeRaid: false,
  };
}

export class RunState {
  heroId = "hero_clerk";
  stats: PlayerStats = baseStats();
  weapons: OwnedItem[] = [];
  tomes: OwnedItem[] = [];
  companions: OwnedItem[] = [];
  roomIndex = 0;
  roomsCleared = 0;
  currentRoomId = "room_eternal_call";
  level = 1;
  xp = 0;
  kills = 0;
  paperclips = 0;
  runTime = 0;
  pendingLevelUps = 0;
  damageBuffUntil = 0;
  cdrBuffUntil = 0;
  shrineBonusDamage = 1;
  shrineCdr = 1;
  flags: SynergyFlag = emptyFlags();
  activeSynergies: SynergyDef[] = [];
  extraRoomTime = 0;
  shrinePickupBonus = 0;
  extraSpawnMul = 1;
  enemySlowUntil = 0;
  artifacts: string[] = [];
  extraCorridorDoors = 0;
  playerSlowUntil = 0;
  healMul = 1;
  cookieUsed = false;
  legalClause = false;
  techPower = 1;
  pickupPenaltyUntil = 0;
  inboxCdrUntil = 0;
  killBurst = 0;
  killBurstT = 0;
  empoweredShrine = false;
  recentOfferIds: string[] = [];
  autoplay = false;

  start(heroId: string): void {
    const hero = getHero(heroId);
    this.heroId = heroId;
    this.stats = { ...baseStats(), ...hero.stats };
    this.stats.hp = this.stats.maxHp;
    this.weapons = [{ id: hero.startWeapon, level: 1 }];
    this.tomes = [];
    this.companions = [];
    this.roomIndex = 0;
    this.roomsCleared = 0;
    this.currentRoomId = "room_eternal_call";
    this.level = 1;
    this.xp = 0;
    this.kills = 0;
    this.paperclips = 0;
    this.runTime = 0;
    this.pendingLevelUps = 0;
    this.damageBuffUntil = 0;
    this.cdrBuffUntil = 0;
    this.shrineBonusDamage = 1;
    this.shrineCdr = 1;
    this.extraRoomTime = 0;
    this.shrinePickupBonus = 0;
    this.extraSpawnMul = 1;
    this.enemySlowUntil = 0;
    this.artifacts = [];
    this.extraCorridorDoors = 0;
    this.playerSlowUntil = 0;
    this.healMul = 1;
    this.cookieUsed = false;
    this.legalClause = false;
    this.techPower = 1;
    this.pickupPenaltyUntil = 0;
    this.inboxCdrUntil = 0;
    this.killBurst = 0;
    this.killBurstT = 0;
    this.empoweredShrine = false;
    this.recentOfferIds = [];
    this.autoplay = false;
    this.flags = emptyFlags();
    if (DEBUG_CONFIG.enabled && DEBUG_CONFIG.startingLevel > 1) {
      this.level = DEBUG_CONFIG.startingLevel;
    }
    this.refreshSynergies();
    this.recomputeFromTomes();
  }

  xpNeed(): number {
    return Math.floor(14 * Math.pow(1.32, this.level - 1) + this.level * 5);
  }

  addXp(raw: number): void {
    this.xp += raw * this.stats.xpMultiplier;
    while (this.xp >= this.xpNeed()) {
      this.xp -= this.xpNeed();
      this.level += 1;
      this.pendingLevelUps += 1;
      const hero = getHero(this.heroId);
      if (hero.extraDamagePerLevel) {
        this.stats.damageMultiplier += hero.extraDamagePerLevel;
      }
      this.stats.maxHp += 3;
      this.stats.hp = Math.min(this.stats.maxHp, this.stats.hp + 8);
    }
  }

  weaponCount(): number {
    return this.weapons.length + this.companions.length;
  }

  hasItem(id: string): boolean {
    return (
      this.weapons.some((w) => w.id === id) ||
      this.tomes.some((t) => t.id === id) ||
      this.companions.some((c) => c.id === id) ||
      this.artifacts.includes(id)
    );
  }

  getWeapon(id: string): OwnedItem | undefined {
    return this.weapons.find((w) => w.id === id);
  }

  refreshSynergies(): void {
    this.activeSynergies = SYNERGIES.filter((s) => s.implemented && s.requires.every((id) => this.hasItem(id)));
    this.flags.paperStapleMines = this.activeSynergies.some((s) => s.id === "syn_armored_memos");
    this.flags.mugTonerPuddles = this.activeSynergies.some((s) => s.id === "syn_toner_coffee");
    this.flags.dogStapleDot = this.activeSynergies.some((s) => s.id === "syn_dog_docs");
    this.flags.ctrlAltBurn = this.activeSynergies.some((s) => s.id === "syn_ctrl_alt");
    this.flags.shameDeck = this.activeSynergies.some((s) => s.id === "syn_shame_deck");
    this.flags.pizzaDuck = this.activeSynergies.some((s) => s.id === "syn_pizza_duck");
    this.flags.catKeyboard = this.activeSynergies.some((s) => s.id === "syn_cat_keyboard");
    this.flags.autoSnitch = this.activeSynergies.some((s) => s.id === "syn_auto_snitch");
    this.flags.cyberRat = this.activeSynergies.some((s) => s.id === "syn_cyber_rat");
    this.flags.cactusMug = this.activeSynergies.some((s) => s.id === "syn_cactus_mug");
    this.flags.pigeonShame = this.activeSynergies.some((s) => s.id === "syn_pigeon_shame");
    this.flags.roombaMagnet = this.activeSynergies.some((s) => s.id === "syn_roomba_magnet");
    this.flags.coffeeRaid = this.activeSynergies.some((s) => s.id === "syn_coffee_raid");
  }

  recomputeFromTomes(): void {
    const hero = getHero(this.heroId);
    const s = { ...baseStats(), ...hero.stats };
    s.maxHp = hero.stats.maxHp ?? 100;
    for (const t of this.tomes) {
      const def = getTome(t.id);
      if (!def.implemented) continue;
      if (t.id === "tome_kpi_yesterday") s.damageMultiplier += 0.18 * t.level;
      if (t.id === "tome_unsaved_excel") s.cooldownMultiplier *= Math.pow(0.92, t.level);
      if (t.id === "tome_reverse_labor_code") {
        s.maxHp += 12 * t.level;
        s.armor += t.level;
      }
      if (t.id === "tome_micromanagement") s.projectileCountBonus += t.level;
      if (t.id === "tome_toxic_positivity") s.areaMultiplier += 0.12 * t.level;
      if (t.id === "tome_lunch_protocol") s.durationMultiplier += 0.12 * t.level;
      if (t.id === "tome_delegate_blame") s.luck += 0.06 * t.level;
      if (t.id === "tome_corporate_merch") s.armor += 2 * t.level;
      if (t.id === "tome_passive_aggression") {
        s.durationMultiplier += 0.08 * t.level;
        s.damageMultiplier += 0.04 * t.level;
      }
      if (t.id === "tome_useless_meetings_calendar") {
        s.pickupRadius += 14 * t.level;
        s.xpMultiplier += 0.08 * t.level;
      }
    }
    if (hero.extraDamagePerLevel) {
      s.damageMultiplier += hero.extraDamagePerLevel * Math.max(0, this.level - 1);
    }
    s.pickupRadius += this.shrinePickupBonus;
    if (this.artifacts.includes("artifact_magnet_clip")) s.pickupRadius *= 1.4;
    if (this.artifacts.includes("artifact_bottomless_mug")) s.regen += 3.5;
    if (this.artifacts.includes("artifact_ex_badge")) s.luck += 0.12;
    if (this.artifacts.includes("artifact_urgent_stamp")) s.damageMultiplier += 0.35;
    if (this.artifacts.includes("artifact_calendar_shard")) s.durationMultiplier += 0.25;
    if (this.artifacts.includes("artifact_server_key")) this.techPower = 1.3;
    else this.techPower = 1;
    if (this.artifacts.includes("artifact_black_budget")) this.healMul = Math.min(this.healMul, 0.7);
    if (DEBUG_CONFIG.enabled) s.xpMultiplier *= DEBUG_CONFIG.xpMultiplier;
    if (this.pickupPenaltyUntil > 0) s.pickupRadius *= 0.55;
    const hpRatio = this.stats.hp / Math.max(1, this.stats.maxHp);
    s.hp = Math.min(s.maxHp, Math.max(1, Math.round(s.maxHp * hpRatio)));
    this.stats = s;
  }

  paperclipMul(): number {
    return getHero(this.heroId).paperclipMultiplier ?? 1;
  }

  slowAura(): number {
    return getHero(this.heroId).slowAura ?? 0;
  }

  tempDamageMul(nowSec: number): number {
    return nowSec < this.damageBuffUntil ? this.shrineBonusDamage : 1;
  }

  tempCdr(nowSec: number): number {
    const shrine = nowSec < this.cdrBuffUntil ? this.shrineCdr : 1;
    const inbox = nowSec < this.inboxCdrUntil ? 0.75 : 1;
    return shrine * inbox;
  }
}

export const run = new RunState();
