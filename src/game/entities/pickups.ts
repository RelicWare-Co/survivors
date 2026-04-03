import type { GameObj, Vec2 } from "kaplay";
import { COLORS, STAGE_CACHES } from "../config.js";
import type { GameCtx, RunState } from "../types.js";
import { spawnBurst, spawnFloatingText, spawnPulseRing } from "./fx.js";

type GemObj = GameObj & {
    value: number;
    phase: number;
    absorb(this: GemObj): void;
    stackValue(this: GemObj, extraValue: number): void;
    update(this: GemObj): void;
};

type CacheObj = GameObj & {
    phase: number;
    collected: boolean;
    activateCache(this: CacheObj): void;
    update(this: CacheObj): void;
};

function getGemAppearance(value: number) {
    if (value >= 32) {
        return {
            radius: 12,
            color: "#b8ff7a",
            outline: "#f2ffd0",
        };
    }
    if (value >= 12) {
        return {
            radius: 9,
            color: "#9bf067",
            outline: "#dbffbf",
        };
    }
    if (value >= 4) {
        return {
            radius: 7,
            color: COLORS.xp,
            outline: "#cbffd8",
        };
    }

    return {
        radius: 5,
        color: COLORS.xp,
        outline: "#cbffd8",
    };
}

function updateGemAppearance(k: GameCtx, gem: GemObj) {
    const appearance = getGemAppearance(gem.value);
    gem.radius = appearance.radius;
    gem.color = k.rgb(appearance.color);
    gem.outline.color = k.rgb(appearance.outline);
    gem.area.shape = new k.Circle(k.vec2(0), appearance.radius);
}

function findMergeTarget(k: GameCtx, pos: Vec2, maxDistance = 52): GemObj | null {
    let best: GemObj | null = null;
    let bestDistance = maxDistance;

    for (const gem of k.get("xp") as GemObj[]) {
        if (!gem.exists()) {
            continue;
        }

        const distance = gem.pos.dist(pos);
        if (distance < bestDistance) {
            bestDistance = distance;
            best = gem;
        }
    }

    return best;
}

function splitXpIntoBundles(totalValue: number): number[] {
    if (totalValue <= 16) {
        return [totalValue];
    }

    if (totalValue <= 32) {
        const first = Math.ceil(totalValue / 2);
        return [first, totalValue - first];
    }

    const bundles = [];
    let remaining = totalValue;

    while (remaining > 0) {
        const slotsLeft = 3 - bundles.length;
        const nextValue = Math.ceil(remaining / slotsLeft);
        bundles.push(nextValue);
        remaining -= nextValue;
    }

    return bundles;
}

export function spawnXpGem(
    k: GameCtx,
    run: RunState,
    pos: Vec2,
    value = 1,
): GemObj {
    const mergeTarget = findMergeTarget(k, pos);
    if (mergeTarget) {
        mergeTarget.stackValue(value);
        return mergeTarget;
    }

    const appearance = getGemAppearance(value);

    return run.world.add([
        k.pos(pos),
        k.anchor("center"),
        k.circle(appearance.radius),
        k.area({
            shape: new k.Circle(k.vec2(0), appearance.radius),
            collisionIgnore: ["enemy", "enemyBullet", "playerBullet"],
            isSensor: true,
        }),
        k.color(k.rgb(appearance.color)),
        k.outline(2, k.rgb(appearance.outline)),
        k.z(60),
        "pickup",
        "xp",
        {
            value,
            phase: k.rand(0, Math.PI * 2),
            absorb(this: GemObj) {
                if (!this.exists()) {
                    return;
                }

                run.gainXp?.(this.value);
                spawnBurst(k, run, this.pos, {
                    color: COLORS.xp,
                    count: 6,
                    radius: 2,
                    speedMin: 50,
                    speedMax: 120,
                    lifetime: 0.22,
                });
                this.destroy();
            },
            stackValue(this: GemObj, extraValue: number) {
                this.value += extraValue;
                updateGemAppearance(k, this);
            },
            update(this: GemObj) {
                if (run.isGameplayPaused || !run.player?.exists()) {
                    return;
                }

                const distance = this.pos.dist(run.player.pos);
                this.scale = k.vec2(1 + Math.sin(k.time() * 5 + this.phase) * 0.08);

                if (distance <= run.stats.pickupRadius) {
                    const direction = run.player.pos.sub(this.pos).unit();
                    const speed = run.stats.attractStrength + (run.stats.pickupRadius - distance) * 3.2;
                    this.move(direction.scale(speed));
                }

                this.z = Math.floor(this.pos.y) - 2;
            },
        },
    ]) as GemObj;
}

export function spawnXpBurst(k: GameCtx, run: RunState, pos: Vec2, totalValue: number) {
    for (const chunk of splitXpIntoBundles(totalValue)) {
        spawnXpGem(
            k,
            run,
            pos.add(k.Vec2.fromAngle(k.rand(0, 360)).scale(k.rand(0, 24))),
            chunk,
        );
    }
}

export function spawnStageCache(k: GameCtx, run: RunState, pos: Vec2): CacheObj {
    return run.world.add([
        k.pos(pos),
        k.anchor("center"),
        k.rotate(45),
        k.rect(30, 30, { radius: 6 }),
        k.area({
            shape: new k.Rect(k.vec2(-15, -15), 30, 30),
            isSensor: true,
        }),
        k.color(k.rgb(COLORS.cache)),
        k.outline(3, k.rgb(COLORS.cacheAccent)),
        k.z(58),
        "pickup",
        "cache",
        {
            phase: k.rand(0, Math.PI * 2),
            collected: false,
            activateCache(this: CacheObj) {
                if (this.collected) {
                    return;
                }

                this.collected = true;
                run.score += 75;

                if (run.player?.exists()) {
                    run.player.hp = Math.min(run.player.maxHP, run.player.hp + 20);
                }

                run.gainXp?.(22);
                run.banner?.("RESOURCE CACHE", 1.3, COLORS.cacheAccent);
                spawnPulseRing(k, run, this.pos, {
                    color: COLORS.cacheAccent,
                    maxRadius: 90,
                    duration: 0.4,
                });
                spawnBurst(k, run, this.pos, {
                    color: COLORS.cacheAccent,
                    count: 16,
                    radius: 3,
                    speedMin: 80,
                    speedMax: 260,
                    lifetime: 0.45,
                });
                spawnFloatingText(k, run, "+22 XP", this.pos.add(0, -20), COLORS.cacheAccent);
                this.destroy();
            },
            update(this: CacheObj) {
                if (run.isGameplayPaused) {
                    return;
                }

                this.angle += 40 * k.dt();
                this.scale = k.vec2(1 + Math.sin(k.time() * 3 + this.phase) * 0.1);
                this.z = Math.floor(this.pos.y) - 1;
            },
        },
    ]) as CacheObj;
}

export function spawnStageCaches(k: GameCtx, run: RunState) {
    for (const location of STAGE_CACHES) {
        spawnStageCache(k, run, k.vec2(location.x, location.y));
    }
}
