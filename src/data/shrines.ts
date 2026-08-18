import type { ShrineDef } from "../game/types";

export const SHRINES: ShrineDef[] = [
  {
    id: "shrine_bonus",
    name: "Шрайн Премии",
    sprite: "shrine_bonus",
    effect: "+50% урона на 45 сек",
    sideEffect: "Волна коллег с гарнитурами",
    implemented: true,
  },
  {
    id: "shrine_overtime",
    name: "Шрайн Переработки",
    sprite: "shrine_overtime",
    effect: "−30% кулдауна на 60 сек",
    sideEffect: "+30 сек к таймеру комнаты (не в debug)",
    implemented: true,
  },
  {
    id: "shrine_ceo",
    name: "Шрайн CEO",
    sprite: "shrine_ceo",
    effect: "Редкий апгрейд сразу",
    sideEffect: "Мини-босс: юрист с календарём",
    implemented: true,
  },
  {
    id: "shrine_cookie",
    name: "Шрайн Последней печеньки",
    sprite: "shrine_cookie",
    effect: "Полное лечение",
    sideEffect: "Волна голодных стажёров",
    implemented: true,
  },
  {
    id: "shrine_open_space",
    name: "Шрайн Open Space",
    sprite: "shrine_open_space",
    effect: "+радиус подбора на комнату",
    sideEffect: "Лишние спавны коллег без наушников",
    implemented: true,
  },
  {
    id: "shrine_approval",
    name: "Шрайн Согласования",
    sprite: "shrine_approval",
    effect: "Мгновенный апгрейд + замедление врагов",
    sideEffect: "Очередь на подпись: все ходят как в 1С",
    implemented: true,
  },
];

export function implementedShrines(): ShrineDef[] {
  return SHRINES.filter((s) => s.implemented);
}
