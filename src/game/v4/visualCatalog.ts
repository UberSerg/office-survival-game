export type VisualCategory = "heroes" | "enemies" | "bosses" | "companions";

export interface ActorVisual {
  actor: string;
  category: VisualCategory;
  frames: number;
  fps: number;
  renderScale: number;
  shadowScale: number;
  depthOffset: number;
}

export interface VfxSheet {
  key: string;
  file: string;
  frameWidth: number;
  frameHeight: number;
  frameCount: number;
  fps: number;
  lifeMs: number;
}

export function frameKey(actor: string, i: number): string {
  return `v4_${actor}_${String(i).padStart(2, "0")}`;
}

export function idleKey(actor: string): string {
  return frameKey(actor, 0);
}

export function walkAnim(actor: string): string {
  return `v4_${actor}_walk`;
}

export function idleAnim(actor: string): string {
  return `v4_${actor}_idle`;
}

export function framePath(category: VisualCategory, actor: string, i: number): string {
  return `assets/v4/${category}/${actor}/${actor}_frame_${String(i).padStart(2, "0")}.png`;
}

const HEROES: ActorVisual[] = [
  { actor: "hero_paper_clerk", category: "heroes", frames: 5, fps: 8, renderScale: 0.46, shadowScale: 0.9, depthOffset: 20 },
  { actor: "hero_it_hacker", category: "heroes", frames: 5, fps: 8, renderScale: 0.46, shadowScale: 0.9, depthOffset: 20 },
  { actor: "hero_coffee_runner", category: "heroes", frames: 5, fps: 9, renderScale: 0.46, shadowScale: 0.85, depthOffset: 20 },
  { actor: "hero_hr_oracle", category: "heroes", frames: 5, fps: 8, renderScale: 0.46, shadowScale: 0.9, depthOffset: 20 },
  { actor: "hero_accountant", category: "heroes", frames: 5, fps: 8, renderScale: 0.46, shadowScale: 0.95, depthOffset: 20 },
  { actor: "hero_office_veteran", category: "heroes", frames: 5, fps: 7, renderScale: 0.5, shadowScale: 1, depthOffset: 20 },
];

const ENEMIES: ActorVisual[] = [
  { actor: "enemy_headset_colleague", category: "enemies", frames: 4, fps: 8, renderScale: 0.36, shadowScale: 0.8, depthOffset: 12 },
  { actor: "enemy_middle_manager", category: "enemies", frames: 4, fps: 7, renderScale: 0.44, shadowScale: 1, depthOffset: 12 },
  { actor: "enemy_hr_slime", category: "enemies", frames: 4, fps: 10, renderScale: 0.34, shadowScale: 0.7, depthOffset: 12 },
  { actor: "enemy_coffee_intern", category: "enemies", frames: 4, fps: 10, renderScale: 0.34, shadowScale: 0.7, depthOffset: 12 },
  { actor: "enemy_paper_golem", category: "enemies", frames: 4, fps: 6, renderScale: 0.48, shadowScale: 1.15, depthOffset: 12 },
  { actor: "enemy_deadline_skeleton", category: "enemies", frames: 4, fps: 9, renderScale: 0.38, shadowScale: 0.75, depthOffset: 12 },
  { actor: "enemy_legal_guard", category: "enemies", frames: 4, fps: 7, renderScale: 0.42, shadowScale: 0.95, depthOffset: 12 },
  { actor: "enemy_printer_prophet", category: "enemies", frames: 4, fps: 7, renderScale: 0.42, shadowScale: 0.95, depthOffset: 12 },
  { actor: "enemy_badge_rat", category: "enemies", frames: 4, fps: 11, renderScale: 0.32, shadowScale: 0.6, depthOffset: 12 },
  { actor: "enemy_office_chair_rider", category: "enemies", frames: 4, fps: 10, renderScale: 0.4, shadowScale: 0.85, depthOffset: 12 },
];

const BOSSES: ActorVisual[] = [
  { actor: "boss_ceo_bulldozer", category: "bosses", frames: 3, fps: 5, renderScale: 0.62, shadowScale: 1.6, depthOffset: 16 },
  { actor: "boss_chief_accountant", category: "bosses", frames: 3, fps: 5, renderScale: 0.62, shadowScale: 1.6, depthOffset: 16 },
  { actor: "boss_treasury_tycoon", category: "bosses", frames: 3, fps: 5, renderScale: 0.62, shadowScale: 1.6, depthOffset: 16 },
  { actor: "boss_hr_director", category: "bosses", frames: 3, fps: 5, renderScale: 0.62, shadowScale: 1.6, depthOffset: 16 },
  { actor: "boss_printer_colossus", category: "bosses", frames: 3, fps: 5, renderScale: 0.68, shadowScale: 1.8, depthOffset: 16 },
  { actor: "boss_shadow_ceo", category: "bosses", frames: 3, fps: 5, renderScale: 0.64, shadowScale: 1.7, depthOffset: 16 },
];

const COMPANIONS: ActorVisual[] = [
  { actor: "comp_accounting_cat", category: "companions", frames: 3, fps: 6, renderScale: 0.38, shadowScale: 0.65, depthOffset: 19 },
  { actor: "comp_security_dog", category: "companions", frames: 3, fps: 7, renderScale: 0.4, shadowScale: 0.75, depthOffset: 19 },
  { actor: "comp_server_rat", category: "companions", frames: 3, fps: 8, renderScale: 0.34, shadowScale: 0.55, depthOffset: 19 },
  { actor: "comp_smoker_pigeon", category: "companions", frames: 3, fps: 8, renderScale: 0.36, shadowScale: 0.5, depthOffset: 19 },
  { actor: "comp_printer_bot", category: "companions", frames: 3, fps: 6, renderScale: 0.4, shadowScale: 0.8, depthOffset: 19 },
  { actor: "comp_roomba_auditor", category: "companions", frames: 3, fps: 8, renderScale: 0.36, shadowScale: 0.7, depthOffset: 19 },
];

export const V4_ACTORS: ActorVisual[] = [...HEROES, ...ENEMIES, ...BOSSES, ...COMPANIONS];

const ACTOR_BY_NAME = new Map(V4_ACTORS.map((a) => [a.actor, a]));

/** Game entity ids / old sprite keys → V4 actor folder name. */
export const ENTITY_TO_ACTOR: Record<string, string> = {
  hero_clerk: "hero_paper_clerk",
  hero_clerk_v2: "hero_paper_clerk",
  hero_it: "hero_it_hacker",
  hero_it_v2: "hero_it_hacker",
  hero_intern: "hero_coffee_runner",
  hero_intern_v2: "hero_coffee_runner",
  hero_hr_oracle: "hero_hr_oracle",
  hero_hr_oracle_v2: "hero_hr_oracle",
  hero_accountant: "hero_accountant",
  hero_accountant_v2: "hero_accountant",
  hero_office_veteran: "hero_office_veteran",
  hero_office_elder_v2: "hero_office_veteran",
  enemy_headset_manager: "enemy_headset_colleague",
  enemy_headset_colleague_v2: "enemy_headset_colleague",
  enemy_middle_manager: "enemy_middle_manager",
  enemy_middle_manager_v2: "enemy_middle_manager",
  enemy_hr_slime: "enemy_hr_slime",
  enemy_hr_slime_v2: "enemy_hr_slime",
  enemy_intern_coffee: "enemy_coffee_intern",
  enemy_coffee_intern_v2: "enemy_coffee_intern",
  enemy_paper_golem: "enemy_paper_golem",
  enemy_paper_golem_v2: "enemy_paper_golem",
  enemy_deadline_skeleton: "enemy_deadline_skeleton",
  enemy_deadline_skeleton_v2: "enemy_deadline_skeleton",
  enemy_lawyer_guard: "enemy_legal_guard",
  enemy_legal_guard_v2: "enemy_legal_guard",
  enemy_printer_prophet: "enemy_printer_prophet",
  enemy_printer_prophet_v2: "enemy_printer_prophet",
  enemy_rat_badge: "enemy_badge_rat",
  enemy_badge_rat_v2: "enemy_badge_rat",
  enemy_office_chair_rider: "enemy_office_chair_rider",
  enemy_office_chair_rider_v2: "enemy_office_chair_rider",
  enemy_calendar_assistant: "enemy_headset_colleague",
  enemy_calendar_assistant_v2: "enemy_headset_colleague",
  enemy_meeting_ghost: "enemy_headset_colleague",
  enemy_meeting_ghost_v2: "enemy_headset_colleague",
  enemy_budget_vampire: "enemy_hr_slime",
  enemy_budget_vampire_v2: "enemy_hr_slime",
  enemy_spreadsheet_zombie: "enemy_paper_golem",
  enemy_spreadsheet_zombie_v2: "enemy_paper_golem",
  enemy_toxic_coach: "enemy_middle_manager",
  enemy_toxic_coach_v2: "enemy_middle_manager",
  enemy_micromanager: "enemy_middle_manager",
  enemy_micromanager_v2: "enemy_middle_manager",
  enemy_corporate_mime: "enemy_legal_guard",
  enemy_corporate_mime_v2: "enemy_legal_guard",
  enemy_security_clone: "enemy_legal_guard",
  enemy_security_clone_v2: "enemy_legal_guard",
  enemy_ventilation_gremlin: "enemy_badge_rat",
  enemy_ventilation_gremlin_v2: "enemy_badge_rat",
  enemy_nda_bat: "enemy_badge_rat",
  enemy_nda_bat_v2: "enemy_badge_rat",
  boss_middle_manager: "boss_ceo_bulldozer",
  boss_middle_manager_v2: "boss_ceo_bulldozer",
  boss_chief_accountant: "boss_chief_accountant",
  boss_chief_accountant_v2: "boss_chief_accountant",
  boss_treasury_chief: "boss_treasury_tycoon",
  boss_treasury_chief_v2: "boss_treasury_tycoon",
  boss_hr_director: "boss_hr_director",
  boss_hr_director_v2: "boss_hr_director",
  boss_ceo_assistant: "boss_ceo_bulldozer",
  boss_ceo_assistant_v2: "boss_ceo_bulldozer",
  boss_printer_colossus: "boss_printer_colossus",
  boss_printer_colossus_v2: "boss_printer_colossus",
  boss_calendar_hydra: "boss_treasury_tycoon",
  boss_calendar_hydra_v2: "boss_treasury_tycoon",
  boss_ceo_avatar: "boss_shadow_ceo",
  boss_ceo_avatar_v2: "boss_shadow_ceo",
  companion_cat_accounting: "comp_accounting_cat",
  companion_accounting_cat_v2: "comp_accounting_cat",
  companion_dog_security: "comp_security_dog",
  companion_security_dog_v2: "comp_security_dog",
  companion_rat_server: "comp_server_rat",
  companion_server_rat_v2: "comp_server_rat",
  companion_pigeon_smoking: "comp_smoker_pigeon",
  companion_smoking_pigeon_v2: "comp_smoker_pigeon",
  companion_mini_printer: "comp_printer_bot",
  companion_mini_printer_v2: "comp_printer_bot",
  companion_roomba_auditor: "comp_roomba_auditor",
  companion_roomba_auditor_v2: "comp_roomba_auditor",
};

export const SHRINE_V4: Record<string, string> = {
  shrine_bonus: "shrine_bonus_gift",
  shrine_bonus_v2: "shrine_bonus_gift",
  shrine_overtime: "shrine_overtime_clock",
  shrine_overtime_v2: "shrine_overtime_clock",
  shrine_ceo: "shrine_ceo_golden_bust",
  shrine_ceo_v2: "shrine_ceo_golden_bust",
  shrine_cookie: "shrine_cookie_relief",
  shrine_last_cookie_v2: "shrine_cookie_relief",
  shrine_open_space: "shrine_open_space_zen",
  shrine_open_space_v2: "shrine_open_space_zen",
  shrine_approval: "shrine_approval_stamp",
  shrine_approval_v2: "shrine_approval_stamp",
};

export const PICKUP_V4: Record<string, string> = {
  pickup_xp_gem: "pickup_xp_orb_m",
  pickup_xp_gem_v2: "pickup_xp_orb_m",
  pickup_paperclip_currency: "pickup_paperclip_m",
  pickup_paperclip_v2: "pickup_paperclip_m",
  pickup_coffee_heal: "pickup_heal_coffee",
  pickup_coffee_v2: "pickup_heal_coffee",
  pickup_magnet: "pickup_magnet",
  pickup_magnet_v2: "pickup_magnet",
  pickup_cookie: "pickup_cookie",
  pickup_cookie_v2: "pickup_cookie",
};

export const PICKUP_FILES = [
  "pickup_xp_orb_xl",
  "pickup_xp_orb_l",
  "pickup_xp_orb_m",
  "pickup_xp_orb_s",
  "pickup_paperclip_l",
  "pickup_paperclip_m",
  "pickup_paperclip_s",
  "pickup_paperclip_xs",
  "pickup_magnet",
  "pickup_heal_coffee",
  "pickup_cookie",
  "pickup_crown_coin",
  "pickup_heart",
  "pickup_pencil",
  "pickup_pen",
  "pickup_pushpins",
  "pickup_paper_airplanes",
  "pickup_binder_clips",
];

export const ENV_FILES = [
  "floor_tile_beige",
  "floor_tile_gray",
  "carpet_tile_blue",
  "office_wall_segment",
  "office_desk",
  "meeting_table",
  "cubicle_divider",
  "plant_large",
  "water_cooler",
  "copier_printer",
  "sofa_corner",
  "vending_machine",
  "whiteboard",
  "it_cart",
  "filing_cabinet",
  "server_rack",
];

export const SHRINE_FILES = [
  "shrine_bonus_gift",
  "shrine_overtime_clock",
  "shrine_ceo_golden_bust",
  "shrine_cookie_relief",
  "shrine_open_space_zen",
  "shrine_approval_stamp",
];

export const VFX_SHEETS: VfxSheet[] = [
  { key: "vfx_paper_impact", file: "vfx_paper_impact_strip.png", frameWidth: 154, frameHeight: 152, frameCount: 3, fps: 14, lifeMs: 280 },
  { key: "vfx_stapler_burst", file: "vfx_stapler_burst_strip.png", frameWidth: 132, frameHeight: 137, frameCount: 6, fps: 16, lifeMs: 380 },
  { key: "vfx_toner_smoke", file: "vfx_toner_smoke_strip.png", frameWidth: 181, frameHeight: 187, frameCount: 7, fps: 12, lifeMs: 520 },
  { key: "vfx_coffee_splash", file: "vfx_coffee_splash_strip.png", frameWidth: 158, frameHeight: 157, frameCount: 5, fps: 14, lifeMs: 360 },
  { key: "vfx_laser_hit", file: "vfx_laser_hit_strip.png", frameWidth: 158, frameHeight: 167, frameCount: 5, fps: 16, lifeMs: 320 },
  { key: "vfx_xp_burst", file: "vfx_xp_orb_strip.png", frameWidth: 159, frameHeight: 157, frameCount: 8, fps: 12, lifeMs: 420 },
  { key: "vfx_small_explosion", file: "vfx_small_explosion_strip.png", frameWidth: 159, frameHeight: 142, frameCount: 3, fps: 12, lifeMs: 280 },
  { key: "vfx_office_explosion", file: "vfx_office_explosion_strip.png", frameWidth: 254, frameHeight: 232, frameCount: 5, fps: 12, lifeMs: 520 },
  { key: "vfx_blood_decal", file: "vfx_blood_decals_strip.png", frameWidth: 126, frameHeight: 132, frameCount: 10, fps: 8, lifeMs: 900 },
  { key: "vfx_ink_decal", file: "vfx_ink_decals_strip.png", frameWidth: 142, frameHeight: 147, frameCount: 9, fps: 8, lifeMs: 900 },
  { key: "vfx_muzzle_flash", file: "vfx_muzzle_flash_strip.png", frameWidth: 148, frameHeight: 137, frameCount: 4, fps: 18, lifeMs: 220 },
  { key: "vfx_shrine_activation", file: "vfx_shrine_activation_strip.png", frameWidth: 158, frameHeight: 150, frameCount: 8, fps: 12, lifeMs: 640 },
  { key: "vfx_boss_warning", file: "vfx_boss_warning_strip.png", frameWidth: 107, frameHeight: 106, frameCount: 12, fps: 10, lifeMs: 800 },
];

export function actorVisual(actor: string): ActorVisual | undefined {
  return ACTOR_BY_NAME.get(actor);
}

export function actorForEntity(id: string): string | undefined {
  if (ACTOR_BY_NAME.has(id)) return id;
  return ENTITY_TO_ACTOR[id];
}

export function pickupKeyFor(kind: string, value: number): string {
  if (kind === "xp") {
    if (value >= 12) return "v4_pickup_xp_orb_xl";
    if (value >= 6) return "v4_pickup_xp_orb_l";
    if (value >= 3) return "v4_pickup_xp_orb_m";
    return "v4_pickup_xp_orb_s";
  }
  if (kind === "paperclip") {
    if (value >= 8) return "v4_pickup_paperclip_l";
    if (value >= 4) return "v4_pickup_paperclip_m";
    if (value >= 2) return "v4_pickup_paperclip_s";
    return "v4_pickup_paperclip_xs";
  }
  if (kind === "heal") return "v4_pickup_heal_coffee";
  if (kind === "magnet") return "v4_pickup_magnet";
  if (kind === "cookie") return "v4_pickup_cookie";
  return "v4_pickup_xp_orb_m";
}

export function shrineKeyFor(id: string): string | undefined {
  const file = SHRINE_V4[id];
  return file ? `v4_${file}` : undefined;
}
