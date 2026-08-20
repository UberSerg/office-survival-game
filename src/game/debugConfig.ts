export const DEBUG_CONFIG = {
  enabled: true,
  roomDurationSeconds: 150,
  forceUnlockAllContent: true,
  startingLevel: 1,
  xpMultiplier: 1,
  enemySpawnMultiplier: 1,
  bossSpawnEnabled: true,
  firstBossAtSeconds: 110,
  shrineCountPerRoom: 3,
  artifactRewardsEnabled: true,
  godMode: false,
  showStatsPanelByDefault: false,
  showDebugOverlay: false,
  maxEnemiesDebug: 120,
  maxProjectilesDebug: 180,
  fxQuality: "full" as "full" | "low" | "off",
};

export function debugRoomDuration(): number {
  return DEBUG_CONFIG.enabled ? DEBUG_CONFIG.roomDurationSeconds : 600;
}

export function debugMaxEnemies(): number {
  return DEBUG_CONFIG.enabled ? DEBUG_CONFIG.maxEnemiesDebug : 80;
}

export function debugMaxProjectiles(): number {
  return DEBUG_CONFIG.enabled ? DEBUG_CONFIG.maxProjectilesDebug : 180;
}
