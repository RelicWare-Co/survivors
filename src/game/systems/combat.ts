import type { GameCtx, RunState } from "../types.js";
import { spawnPlayerProjectile } from "../entities/projectile.js";
import { COLORS } from "../config.js";

export function createCombatSystem(k: GameCtx, run: RunState): void {
    k.onCollide("playerBullet", "enemy", (bullet, enemy) => {
        if (run.finished || run.isGameplayPaused) {
            return;
        }

        if (!bullet.exists() || !enemy.exists() || !enemy.takeHit) {
            return;
        }

        let isCrit = false;
        let finalDamage = bullet.damage;
        if (bullet.critChance && k.chance(bullet.critChance)) {
            isCrit = true;
            finalDamage *= (bullet.critDamage ?? 1.5);
        }

        const hitApplied = enemy.takeHit(
            finalDamage,
            bullet.dir,
            bullet.knockback ?? 0,
        );

        if (!hitApplied) {
            return;
        }

        if (isCrit) {
            k.add([
                k.pos(enemy.pos.add(k.rand(-10, 10), k.rand(-10, -20))),
                k.text("CRIT!", { size: 14, font: "monospace", align: "center" }),
                k.color(k.rgb(COLORS.danger)),
                k.lifespan(0.6, { fade: 0.3 }),
                k.z(200),
                k.move(k.UP, 20),
            ]);
        }

        if ((bullet.ricochet ?? 0) > 0) {
            const enemies = k.get("enemy").filter((e: any) => e !== enemy && e.exists() && e.pos.dist(enemy.pos) <= (bullet.ricochetRange ?? 180));
            if (enemies.length > 0) {
                enemies.sort((a: any, b: any) => a.pos.dist(enemy.pos) - b.pos.dist(enemy.pos));
                const nextEnemy = enemies[0];
                const newDir = nextEnemy.pos.sub(enemy.pos).unit();
                
                spawnPlayerProjectile(k, run, enemy.pos.add(newDir.scale(10)), newDir, {
                    damage: bullet.damage, // Base damage to new bullet
                    speed: bullet.speed ?? 760,
                    ricochet: bullet.ricochet! - 1,
                    ricochetRange: bullet.ricochetRange,
                    critChance: bullet.critChance,
                    critDamage: bullet.critDamage,
                    hitsLeft: bullet.hitsLeft,
                });
                
                bullet.destroy();
                return;
            }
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
