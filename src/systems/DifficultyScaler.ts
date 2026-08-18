export function scaleFor(roomIndex: number) {
  return {
    hp: 1 + roomIndex * 0.18 + Math.floor(roomIndex / 5) * 0.25,
    dmg: 1 + roomIndex * 0.08,
    speed: 1 + roomIndex * 0.025,
    spawn: 1 + roomIndex * 0.12,
    elite: Math.min(0.02 + roomIndex * 0.01, 0.35),
    xp: 1 + roomIndex * 0.06,
  };
}
