export const DEBUG_CONFIG = {
  enabled: true,
  roomDurationSeconds: 150,
  forceUnlockAllContent: true,
  startingLevel: 1,
  xpMultiplier: 1.5,
  enemySpawnMultiplier: 1,
  bossSpawnEnabled: true,
  firstBossAtSeconds: 90,
  shrineCountPerRoom: 4,
  artifactRewardsEnabled: true,
  godMode: false,
  showStatsPanelByDefault: false,
  showDebugOverlay: true,
  maxEnemiesDebug: 300,
  maxProjectilesDebug: 500,
};

export function debugRoomDuration(): number {
  return DEBUG_CONFIG.enabled ? DEBUG_CONFIG.roomDurationSeconds : 600;
}

export function debugMaxEnemies(): number {
  return DEBUG_CONFIG.enabled ? DEBUG_CONFIG.maxEnemiesDebug : 250;
}

export function debugMaxProjectiles(): number {
  return DEBUG_CONFIG.enabled ? DEBUG_CONFIG.maxProjectilesDebug : 300;
}
