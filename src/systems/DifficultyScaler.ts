export function scaleFor(roomIndex: number) {
  return {
    hp: 1.4 + roomIndex * 0.22 + Math.floor(roomIndex / 5) * 0.25,
    dmg: 1.18 + roomIndex * 0.1,
    speed: 1.08 + roomIndex * 0.035,
    spawn: 1.34 + roomIndex * 0.17,
    elite: Math.min(0.045 + roomIndex * 0.012, 0.35),
    xp: 0.9 + roomIndex * 0.06,
  };
}
