import Phaser from "phaser";
import { WORLD_HEIGHT, WORLD_WIDTH } from "../game/constants";

export type RoomThemeId = "open_space" | "meeting" | "archive" | "server" | "ceo" | "lounge";

interface Theme {
  id: RoomThemeId;
  floor: string;
  bg: number;
  props: Array<[string, number, number, number]>;
  blockers: Array<[string, number, number, number, number]>;
}

const THEMES: Record<string, Theme> = {
  room_eternal_call: {
    id: "meeting",
    floor: "v4_carpet_tile_blue",
    bg: 0x3d4a63,
    props: [
      ["v4_whiteboard", 640, 160, 0.42],
      ["v4_whiteboard", 2480, 160, 0.42],
      ["v4_plant_large", 180, 980, 0.4],
      ["v4_plant_large", 3020, 980, 0.4],
      ["v4_copier_printer", 1600, 170, 0.4],
    ],
    blockers: [
      ["v4_meeting_table", 1100, 720, 0.5, 0],
      ["v4_meeting_table", 2100, 1280, 0.5, 0],
      ["v4_office_desk", 760, 1480, 0.42, 0],
      ["v4_office_desk", 2440, 560, 0.42, 0],
    ],
  },
  room_toxic_positivity: {
    id: "open_space",
    floor: "v4_floor_tile_beige",
    bg: 0xcfc3ae,
    props: [
      ["v4_plant_large", 220, 900, 0.42],
      ["v4_plant_large", 2980, 1100, 0.42],
      ["v4_water_cooler", 1600, 180, 0.4],
      ["v4_copier_printer", 1680, 1820, 0.38],
    ],
    blockers: [
      ["v4_cubicle_divider", 900, 700, 0.48, 0],
      ["v4_cubicle_divider", 900, 980, 0.48, 0],
      ["v4_cubicle_divider", 2300, 700, 0.48, 0],
      ["v4_cubicle_divider", 2300, 980, 0.48, 0],
      ["v4_office_desk", 1180, 700, 0.4, 0],
      ["v4_office_desk", 2020, 1280, 0.4, 0],
      ["v4_office_desk", 1600, 1280, 0.4, 0],
    ],
  },
  room_kpi_archive: {
    id: "archive",
    floor: "v4_floor_tile_gray",
    bg: 0x9aa3a8,
    props: [
      ["v4_plant_large", 200, 1000, 0.36],
      ["v4_whiteboard", 1600, 150, 0.4],
    ],
    blockers: [
      ["v4_filing_cabinet", 720, 640, 0.46, 0],
      ["v4_filing_cabinet", 720, 860, 0.46, 0],
      ["v4_filing_cabinet", 2480, 640, 0.46, 0],
      ["v4_filing_cabinet", 2480, 860, 0.46, 0],
      ["v4_filing_cabinet", 1100, 1500, 0.46, 0],
      ["v4_filing_cabinet", 2100, 1500, 0.46, 0],
      ["v4_office_desk", 1600, 720, 0.4, 0],
    ],
  },
  room_last_cookie: {
    id: "lounge",
    floor: "v4_floor_tile_beige",
    bg: 0xd4c4a8,
    props: [
      ["v4_plant_large", 260, 860, 0.42],
      ["v4_plant_large", 2940, 860, 0.42],
      ["v4_whiteboard", 1600, 150, 0.36],
    ],
    blockers: [
      ["v4_vending_machine", 620, 620, 0.5, 0],
      ["v4_vending_machine", 2580, 620, 0.5, 0],
      ["v4_sofa_corner", 900, 1400, 0.48, 0],
      ["v4_sofa_corner", 2300, 1400, 0.48, 0],
      ["v4_water_cooler", 1600, 1680, 0.42, 0],
      ["v4_meeting_table", 1100, 1280, 0.46, 0],
    ],
  },
  room_ceo_lobby: {
    id: "ceo",
    floor: "v4_carpet_tile_blue",
    bg: 0x2c241c,
    props: [
      ["v4_plant_large", 240, 720, 0.48],
      ["v4_plant_large", 2960, 720, 0.48],
      ["v4_plant_large", 240, 1400, 0.48],
      ["v4_plant_large", 2960, 1400, 0.48],
    ],
    blockers: [
      ["v4_office_desk", 1600, 520, 0.52, 0],
      ["v4_meeting_table", 1100, 1200, 0.46, 0],
      ["v4_meeting_table", 2100, 1200, 0.46, 0],
      ["v4_filing_cabinet", 700, 900, 0.44, 0],
      ["v4_filing_cabinet", 2500, 900, 0.44, 0],
    ],
  },
  room_server_no_ac: {
    id: "server",
    floor: "v4_floor_tile_gray",
    bg: 0x2a3036,
    props: [
      ["v4_it_cart", 1600, 180, 0.42],
      ["v4_it_cart", 1600, 1820, 0.42],
      ["v4_copier_printer", 480, 1000, 0.36],
    ],
    blockers: [
      ["v4_server_rack", 780, 560, 0.5, 0],
      ["v4_server_rack", 780, 820, 0.5, 0],
      ["v4_server_rack", 780, 1080, 0.5, 0],
      ["v4_server_rack", 2420, 560, 0.5, 0],
      ["v4_server_rack", 2420, 820, 0.5, 0],
      ["v4_server_rack", 2420, 1080, 0.5, 0],
      ["v4_office_desk", 1600, 1280, 0.4, 0],
    ],
  },
};

export function themeForRoom(roomId: string): Theme {
  return THEMES[roomId] ?? THEMES.room_toxic_positivity;
}

export function drawRoomTheme(scene: Phaser.Scene, roomId: string): Phaser.Physics.Arcade.StaticGroup {
  const theme = themeForRoom(roomId);
  scene.cameras.main.setBackgroundColor(theme.bg);
  const floorKey = scene.textures.exists(theme.floor) ? theme.floor : "";
  if (floorKey) {
    scene.add
      .tileSprite(0, 0, WORLD_WIDTH, WORLD_HEIGHT, floorKey)
      .setOrigin(0)
      .setDepth(0)
      .setTileScale(0.5, 0.5);
  } else {
    const g = scene.add.graphics().setDepth(0);
    for (let y = 0; y < WORLD_HEIGHT; y += 64) {
      for (let x = 0; x < WORLD_WIDTH; x += 64) {
        g.fillStyle((x + y) % 128 === 0 ? 0xd9cbb3 : 0xd2c2a6);
        g.fillRect(x, y, 64, 64);
      }
    }
  }
  if (scene.textures.exists("v4_office_wall_segment")) {
    for (let x = 80; x < WORLD_WIDTH; x += 280) {
      scene.add.image(x, 48, "v4_office_wall_segment").setScale(0.42).setAlpha(0.9).setDepth(1);
    }
  }
  const statics = scene.physics.add.staticGroup();
  for (const [key, x, y, scale] of theme.props) {
    if (!scene.textures.exists(key)) continue;
    scene.add.image(x, y, key).setScale(scale).setDepth(3 + y * 0.001);
  }
  for (const [key, x, y, scale] of theme.blockers) {
    if (!scene.textures.exists(key)) continue;
    const img = scene.add.image(x, y, key).setScale(scale).setDepth(4 + y * 0.001);
    const body = scene.add.rectangle(x, y + 8, img.displayWidth * 0.72, img.displayHeight * 0.42, 0x000000, 0);
    statics.add(body);
  }
  return statics;
}
