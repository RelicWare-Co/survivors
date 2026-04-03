import { COLORS } from "../config.js";
import type { RunState, UpgradeChoice, UpgradeDefinition } from "../types.js";

const UPGRADE_DEFS: UpgradeDefinition[] = [
    {
        id: "twin-barrels",
        title: "Twin Barrels",
        description: "El blaster suma otra bala en abanico.",
        color: COLORS.playerAccent,
        weight: 10,
        maxRank: 3,
        apply(run) {
            run.weapons.blaster.projectiles += 1;
            run.weapons.blaster.spread = Math.min(
                18,
                run.weapons.blaster.spread + 3,
            );
        },
    },
    {
        id: "rapid-feed",
        title: "Rapid Feed",
        description: "Mas cadencia y mas velocidad de proyectil.",
        color: COLORS.bullet,
        weight: 10,
        maxRank: 4,
        apply(run) {
            run.weapons.blaster.fireRate += 1.15;
            run.weapons.blaster.projectileSpeed += 55;
        },
    },
    {
        id: "heavy-rounds",
        title: "Heavy Rounds",
        description: "Sube dano, knockback y perforacion gradual.",
        color: COLORS.danger,
        weight: 8,
        maxRank: 4,
        apply(run, rank) {
            run.weapons.blaster.damage += 5;
            run.weapons.blaster.knockback += 28;
            run.weapons.blaster.size.width += 2;
            if (rank % 2 === 0) {
                run.weapons.blaster.pierce += 1;
            }
        },
    },
    {
        id: "gyro-drone",
        title: "Gyro Drone",
        description: "Desbloquea y mejora drones orbitales.",
        color: COLORS.drone,
        weight: 7,
        maxRank: 4,
        apply(run) {
            const drone = run.weapons.drone;
            drone.unlocked = true;
            drone.level += 1;

            if (drone.level === 1) {
                drone.count = 1;
            } else if (drone.level === 2) {
                drone.fireRate += 0.45;
                drone.damage += 5;
            } else if (drone.level === 3) {
                drone.count = 2;
                drone.orbitRadius += 10;
                drone.damage += 6;
            } else {
                drone.fireRate += 0.8;
                drone.damage += 7;
                drone.projectileSpeed += 80;
            }
        },
    },
    {
        id: "pulse-core",
        title: "Pulse Core",
        description: "Emite un pulso radial periodico.",
        color: COLORS.pulse,
        weight: 7,
        maxRank: 4,
        apply(run) {
            const pulse = run.weapons.pulse;
            pulse.unlocked = true;
            pulse.level += 1;
            pulse.cooldown = Math.max(1.8, pulse.cooldown - 0.75);
            pulse.damage += 12;
            pulse.radius += 20;

            if (run.weaponController) {
                run.weaponController.pulseCooldown = Math.min(
                    run.weaponController.pulseCooldown,
                    0.45,
                );
            }
        },
    },
    {
        id: "overdrive",
        title: "Overdrive",
        description: "Mas velocidad para kitear y reposicionarte.",
        color: COLORS.player,
        weight: 8,
        maxRank: 4,
        apply(run) {
            run.stats.moveSpeed += 24;
            run.stats.attractStrength += 20;
        },
    },
    {
        id: "magnet-field",
        title: "Magnet Field",
        description: "Aumenta el radio para recoger energia.",
        color: COLORS.xp,
        weight: 7,
        maxRank: 4,
        apply(run) {
            run.stats.pickupRadius += 32;
            run.stats.attractStrength += 40;
        },
    },
    {
        id: "plating",
        title: "Plating",
        description: "Mas vida maxima y una reparacion inmediata.",
        color: COLORS.cacheAccent,
        weight: 6,
        maxRank: 4,
        apply(run) {
            run.stats.maxHP += 18;

            if (run.player?.exists()) {
                run.player.maxHP = run.stats.maxHP;
                run.player.hp = Math.min(run.player.maxHP, run.player.hp + 22);
            }
        },
    },
    {
        id: "field-repair",
        title: "Field Repair",
        description: "Recupera vida y suma un pequeno boost ofensivo.",
        color: COLORS.cache,
        weight: 2,
        maxRank: 99,
        apply(run) {
            run.weapons.blaster.damage += 1.5;
            if (run.player?.exists()) {
                run.player.hp = Math.min(run.player.maxHP, run.player.hp + 18);
            }
        },
    },
    {
        id: "ricochet",
        title: "Ricochet",
        description: "Las balas rebotan entre enemigos cercanos.",
        color: COLORS.drone,
        weight: 6,
        maxRank: 3,
        apply(run, rank) {
            run.weapons.blaster.ricochet = (run.weapons.blaster.ricochet || 0) + 1;
            run.weapons.blaster.ricochetRange = 180 + rank * 40;
            run.weapons.blaster.damage += 2;
        },
    },
    {
        id: "critical-strike",
        title: "Critical Strike",
        description: "Probabilidad de golpe critico con mas dano.",
        color: COLORS.danger,
        weight: 7,
        maxRank: 4,
        apply(run, rank) {
            run.weapons.blaster.critChance = Math.min(0.35, (run.weapons.blaster.critChance || 0) + 0.08);
            run.weapons.blaster.critDamage = 1.5 + rank * 0.25;
        },
    },
];

const UPGRADE_BY_ID: Record<string, UpgradeDefinition> = Object.fromEntries(
    UPGRADE_DEFS.map((definition) => [definition.id, definition]),
);

export function getAvailableUpgrades(run: RunState): UpgradeDefinition[] {
    return UPGRADE_DEFS.filter((definition) => {
        const currentRank = run.upgradeRanks[definition.id] ?? 0;
        return currentRank < definition.maxRank;
    });
}

export function applyUpgrade(run: RunState, id: string): UpgradeDefinition | null {
    const definition = UPGRADE_BY_ID[id];
    if (!definition) {
        return null;
    }

    run.upgradeRanks[id] = (run.upgradeRanks[id] ?? 0) + 1;
    definition.apply(run, run.upgradeRanks[id]);

    return definition;
}
