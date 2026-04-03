import type { GameCtx, RunState } from "../types.js";

export function createCombatSystem(k: GameCtx, run: RunState): void {
    k.onCollide("playerBullet", "enemy", (bullet, enemy) => {
        if (run.finished || run.isGameplayPaused) {
            return;
        }

        if (!bullet.exists() || !enemy.exists() || !enemy.takeHit) {
            return;
        }

        const hitApplied = enemy.takeHit(
            bullet.damage,
            bullet.dir,
            bullet.knockback ?? 0,
        );

        if (!hitApplied) {
            return;
        }

        bullet.registerHit?.();
    });

    k.onCollide("enemyBullet", "player", (bullet, player) => {
        if (run.finished || run.isGameplayPaused || !bullet.exists()) {
            return;
        }

        player.takeDamage?.(bullet.damage ?? 10, bullet.pos);
        bullet.destroy();
    });

    k.onCollide("enemy", "player", (enemy, player) => {
        if (run.finished || run.isGameplayPaused) {
            return;
        }

        player.takeDamage?.(enemy.damage ?? 12, enemy.pos);
    });

    k.onCollide("xp", "player", (gem) => {
        if (run.finished) {
            return;
        }

        gem.absorb?.();
    });

    k.onCollide("cache", "player", (cache) => {
        if (run.finished) {
            return;
        }

        cache.activateCache?.();
    });
}
