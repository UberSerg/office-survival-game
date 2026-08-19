import type { ArtifactDef } from "../game/types";

export const ARTIFACTS: ArtifactDef[] = [
  { id: "artifact_golden_stapler", name: "Золотой степлер CEO", desc: "Бумага и степлер +25% урона и +1 pierce.", sprite: "artifact_golden_stapler_v2", rarity: "legendary", implemented: true, mechanic: "+paper/stapler damage & pierce", tags: ["paper", "stapler"] },
  { id: "artifact_vip_pass", name: "Пропуск в VIP-лифт", desc: "В коридоре +1 дверь. Как будто вы важны.", sprite: "artifact_vip_elevator_pass_v2", rarity: "epic", implemented: true, mechanic: "+1 corridor door", tags: ["corridor"] },
  { id: "artifact_bottomless_mug", name: "Кружка без дна", desc: "Реген HP. Кофе лечит сильнее.", sprite: "artifact_bottomless_mug_v2", rarity: "rare", implemented: true, mechanic: "regen + coffee heal", tags: ["heal"] },
  { id: "artifact_server_key", name: "Ключ от серверной", desc: "Лазер и тех-уроны +30%.", sprite: "artifact_server_key_v2", rarity: "epic", implemented: true, mechanic: "+tech damage", tags: ["tech"] },
  { id: "artifact_ex_badge", name: "Старый пропуск уволенного", desc: "+удача. Иногда странная волна.", sprite: "artifact_ex_employee_badge_v2", rarity: "rare", implemented: true, mechanic: "+luck, random wave", tags: ["luck"] },
  { id: "artifact_urgent_stamp", name: "Печать «Срочно»", desc: "+35% урона. Враги спавнятся быстрее.", sprite: "artifact_urgent_stamp_v2", rarity: "epic", implemented: true, mechanic: "+damage, +spawn", tags: ["damage"] },
  { id: "artifact_hr_mask", name: "Маска HR-улыбки", desc: "Иногда fear. HR-враги злее.", sprite: "artifact_hr_smile_mask_v2", rarity: "rare", implemented: true, mechanic: "fear proc", tags: ["hr"] },
  { id: "artifact_audit_seal", name: "Печать аудита", desc: "Элитки получают больше урона.", sprite: "artifact_audit_seal_v2", rarity: "rare", implemented: true, mechanic: "elite bonus damage", tags: ["elite"] },
  { id: "artifact_printer_soul", name: "Душа принтера", desc: "Шанс бумажного взрыва при убийстве.", sprite: "artifact_printer_soul_v2", rarity: "epic", implemented: true, mechanic: "on-kill paper burst", tags: ["paper"] },
  { id: "artifact_ceo_sign", name: "Подпись CEO", desc: "Один шрайн усилен. Риск тоже.", sprite: "artifact_ceo_signature_v2", rarity: "legendary", implemented: true, mechanic: "empowered shrine", tags: ["shrine"] },
  { id: "artifact_f4", name: "Старая клавиша F4", desc: "Клавиатура/уточка сильнее. Шанс добить слабого.", sprite: "artifact_old_keyboard_key_v2", rarity: "rare", implemented: true, mechanic: "execute weak", tags: ["keyboard"] },
  { id: "artifact_last_cookie", name: "Последняя печенька", desc: "Один раз лечит при HP < 25%.", sprite: "artifact_last_cookie_v2", rarity: "rare", implemented: true, mechanic: "once heal", tags: ["heal"] },
  { id: "artifact_tax_folder", name: "Налоговая папка", desc: "Толстые враги копят дебафф.", sprite: "artifact_tax_folder_v2", rarity: "rare", implemented: true, mechanic: "tank debuff", tags: ["tank"] },
  { id: "artifact_calendar_shard", name: "Осколок календаря", desc: "+25% duration. Зоны врагов живут дольше.", sprite: "artifact_calendar_shard_v2", rarity: "epic", implemented: true, mechanic: "+duration", tags: ["time"] },
  { id: "artifact_toxic_mug", name: "Токсичная кружка", desc: "Лужи больнее. Кофе лечит слабее.", sprite: "artifact_toxic_mug_v2", rarity: "rare", implemented: true, mechanic: "puddle damage", tags: ["coffee"] },
  { id: "artifact_whistle", name: "Свисток пожарной тревоги", desc: "Периодический knockback. Потом спринтеры.", sprite: "artifact_fire_drill_whistle_v2", rarity: "epic", implemented: true, mechanic: "periodic knockback", tags: ["afk"] },
  { id: "artifact_magnet_clip", name: "Магнитная скрепка", desc: "+40% pickup radius. XP летит быстрее.", sprite: "artifact_magnetic_paperclip_v2", rarity: "rare", implemented: true, mechanic: "+magnet", tags: ["pickup"] },
  { id: "artifact_inbox_zero", name: "Inbox Zero", desc: "Зачистка пачки даёт CDR.", sprite: "artifact_inbox_zero_v2", rarity: "epic", implemented: true, mechanic: "pack clear CDR", tags: ["cdr"] },
  { id: "artifact_black_budget", name: "Чёрный бюджет", desc: "Больше скрепок. Меньше хила.", sprite: "artifact_black_budget_v2", rarity: "rare", implemented: true, mechanic: "+clips -heal", tags: ["economy"] },
  { id: "artifact_destiny_memo", name: "Служебка судьбы", desc: "Иногда +1 карточка апгрейда. Одна может быть проклята.", sprite: "artifact_memo_of_destiny_v2", rarity: "legendary", implemented: true, mechanic: "+upgrade option", tags: ["upgrade"] },
];

export function getArtifact(id: string): ArtifactDef {
  return ARTIFACTS.find((a) => a.id === id) ?? ARTIFACTS[0];
}
