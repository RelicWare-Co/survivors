import type { Color, GameObj, KAPLAYCtx, Vec2 } from "kaplay";

export type GameCtx = KAPLAYCtx;
export type ColorValue = string | Color;

export interface WeaponSize {
    width: number;
    height: number;
}

export interface PlayerStats {
    radius: number;
    maxHP: number;
    moveSpeed: number;
    pickupRadius: number;
    attractStrength: number;
    invulnDuration: number;
    aimHoldTolerance: number;
}

export interface BlasterWeapon {
    unlocked: boolean;
    fireRate: number;
    damage: number;
    projectileSpeed: number;
    projectiles: number;
    spread: number;
    size: WeaponSize;
    pierce: number;
    knockback: number;
    range: number;
    ricochet?: number;
    ricochetRange?: number;
    critChance?: number;
    critDamage?: number;
}

export interface DroneWeapon {
    unlocked: boolean;
    level: number;
    count: number;
    orbitRadius: number;
    orbitSpeed: number;
    fireRate: number;
    damage: number;
    projectileSpeed: number;
    size: WeaponSize;
    pierce: number;
    knockback: number;
    range: number;
}

export interface PulseWeapon {
    unlocked: boolean;
    level: number;
    cooldown: number;
    damage: number;
    radius: number;
    knockback: number;
    growTime: number;
}

export interface WeaponState {
    blaster: BlasterWeapon;
    drone: DroneWeapon;
    pulse: PulseWeapon;
}

export interface RunMeta {
    bestTime: number;
    bestKills: number;
    bestLevel: number;
    bestScore: number;
    runs: number;
    victories: number;
}

export interface RunSummary {
    victory: boolean;
    time?: number;
    kills?: number;
    level?: number;
    score?: number;
}

export interface EnemyDefinition {
    id: string;
    kind: "circle" | "square" | "diamond";
    radius?: number;
    size?: number;
    hp: number;
    speed: number;
    damage: number;
    xp: number;
    weight: number;
    cost: number;
    unlockAt: number;
    preferredRange?: number;
    fireRate?: number;
    bulletSpeed?: number;
    bulletDamage?: number;
    color: string;
    outline: string;
    elite?: boolean;
    splitsOnDeath?: boolean;
}

export interface UpgradeChoice {
    id: string;
    title: string;
    description: string;
    color: string;
    weight: number;
}

export interface UpgradeDefinition extends UpgradeChoice {
    maxRank: number;
    apply(run: RunState, rank: number): void;
}

export interface WeaponControllerHandle {
    pulseCooldown: number;
}

export interface PlayerObj extends GameObj {
    aimDir: Vec2;
    invulnTimer: number;
    takeDamage(amount: number, fromPos?: Vec2): boolean;
}

export interface RunState {
    elapsed: number;
    spawnBudget: number;
    nextEliteTime: number;
    finished: boolean;
    isGameplayPaused: boolean;
    choiceOpen: boolean;
    kills: number;
    score: number;
    level: number;
    xp: number;
    xpToNext: number;
    pendingLevelUps: number;
    currentChoices: UpgradeChoice[];
    upgradeRanks: Record<string, number>;
    stats: PlayerStats;
    weapons: WeaponState;
    player: PlayerObj | null;
    world: GameObj;
    fx: GameObj;
    ui: GameObj;
    weaponController: WeaponControllerHandle | null;
    refreshHud?: () => void;
    banner?: (label: string, duration?: number, color?: ColorValue) => void;
    finish?: (victory: boolean) => void;
    gainXp?: (amount: number) => void;
}
