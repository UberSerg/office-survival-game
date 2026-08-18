import type { SynergyDef } from "../game/types";

export const SYNERGIES: SynergyDef[] = [
  {
    id: "syn_armored_memos",
    name: "Бронированные служебки",
    desc: "Бумага пробивает насквозь и иногда оставляет скрепочную мину.",
    requires: ["weapon_paper_stack", "weapon_stapler"],
    implemented: true,
  },
  {
    id: "syn_toner_coffee",
    name: "Кофе с тонером",
    desc: "Кружка оставляет токсичные лужи. Вкус как у принтера.",
    requires: ["weapon_mug", "weapon_toner"],
    implemented: true,
  },
  {
    id: "syn_dog_docs",
    name: "Служебный пёс с документами",
    desc: "Dash пса вешает DoT «штрафной акт». Подпишите в трёх экземплярах.",
    requires: ["companion_dog_security", "weapon_stapler"],
    implemented: true,
  },
  {
    id: "syn_ctrl_alt",
    name: "Ctrl+Alt+Испепелить",
    desc: "Клавиатура + лазер: радиальный взрыв жжёт DoT и прожигает луч шире.",
    requires: ["weapon_keyboard", "weapon_laser_pointer"],
    implemented: true,
  },
  {
    id: "syn_shame_deck",
    name: "Презентация личного провала",
    desc: "Проектор + визитки: конус стыда шире, визитки вешают страх.",
    requires: ["weapon_projector", "weapon_business_cards"],
    implemented: true,
  },
  {
    id: "syn_pizza_duck",
    name: "Пицца-дебаггер",
    desc: "Уточка + пицца: кусок рикошетит дольше, кряк оставляет крошки.",
    requires: ["weapon_rubber_duck", "weapon_pizza"],
    implemented: true,
  },
  {
    id: "syn_cat_keyboard",
    name: "Кот нажал что-то важное",
    desc: "Кот + клавиатура: прыжок почти всегда вызывает клавишный взрыв.",
    requires: ["companion_cat_accounting", "weapon_keyboard"],
    implemented: true,
  },
  {
    id: "syn_auto_snitch",
    name: "Автоматический доносчик",
    desc: "Мини-принтер + бумага: жалобы летят чаще и оставляют мины.",
    requires: ["companion_mini_printer", "weapon_paper_stack"],
    implemented: true,
  },
];
