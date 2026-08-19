import { DEBUG_CONFIG, debugMaxEnemies, debugMaxProjectiles, debugRoomDuration } from "./debugConfig";

export const GAME_TITLE = "Office Survival: Перерыв отменён";

export const WORLD_WIDTH = 3200;
export const WORLD_HEIGHT = 2000;

export const ROOM_DURATION_SECONDS = 600;
export const DEBUG_ROOM_DURATION_SECONDS = DEBUG_CONFIG.roomDurationSeconds;
export const USE_DEBUG_ROOM_DURATION = DEBUG_CONFIG.enabled;

export const MAX_ENEMIES = 250;
export const MAX_PROJECTILES = 300;
export const MAX_DAMAGE_NUMBERS = 60;
export const MAX_PICKUPS = 400;

export const WEAPON_SLOTS = 6;
export const TOME_SLOTS = 6;

export const PLAYER_RADIUS = 22;
export const INTERACT_RANGE = 86;

export const CEO_QUOTES = [
  "Мы тут все одна семья. Поэтому зарплаты не будет.",
  "Q3 сам себя не сфальсифицирует.",
  "Ты не умер. Ты просто вышел из зоны эффективности.",
  "Давайте превратим боль в roadmap.",
  "Нам нужно просто чуть-чуть поднажать. Вечно.",
  "Перерыв отменён. Синергия включена.",
  "HR подтвердил: выгорание — это культура.",
  "Если дедлайн кусается, значит он живой.",
];

export const DEATH_QUOTES = [
  "Испытательный не пройден. Кружку заберите из кухни.",
  "Вас оптимизировали до состояния трупа.",
  "Календарь победил. Как всегда.",
  "Вы вышли из зоны эффективности. Навсегда.",
  "HR написал: «спасибо, что были с нами». В прошедшем времени.",
];

export function roomDuration(): number {
  return debugRoomDuration();
}

export function maxEnemies(): number {
  return debugMaxEnemies();
}

export function maxProjectiles(): number {
  return debugMaxProjectiles();
}
