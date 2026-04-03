import type { Vec2 } from "kaplay";
import { COLORS, RUN_DURATION } from "../config.js";
import { getSpawnableEnemies } from "../data/enemies.js";
import { spawnEnemy } from "../entities/enemy.js";
import { pickWeighted } from "../utils/math.js";
import type { GameCtx, RunState } from "../types.js";

function getSpawnPos(k: GameCtx, run: RunState): Vec2 {
    const center = run.player?.exists() ? run.player.pos : k.getCamPos();
    const radius = Math.max(k.width(), k.height()) * 0.75 + k.rand(140, 280);
    return center.add(k.Vec2.fromAngle(k.rand(0, 360)).scale(radius));
}

function getIntensity(elapsed: number): number {
    return 1 + elapsed * 0.022 + Math.sin(elapsed / 18) * 0.35 + Math.min(3.5, elapsed / 75);
}

export function createDirector(k: GameCtx, run: RunState) {
    return run.world.add([
        {
            update() {
                if (run.isGameplayPaused || run.finished || !run.player?.exists()) {
                    return;
                }

                run.elapsed += k.dt();

                if (run.elapsed >= RUN_DURATION) {
                    run.finish?.(true);
                    return;
                }

                const availableEnemies = getSpawnableEnemies(run.elapsed);
                const intensity = getIntensity(run.elapsed);
                const enemyCap = 36 + Math.floor(run.elapsed * 0.42);
                const currentEnemies = k.get("enemy").length;

                run.spawnBudget += k.dt() * (2.6 + intensity * 1.15);

                let spawnedThisFrame = 0;
                while (
                    availableEnemies.length
                    && run.spawnBudget >= 1
                    && currentEnemies + spawnedThisFrame < enemyCap
                    && spawnedThisFrame < 12
                ) {
                    const picked = pickWeighted(
                        availableEnemies,
                        (candidate) =>
                            candidate.weight * (1 + Math.max(0, run.elapsed - candidate.unlockAt) * 0.0025),
                    );

                    if (!picked || run.spawnBudget < picked.cost) {
                        break;
                    }

                    run.spawnBudget -= picked.cost;
                    spawnEnemy(k, run, picked.id, getSpawnPos(k, run));
                    spawnedThisFrame += 1;
                }

                if (run.elapsed >= run.nextEliteTime) {
                    run.nextEliteTime += 80;
                    spawnEnemy(k, run, "elite", getSpawnPos(k, run));
                    run.banner?.("ELITE VECTOR DETECTED", 1.7, COLORS.enemyElite);
                }
            },
        },
    ]);
}
