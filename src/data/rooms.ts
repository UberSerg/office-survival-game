import type { RoomDef } from "../game/types";

export const ROOMS: RoomDef[] = [
  {
    id: "room_eternal_call",
    name: "Кабинет вечного созвона",
    risk: "Средний",
    enemies: ["enemy_headset_manager", "enemy_intern_coffee", "enemy_deadline_skeleton", "enemy_calendar_assistant", "enemy_meeting_ghost"],
    modifier: "Каждую минуту враги ускоряются на 10 секунд",
    modifierId: "speed_pulse",
    reward: "Пачка опыта и шрайны премии",
    joke: "Микрофон выключен. Крик включён.",
    implemented: true,
  },
  {
    id: "room_toxic_positivity",
    name: "Отдел токсичной позитивности",
    risk: "Высокий",
    enemies: ["enemy_hr_slime", "enemy_headset_manager", "enemy_lawyer_guard", "enemy_toxic_coach", "enemy_micromanager"],
    modifier: "Если стоять на месте, враги ускоряются",
    modifierId: "stand_still",
    reward: "Шанс редкого фолианта",
    joke: "Улыбайтесь. Это обязательно.",
    implemented: true,
  },
  {
    id: "room_kpi_archive",
    name: "Архив просроченных KPI",
    risk: "Танковый",
    enemies: ["enemy_paper_golem", "enemy_deadline_skeleton", "enemy_headset_manager", "enemy_spreadsheet_zombie", "enemy_middle_manager"],
    modifier: "Больше танков, больше XP",
    modifierId: "tank_xp",
    reward: "Много опыта, мало радости",
    joke: "Отчёт за 2019 всё ещё «в работе».",
    implemented: true,
  },
  {
    id: "room_last_cookie",
    name: "Кухня последней печеньки",
    risk: "Хаос",
    enemies: ["enemy_intern_coffee", "enemy_hr_slime", "enemy_rat_badge", "enemy_office_chair_rider"],
    modifier: "Голод ускоряет стажёров",
    modifierId: "hungry",
    reward: "Лечение и крошки",
    joke: "Имя на пакете было. Его съели вместе с печеньем.",
    implemented: true,
  },
  {
    id: "room_ceo_lobby",
    name: "Приёмная CEO",
    risk: "Элита",
    enemies: ["enemy_lawyer_guard", "enemy_headset_manager", "enemy_printer_prophet", "enemy_security_clone", "enemy_corporate_mime"],
    modifier: "Юристы патрулируют ковёр",
    modifierId: "ceo_desk",
    reward: "Редкий апгрейд, если доживёте",
    joke: "Секретарь улыбается. Это плохой знак.",
    implemented: true,
  },
  {
    id: "room_server_no_ac",
    name: "Серверная без кондиционера",
    risk: "Жара",
    enemies: ["enemy_rat_badge", "enemy_paper_golem", "enemy_intern_coffee", "enemy_ventilation_gremlin", "enemy_nda_bat"],
    modifier: "Жара: периодический перегрев скорости",
    modifierId: "heat",
    reward: "Скрепки из кабелей",
    joke: "UPS пищит морзянкой «убегите».",
    implemented: true,
  },
];

export function getRoom(id: string): RoomDef {
  return ROOMS.find((r) => r.id === id) ?? ROOMS[0];
}

export function implementedRooms(): RoomDef[] {
  return ROOMS.filter((r) => r.implemented);
}
