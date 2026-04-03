import type { GameObj, Vec2 } from "kaplay";
import type { WeaponState } from "../types.js";

export function formatTime(totalSeconds: number): string {
    const clamped = Math.max(0, Math.floor(totalSeconds));
    const minutes = Math.floor(clamped / 60)
        .toString()
        .padStart(2, "0");
    const seconds = (clamped % 60).toString().padStart(2, "0");
    return `${minutes}:${seconds}`;
}

export function normalizedOr(vec: Vec2 | null | undefined, fallback: Vec2): Vec2 {
    if (!vec || vec.len() <= 0.0001) {
        return fallback.clone();
    }
    return vec.unit();
}

export function nearestBy<T extends GameObj>(
    origin: Vec2,
    candidates: readonly T[],
    maxRange = Infinity,
): T | null {
    let best: T | null = null;
    let bestDistance = maxRange;

    for (const candidate of candidates) {
        if (!candidate.exists()) {
            continue;
        }

        const distance = origin.dist(candidate.pos);
        if (distance < bestDistance) {
            bestDistance = distance;
            best = candidate;
        }
    }

    return best;
}

export function pickWeighted<T extends { weight?: number }>(
    items: readonly T[],
    getWeight: (item: T) => number = (item) => item.weight ?? 1,
): T | null {
    if (!items.length) {
        return null;
    }

    const totalWeight = items.reduce(
        (sum, item) => sum + Math.max(0, getWeight(item)),
        0,
    );

    if (totalWeight <= 0) {
        return items[0];
    }

    let cursor = Math.random() * totalWeight;
    let best: T | null = null;

    for (const item of items) {
        cursor -= Math.max(0, getWeight(item));
        if (cursor <= 0) {
            best = item;
            return item;
        }
    }

    return best ?? items[items.length - 1] ?? null;
}

export function pickWeightedUnique<T extends { weight?: number }>(
    items: readonly T[],
    count: number,
    getWeight: (item: T) => number = (item) => item.weight ?? 1,
): T[] {
    const pool = [...items];
    const picks: T[] = [];

    while (pool.length && picks.length < count) {
        const picked = pickWeighted(pool, getWeight);
        if (!picked) {
            break;
        }
        picks.push(picked);
        pool.splice(pool.indexOf(picked), 1);
    }

    return picks;
}

export function spreadAngles(count: number, stepDegrees: number): number[] {
    if (count <= 1) {
        return [0];
    }

    const start = -((count - 1) * stepDegrees) / 2;
    return Array.from({ length: count }, (_, index) => start + index * stepDegrees);
}

export function cloneWeapons(baseWeapons: WeaponState): WeaponState {
    return {
        blaster: {
            ...baseWeapons.blaster,
            size: { ...baseWeapons.blaster.size },
        },
        drone: {
            ...baseWeapons.drone,
            size: { ...baseWeapons.drone.size },
        },
        pulse: {
            ...baseWeapons.pulse,
        },
    };
}
