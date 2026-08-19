export type Rarity = "common" | "rare" | "epic" | "legendary";
export type UpgradeKind = "weapon" | "tome" | "companion" | "stat";
export type WeaponBehavior = "nearest_shot" | "burst" | "orbit" | "laser" | "aoe" | "radial" | "ricochet" | "cone";
export type CompanionBehavior =
  | "dog_dash"
  | "cat_pounce"
  | "printer_homing"
  | "pigeon_smoke"
  | "cactus_orbit"
  | "roomba"
  | "drone"
  | "goblin_grid"
  | "crab_trap"
  | "hamster"
  | "pc_aura";
export type EnemyBehavior =
  | "chaser"
  | "erratic"
  | "tank"
  | "elite"
  | "ranged"
  | "sprinter"
  | "area_denier"
  | "buffer"
  | "summoner"
  | "charger"
  | "burrower"
  | "splitter"
  | "shield"
  | "shrine_hunter";
export type PickupKind = "xp" | "paperclip" | "heal" | "magnet" | "cookie";

export interface PlayerStats {
  maxHp: number;
  hp: number;
  moveSpeed: number;
  damageMultiplier: number;
  cooldownMultiplier: number;
  areaMultiplier: number;
  durationMultiplier: number;
  projectileCountBonus: number;
  pickupRadius: number;
  xpMultiplier: number;
  armor: number;
  critChance: number;
  critMultiplier: number;
  luck: number;
  companionPowerMultiplier: number;
  regen: number;
}

export interface HeroDef {
  id: string;
  name: string;
  title: string;
  sprite: string;
  startWeapon: string;
  unlocked: boolean;
  blurb: string;
  trait: string;
  stats: Partial<PlayerStats>;
  extraDamagePerLevel?: number;
  slowAura?: number;
  paperclipMultiplier?: number;
}

export interface WeaponLevel {
  damage: number;
  cooldown: number;
  amount: number;
  speed: number;
  area: number;
  duration: number;
  pierce: number;
}

export interface WeaponDef {
  id: string;
  name: string;
  desc: string;
  sprite: string;
  behavior: WeaponBehavior;
  implemented: boolean;
  rarity: Rarity;
  maxLevel: number;
  levels: WeaponLevel[];
  tags?: string[];
  mechanic?: string;
}

export interface TomeDef {
  id: string;
  name: string;
  desc: string;
  effect: string;
  implemented: boolean;
  rarity: Rarity;
  maxLevel: number;
  sprite?: string;
  mechanic?: string;
  tags?: string[];
}

export interface CompanionDef {
  id: string;
  name: string;
  desc: string;
  sprite: string;
  behavior: CompanionBehavior;
  implemented: boolean;
  rarity: Rarity;
  maxLevel: number;
  mechanic?: string;
  tags?: string[];
}

export interface EnemyDef {
  id: string;
  name: string;
  sprite: string;
  behavior: EnemyBehavior;
  hp: number;
  speed: number;
  damage: number;
  radius: number;
  xp: number;
  paperclips: number;
  cost?: number;
  desc?: string;
  tags?: string[];
}

export interface RoomDef {
  id: string;
  name: string;
  risk: string;
  enemies: string[];
  modifier: string;
  modifierId: "speed_pulse" | "stand_still" | "tank_xp" | "hungry" | "heat" | "ceo_desk";
  reward: string;
  joke: string;
  implemented: boolean;
}

export interface ShrineDef {
  id: string;
  name: string;
  sprite: string;
  effect: string;
  sideEffect: string;
  implemented: boolean;
  rarity?: Rarity;
  mechanic?: string;
  tags?: string[];
}

export interface ArtifactDef {
  id: string;
  name: string;
  desc: string;
  sprite: string;
  rarity: Rarity;
  implemented: boolean;
  mechanic: string;
  tags?: string[];
}

export interface BossDef {
  id: string;
  name: string;
  desc: string;
  sprite: string;
  maxHealth: number;
  damage: number;
  moveSpeed: number;
  xpReward: number;
  artifactDropChance: number;
  tags: string[];
  attacks: string[];
}

export interface SynergyDef {
  id: string;
  name: string;
  desc: string;
  requires: string[];
  implemented: boolean;
}

export interface OwnedItem {
  id: string;
  level: number;
}

export interface UpgradeCard {
  kind: UpgradeKind;
  id: string;
  title: string;
  desc: string;
  icon?: string;
  rarity: Rarity;
  levelLabel: string;
}

export interface DoorOption {
  roomId: string;
  risk: string;
}

export interface SynergyFlag {
  paperStapleMines: boolean;
  mugTonerPuddles: boolean;
  dogStapleDot: boolean;
  ctrlAltBurn: boolean;
  shameDeck: boolean;
  pizzaDuck: boolean;
  catKeyboard: boolean;
  autoSnitch: boolean;
  cyberRat: boolean;
  cactusMug: boolean;
  pigeonShame: boolean;
  roombaMagnet: boolean;
  coffeeRaid: boolean;
}
