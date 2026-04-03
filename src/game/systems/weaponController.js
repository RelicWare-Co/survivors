import { COLORS } from "../config.js";
import { spawnBurst, spawnPulseRing } from "../entities/fx.js";
import { spawnPlayerProjectile } from "../entities/projectile.js";
import { nearestBy, normalizedOr, spreadAngles } from "../utils/math.js";

function createDrone(k, run, slotIndex) {
    const drone = run.world.add([
        k.pos(run.player.pos),
        k.anchor("center"),
        k.rotate(0),
        k.circle(11),
        k.area({
            shape: new k.Circle(k.vec2(0), 11),
            collisionIgnore: ["player", "playerBullet", "xp", "cache", "drone"],
            isSensor: true,
        }),
        k.color(k.rgb(COLORS.drone)),
        k.outline(3, k.rgb("#dffef6")),
        k.z(100),
        "drone",
        {
            slotIndex,
            fireCooldown: k.rand(0.15, 0.55),
            contactHitsUntil: new Map(),
            update() {
                if (run.finished || run.isGameplayPaused || !run.player?.exists()) {
                    return;
                }

                const total = Math.max(1, run.weapons.drone.count);
                const orbitAngle =
                    k.time() * run.weapons.drone.orbitSpeed
                    + (360 / total) * this.slotIndex;
                const desiredPos = run.player.pos.add(
                    k.Vec2.fromAngle(orbitAngle).scale(run.weapons.drone.orbitRadius),
                );

                this.pos = this.pos.lerp(desiredPos, Math.min(1, k.dt() * 10));
                this.z = Math.floor(this.pos.y) + 1;

                const target = nearestBy(
                    this.pos,
                    k.get("enemy"),
                    run.weapons.drone.range,
                );

                if (!target) {
                    this.angle += 90 * k.dt();
                    return;
                }

                const shotDir = normalizedOr(
                    target.pos.sub(this.pos),
                    run.player.aimDir,
                );

                this.angle = shotDir.angle();
                this.fireCooldown -= k.dt();

                if (this.fireCooldown <= 0) {
                    this.fireCooldown = 1 / run.weapons.drone.fireRate;
                    spawnPlayerProjectile(
                        k,
                        run,
                        this.pos.add(shotDir.scale(14)),
                        shotDir,
                        {
                            width: run.weapons.drone.size.width,
                            height: run.weapons.drone.size.height,
                            damage: run.weapons.drone.damage,
                            speed: run.weapons.drone.projectileSpeed,
                            hitsLeft: 1 + run.weapons.drone.pierce,
                            knockback: run.weapons.drone.knockback,
                            range: run.weapons.drone.range,
                            color: COLORS.drone,
                            outline: "#dffef6",
                        },
                    );

                    spawnBurst(k, run, this.pos.add(shotDir.scale(10)), {
                        color: COLORS.drone,
                        count: 4,
                        radius: 2,
                        speedMin: 30,
                        speedMax: 80,
                        lifetime: 0.12,
                    });
                }
            },
        },
    ]);

    drone.onCollideUpdate("enemy", (enemy) => {
        if (run.finished || run.isGameplayPaused || enemy.dead) {
            return;
        }

        const nextAllowedHit = drone.contactHitsUntil.get(enemy.id) ?? 0;
        if (k.time() < nextAllowedHit) {
            return;
        }

        drone.contactHitsUntil.set(enemy.id, k.time() + 0.18);

        const direction = normalizedOr(
            enemy.pos.sub(drone.pos),
            run.player.aimDir,
        );

        enemy.takeHit?.(
            Math.max(6, run.weapons.drone.damage * 0.7),
            direction,
            Math.max(50, run.weapons.drone.knockback),
        );

        spawnBurst(k, run, drone.pos, {
            color: COLORS.drone,
            count: 5,
            radius: 2,
            speedMin: 40,
            speedMax: 110,
            lifetime: 0.14,
        });
    });

    return drone;
}

export function createWeaponController(k, run) {
    const controller = run.world.add([
        {
            fireCooldown: 0,
            pulseCooldown: run.weapons.pulse.cooldown,
            drones: [],
            syncDrones() {
                const desiredCount = run.weapons.drone.unlocked
                    ? run.weapons.drone.count
                    : 0;

                this.drones = this.drones.filter((drone) => drone.exists());

                while (this.drones.length < desiredCount) {
                    this.drones.push(createDrone(k, run, this.drones.length));
                }

                this.drones.forEach((drone, index) => {
                    drone.slotIndex = index;
                });
            },
            fireMainWeapon() {
                const muzzle = run.player.pos.add(
                    run.player.aimDir.scale(run.stats.radius + 18),
                );
                const baseAngle = run.player.aimDir.angle();
                const angles = spreadAngles(
                    run.weapons.blaster.projectiles,
                    run.weapons.blaster.spread,
                );

                angles.forEach((offset) => {
                    const direction = k.Vec2.fromAngle(baseAngle + offset);
                    spawnPlayerProjectile(
                        k,
                        run,
                        muzzle.add(direction.scale(6)),
                        direction,
                    );
                });

                spawnBurst(k, run, muzzle, {
                    color: COLORS.playerAccent,
                    count: 4,
                    radius: 2,
                    speedMin: 25,
                    speedMax: 90,
                    lifetime: 0.12,
                });
            },
            emitPulse() {
                const pulse = run.weapons.pulse;
                this.pulseCooldown = pulse.cooldown;
                let hitCount = 0;

                spawnPulseRing(k, run, run.player.pos, {
                    color: COLORS.pulse,
                    maxRadius: pulse.radius,
                    duration: pulse.growTime,
                });

                for (const enemy of k.get("enemy")) {
                    if (!enemy.exists()) {
                        continue;
                    }

                    const distance = enemy.pos.dist(run.player.pos);
                    if (distance <= pulse.radius + (enemy.hitSize ?? 18)) {
                        const direction = normalizedOr(
                            enemy.pos.sub(run.player.pos),
                            run.player.aimDir,
                        );
                        const applied = enemy.takeHit?.(
                            pulse.damage,
                            direction,
                            pulse.knockback,
                        );

                        if (applied) {
                            hitCount += 1;
                            spawnBurst(k, run, enemy.pos, {
                                color: COLORS.pulse,
                                count: 6,
                                radius: 2,
                                speedMin: 45,
                                speedMax: 120,
                                lifetime: 0.18,
                            });
                        }
                    }
                }

                k.shake(hitCount > 0 ? 8 : 4);
            },
            update() {
                if (run.finished || run.isGameplayPaused || !run.player?.exists()) {
                    return;
                }

                this.syncDrones();

                this.fireCooldown -= k.dt();

                if (
                    (k.isMouseDown("left") || k.isKeyDown("space"))
                    && this.fireCooldown <= 0
                ) {
                    this.fireCooldown = 1 / run.weapons.blaster.fireRate;
                    this.fireMainWeapon();
                }

                if (run.weapons.pulse.unlocked) {
                    this.pulseCooldown -= k.dt();
                    if (this.pulseCooldown <= 0) {
                        this.emitPulse();
                    }
                }
            },
        },
    ]);

    run.weaponController = controller;
}
