import type { GameObj, Vec2 } from "kaplay";
import { COLORS } from "../config.js";
import { ENEMY_DEFS } from "../data/enemies.js";
import type { EnemyDefinition, GameCtx, RunState } from "../types.js";
import { spawnBurst } from "./fx.js";
import { spawnXpBurst } from "./pickups.js";
import { spawnEnemyProjectile } from "./projectile.js";

type EnemyObj = GameObj & {
    damage: number;
    hitSize: number;
    pushVelocity: Vec2;
    flashTimer: number;
    fireCooldown: number;
    strafeDir: number;
    strafeTimer: number;
    takeHit(this: EnemyObj, damage: number, direction?: Vec2, knockback?: number): boolean;
};

function makeShapeComponents(k: GameCtx, definition: EnemyDefinition) {
    if (definition.kind === "circle") {
        return [
            k.anchor("center"),
            k.circle(definition.radius!),
            k.area({
                shape: new k.Circle(k.vec2(0), definition.radius!),
                collisionIgnore: ["enemy", "enemyBullet", "xp", "cache"],
                isSensor: true,
            }),
        ];
    }

    const size = definition.size!;

    return [
        k.anchor("center"),
        k.rotate(definition.kind === "diamond" ? 45 : 0),
        k.rect(size, size, {
            radius: definition.kind === "diamond" ? 6 : 8,
        }),
        k.area({
            shape: new k.Rect(
                k.vec2(-size / 2, -size / 2),
                size,
                size,
            ),
            collisionIgnore: ["enemy", "enemyBullet", "xp", "cache"],
            isSensor: true,
        }),
    ];
}

export function spawnEnemy(k: GameCtx, run: RunState, typeId: string, pos: Vec2) {
    const definition = ENEMY_DEFS[typeId];
    if (!definition) {
        return null;
    }

    const baseColor = k.rgb(definition.color);
    const flashColor = k.rgb(COLORS.playerCore);
    const rotationOffset = definition.kind === "diamond" ? 45 : 0;
    const preferredRange = definition.preferredRange;
    const fireRate = definition.fireRate;
    const bulletSpeed = definition.bulletSpeed;
    const bulletDamage = definition.bulletDamage;

    const enemyComponents: any[] = [
        k.pos(pos),
        ...makeShapeComponents(k, definition),
        k.color(baseColor),
        k.outline(3, k.rgb(definition.outline)),
        k.health(definition.hp),
        k.z(70),
        "enemy",
        typeId,
        {
            damage: definition.damage,
            hitSize: definition.kind === "circle" ? definition.radius! : definition.size! / 2,
            pushVelocity: k.vec2(0, 0),
            flashTimer: 0,
            fireCooldown: k.rand(0.2, 1.1),
            strafeDir: k.chance(0.5) ? -1 : 1,
            strafeTimer: k.rand(0.7, 1.4),
            takeHit(this: EnemyObj, damage: number, direction?: Vec2, knockback = 0) {
                if (!this.exists()) {
                    return false;
                }

                this.flashTimer = 0.08;
                this.hp -= damage;

                if (direction && knockback > 0) {
                    this.pushVelocity = this.pushVelocity.add(
                        direction.unit().scale(knockback),
                    );
                }

                spawnBurst(k, run, this.pos, {
                    color: definition.outline,
                    count: 5,
                    radius: 2,
                    speedMin: 50,
                    speedMax: 160,
                    lifetime: 0.18,
                });

                return true;
            },
        },
    ];

    const enemy = run.world.add(enemyComponents) as EnemyObj;

    if (typeId === "gunner" || typeId === "elite" || typeId === "sniper") {
        enemy.add([
            k.pos(20, 0),
            k.anchor("center"),
            k.rect(typeId === "elite" ? 24 : typeId === "sniper" ? 14 : 18, 6, { radius: 3 }),
            k.color(k.rgb(COLORS.enemyBullet)),
            k.outline(2, k.rgb(definition.outline)),
        ]);
    }

    if (typeId === "elite") {
        enemy.add([
            k.pos(0, 0),
            k.anchor("center"),
            k.circle(8),
            k.color(k.rgb(COLORS.playerCore)),
        ]);
    }

    if (typeId === "tank") {
        enemy.add([
            k.pos(0, 0),
            k.anchor("center"),
            k.rect(definition.size! - 12, definition.size! - 12, { radius: 4 }),
            k.color(k.rgb(definition.outline).darken(80)),
        ]);
    }

    if (typeId === "splitter" || typeId === "splitterMini") {
        enemy.add([
            k.pos(0, 0),
            k.anchor("center"),
            k.circle(typeId === "splitter" ? 8 : 5),
            k.color(k.rgb(COLORS.playerCore)),
        ]);
    }

    enemy.onUpdate(() => {
        if (run.isGameplayPaused || run.finished || !run.player?.exists()) {
            return;
        }

        const toPlayer = run.player.pos.sub(enemy.pos);
        const distance = toPlayer.len();
        const direction = distance > 0 ? toPlayer.unit() : k.vec2(1, 0);
        let desiredMove = direction;

        if (typeId === "gunner" || typeId === "elite" || typeId === "sniper") {
            const rangeBuffer = typeId === "sniper" ? 60 : 40;
            const strafeSpeed = typeId === "sniper" ? 0.6 : 1;

            if (distance > preferredRange! + rangeBuffer) {
                desiredMove = direction;
            } else if (distance < preferredRange! - (typeId === "sniper" ? 80 : 50)) {
                desiredMove = direction.scale(-0.8);
            } else {
                desiredMove = k.vec2(-direction.y, direction.x).scale(enemy.strafeDir * strafeSpeed);
            }

            enemy.strafeTimer -= k.dt();
            if (enemy.strafeTimer <= 0) {
                enemy.strafeDir *= -1;
                enemy.strafeTimer = k.rand(typeId === "sniper" ? 1.2 : 0.7, typeId === "sniper" ? 2.0 : 1.5);
            }

            enemy.fireCooldown -= k.dt();
            if (enemy.fireCooldown <= 0 && distance < preferredRange! + (typeId === "sniper" ? 240 : 180)) {
                enemy.fireCooldown = 1 / fireRate!;

                const shotDir = direction;
                spawnEnemyProjectile(
                    k,
                    run,
                    enemy.pos.add(shotDir.scale((definition.size ?? 22) / 2 + 10)),
                    shotDir,
                    {
                        speed: bulletSpeed!,
                        damage: bulletDamage!,
                        width: typeId === "elite" ? 12 : typeId === "sniper" ? 8 : 10,
                        height: typeId === "elite" ? 12 : typeId === "sniper" ? 8 : 10,
                    },
                );

                spawnBurst(k, run, enemy.pos.add(shotDir.scale(16)), {
                    color: definition.outline,
                    count: typeId === "sniper" ? 3 : 4,
                    radius: typeId === "sniper" ? 3 : 2,
                    speedMin: 40,
                    speedMax: typeId === "sniper" ? 70 : 90,
                    lifetime: 0.12,
                });
            }
        }

        if (typeId === "splitter" && distance > 120) {
            desiredMove = direction.scale(1.1);
        }

        enemy.move(desiredMove.scale(definition.speed).add(enemy.pushVelocity));
        enemy.pushVelocity = enemy.pushVelocity.lerp(k.vec2(0), Math.min(1, k.dt() * 6));
        enemy.angle = desiredMove.angle() + rotationOffset;
        enemy.z = Math.floor(enemy.pos.y);

        if (enemy.flashTimer > 0) {
            enemy.flashTimer = Math.max(0, enemy.flashTimer - k.dt());
            enemy.color = flashColor;
        } else {
            enemy.color = baseColor;
        }

        if (enemy.pos.dist(run.player.pos) > 2400) {
            enemy.destroy();
        }
    });

    enemy.onDeath(() => {
        if (run.finished) {
            return;
        }

        enemy.damage = 0;
        run.kills += 1;
        run.score += definition.xp * 10 + (definition.elite ? 120 : 0);
        spawnXpBurst(k, run, enemy.pos, definition.xp);
        spawnBurst(k, run, enemy.pos, {
            color: definition.color,
            count: definition.elite ? 18 : 12,
            radius: definition.elite ? 4 : 3,
            speedMin: 90,
            speedMax: definition.elite ? 320 : 220,
            lifetime: definition.elite ? 0.6 : 0.4,
        });

        if (definition.elite) {
            run.banner?.("ELITE DOWN", 1.4, COLORS.cacheAccent);
        }

        if (definition.splitsOnDeath) {
            const angleStep = (Math.PI * 2) / 3;
            for (let i = 0; i < 3; i++) {
                const angle = i * angleStep;
                const offset = k.vec2(Math.cos(angle), Math.sin(angle)).scale(20);
                spawnEnemy(k, run, "splitterMini", enemy.pos.add(offset));
            }
            spawnBurst(k, run, enemy.pos, {
                color: definition.outline,
                count: 8,
                radius: 3,
                speedMin: 60,
                speedMax: 140,
                lifetime: 0.25,
            });
        }

        enemy.destroy();
    });

    return enemy;
}
