import type { CompanionDef } from "../game/types";

export const COMPANIONS: CompanionDef[] = [
  {
    id: "companion_dog_security",
    name: "Пёс Службы Безопасности",
    desc: "Бегает рядом и таранит самого жирного. Пропуск проверяет зубами.",
    sprite: "companion_dog_security",
    behavior: "dog_dash",
    implemented: true,
    rarity: "rare",
    maxLevel: 5,
  },
  {
    id: "companion_cat_accounting",
    name: "Кот Бухгалтерии",
    desc: "Хаотично прыгает на врагов. Иногда нажимает что-то важное на невидимой клавиатуре.",
    sprite: "companion_cat_accounting",
    behavior: "cat_pounce",
    implemented: true,
    rarity: "rare",
    maxLevel: 5,
  },
  {
    id: "companion_mini_printer",
    name: "Мини-принтер",
    desc: "Едет за вами и печатает самонаводящиеся жалобы. Замятие — это фича.",
    sprite: "companion_mini_printer",
    behavior: "printer_homing",
    implemented: true,
    rarity: "epic",
    maxLevel: 5,
  },
  {
    id: "companion_rat_server",
    name: "Крыса из серверной",
    desc: "Бегает и грызёт кабели самого жирного. UPS пищит от восторга.",
    sprite: "companion_rat_server",
    behavior: "dog_dash",
    implemented: true,
    rarity: "rare",
    maxLevel: 5,
  },
  {
    id: "companion_pigeon_smoking",
    name: "Голубь из курилки",
    desc: "Периодический токсичный дым. Перекур обязателен, согласия нет.",
    sprite: "companion_pigeon_smoking",
    behavior: "pigeon_smoke",
    implemented: true,
    rarity: "common",
    maxLevel: 5,
  },
  {
    id: "companion_cactus_reception",
    name: "Кактус с ресепшена",
    desc: "Орбита шипов. Колет всех, кто без пропуска и с KPI.",
    sprite: "companion_cactus_reception",
    behavior: "cactus_orbit",
    implemented: true,
    rarity: "common",
    maxLevel: 5,
  },
];

export function getCompanion(id: string): CompanionDef {
  return COMPANIONS.find((c) => c.id === id) ?? COMPANIONS[0];
}
