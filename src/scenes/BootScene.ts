import Phaser from "phaser";
import { aliasV2Textures, V2_IMAGES } from "../game/assets";
import { preloadV4, registerV4Animations } from "../game/v4/v4Loader";

const IMAGES: Array<[string, string]> = [
  ["hero_clerk", "assets/sprites/heroes/hero_clerk.png"],
  ["hero_it", "assets/sprites/heroes/hero_it.png"],
  ["hero_intern", "assets/sprites/heroes/hero_intern.png"],
  ["hero_hr_oracle", "assets/sprites/heroes/hero_hr_oracle.png"],
  ["hero_accountant", "assets/sprites/heroes/hero_accountant.png"],
  ["hero_office_veteran", "assets/sprites/heroes/hero_office_veteran.png"],
  ["enemy_headset_manager", "assets/sprites/enemies/enemy_headset_manager.png"],
  ["enemy_hr_slime", "assets/sprites/enemies/enemy_hr_slime.png"],
  ["enemy_intern_coffee", "assets/sprites/enemies/enemy_intern_coffee.png"],
  ["enemy_paper_golem", "assets/sprites/enemies/enemy_paper_golem.png"],
  ["enemy_deadline_skeleton", "assets/sprites/enemies/enemy_deadline_skeleton.png"],
  ["enemy_lawyer_guard", "assets/sprites/enemies/enemy_lawyer_guard.png"],
  ["enemy_printer_prophet", "assets/sprites/enemies/enemy_printer_prophet.png"],
  ["enemy_rat_badge", "assets/sprites/enemies/enemy_rat_badge.png"],
  ["weapon_paper_stack", "assets/sprites/weapons/weapon_paper_stack.png"],
  ["weapon_stapler", "assets/sprites/weapons/weapon_stapler.png"],
  ["weapon_mug", "assets/sprites/weapons/weapon_mug.png"],
  ["weapon_laser_pointer", "assets/sprites/weapons/weapon_laser_pointer.png"],
  ["weapon_toner", "assets/sprites/weapons/weapon_toner.png"],
  ["weapon_keyboard", "assets/sprites/weapons/weapon_keyboard.png"],
  ["weapon_pizza", "assets/sprites/weapons/weapon_pizza.png"],
  ["weapon_projector", "assets/sprites/weapons/weapon_projector.png"],
  ["weapon_rubber_duck", "assets/sprites/weapons/weapon_rubber_duck.png"],
  ["weapon_business_cards", "assets/sprites/weapons/weapon_business_cards.png"],
  ["companion_dog_security", "assets/sprites/companions/companion_dog_security.png"],
  ["companion_cat_accounting", "assets/sprites/companions/companion_cat_accounting.png"],
  ["companion_mini_printer", "assets/sprites/companions/companion_mini_printer.png"],
  ["companion_rat_server", "assets/sprites/companions/companion_rat_server.png"],
  ["companion_pigeon_smoking", "assets/sprites/companions/companion_pigeon_smoking.png"],
  ["companion_cactus_reception", "assets/sprites/companions/companion_cactus_reception.png"],
  ["shrine_bonus", "assets/sprites/shrines/shrine_bonus.png"],
  ["shrine_overtime", "assets/sprites/shrines/shrine_overtime.png"],
  ["shrine_ceo", "assets/sprites/shrines/shrine_ceo.png"],
  ["shrine_cookie", "assets/sprites/shrines/shrine_cookie.png"],
  ["shrine_open_space", "assets/sprites/shrines/shrine_open_space.png"],
  ["shrine_approval", "assets/sprites/shrines/shrine_approval.png"],
  ["pickup_xp_gem", "assets/sprites/pickups/pickup_xp_gem.png"],
  ["pickup_paperclip_currency", "assets/sprites/pickups/pickup_paperclip_currency.png"],
  ["pickup_coffee_heal", "assets/sprites/pickups/pickup_coffee_heal.png"],
  ["pickup_magnet", "assets/sprites/pickups/pickup_magnet.png"],
  ["pickup_cookie", "assets/sprites/pickups/pickup_cookie.png"],
  ["room_mockup_large_office", "assets/sprites/rooms/room_mockup_large_office.png"],
];

export class BootScene extends Phaser.Scene {
  constructor() {
    super("BootScene");
  }

  preload(): void {
    const w = this.scale.width;
    const h = this.scale.height;
    const bar = this.add.rectangle(w / 2, h / 2, 320, 16, 0x3a2848).setOrigin(0.5);
    const fill = this.add.rectangle(w / 2 - 158, h / 2, 4, 10, 0xc9a227).setOrigin(0, 0.5);
    this.add
      .text(w / 2, h / 2 - 36, "Онбординг ассетов V4...", {
        fontFamily: "Segoe UI, Arial",
        fontSize: "18px",
        color: "#fff6e8",
      })
      .setOrigin(0.5);
    this.load.on("progress", (p: number) => {
      fill.width = 316 * p;
    });
    void bar;
    for (const [key, path] of IMAGES) this.load.image(key, path);
    for (const [key, path] of V2_IMAGES) this.load.image(key, path);
    preloadV4(this);
  }

  create(): void {
    aliasV2Textures(this);
    registerV4Animations(this);
    this.scene.start("MainMenuScene");
  }
}
