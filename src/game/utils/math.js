export function formatTime(totalSeconds) {
    const clamped = Math.max(0, Math.floor(totalSeconds));
    const minutes = Math.floor(clamped / 60)
        .toString()
        .padStart(2, "0");
    const seconds = (clamped % 60).toString().padStart(2, "0");
    return `${minutes}:${seconds}`;
}

export function normalizedOr(vec, fallback) {
    if (!vec || vec.len() <= 0.0001) {
        return fallback.clone();
    }
    return vec.unit();
}

export function nearestBy(origin, candidates, maxRange = Infinity) {
    let best = null;
    let bestDistance = maxRange;

    for (const candidate of candidates) {
        if (!candidate?.exists?.()) {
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

export function pickWeighted(items, getWeight = (item) => item.weight ?? 1) {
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

    for (const item of items) {
        cursor -= Math.max(0, getWeight(item));
        if (cursor <= 0) {
            return item;
        }
    }

    return items.at(-1) ?? null;
}

export function pickWeightedUnique(items, count, getWeight) {
    const pool = [...items];
    const picks = [];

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

export function spreadAngles(count, stepDegrees) {
    if (count <= 1) {
        return [0];
    }

    const start = -((count - 1) * stepDegrees) / 2;
    return Array.from({ length: count }, (_, index) => start + index * stepDegrees);
}

export function cloneWeapons(baseWeapons) {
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
