import type { PlayerStats, WeaponState } from "./types.js";

export const COLORS = {
    background: "#06131d",
    grid: "#0f2434",
    gridStrong: "#17384d",
    player: "#7ce7ff",
    playerAccent: "#ffd166",
    playerCore: "#ffffff",
    enemySeeker: "#ff6b6b",
    enemyBruiser: "#ff9f43",
    enemyGunner: "#ff4d6d",
    enemyElite: "#f72585",
    enemyBullet: "#ffd6de",
    bullet: "#ffe66d",
    drone: "#72efdd",
    pulse: "#c77dff",
    xp: "#7ae582",
    cache: "#8ecae6",
    cacheAccent: "#caf0f8",
    panel: "#0d1b2a",
    panelLine: "#294861",
    text: "#f8fbff",
    subtext: "#98a7b6",
    danger: "#ff7b7b",
    health: "#ff4d6d",
    healthBg: "#3c1220",
    xpBar: "#72efdd",
    xpBg: "#0f3d3a",
} satisfies Record<string, string>;

export const RUN_DURATION = 300;
export const CAMERA_LERP = 0.14;
export const GRID_SIZE = 96;
export const UI_Z = 2000;

export const STAGE_CACHES = [
    { x: 720, y: 0 },
    { x: -720, y: 0 },
    { x: 0, y: 720 },
    { x: 0, y: -720 },
] satisfies Array<{ x: number; y: number }>;

export const PLAYER_BASE = {
    radius: 18,
    maxHP: 100,
    moveSpeed: 280,
    pickupRadius: 140,
    attractStrength: 290,
    invulnDuration: 0.55,
    aimHoldTolerance: 10,
} satisfies PlayerStats;

export const WEAPON_BASE = {
    blaster: {
        unlocked: true,
        fireRate: 6.5,
        damage: 16,
        projectileSpeed: 760,
        projectiles: 1,
        spread: 10,
        size: { width: 20, height: 6 },
        pierce: 0,
        knockback: 100,
        range: 880,
    },
    drone: {
        unlocked: false,
        level: 0,
        count: 0,
        orbitRadius: 58,
        orbitSpeed: 84,
        fireRate: 1.15,
        damage: 10,
        projectileSpeed: 640,
        size: { width: 14, height: 5 },
        pierce: 0,
        knockback: 70,
        range: 680,
    },
    pulse: {
        unlocked: false,
        level: 0,
        cooldown: 4.8,
        damage: 18,
        radius: 110,
        knockback: 180,
        growTime: 0.26,
    },
} satisfies WeaponState;

export function getXpToNextLevel(level: number): number {
    return Math.floor(18 + level * 8 + Math.pow(level, 1.18) * 2);
}
