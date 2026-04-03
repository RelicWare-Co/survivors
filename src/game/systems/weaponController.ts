import type { GameObj, Vec2 } from "kaplay";
import { COLORS } from "../config.js";
import { spawnBurst, spawnPulseRing } from "../entities/fx.js";
import { spawnPlayerProjectile } from "../entities/projectile.js";
import { nearestBy, normalizedOr, spreadAngles } from "../utils/math.js";
import type { GameCtx, RunState } from "../types.js";

type DroneObj = GameObj & {
    slotIndex: number;
    fireCooldown: number;
    contactHitsUntil: Map<number, number>;
    update(this: DroneObj): void;
};

type WeaponControllerObj = GameObj & {
    fireCooldown: number;
    pulseCooldown: number;
    drones: DroneObj[];
    syncDrones(this: WeaponControllerObj): void;
    fireMainWeapon(this: WeaponControllerObj): void;
    emitPulse(this: WeaponControllerObj): void;
    update(this: WeaponControllerObj): void;
};

function createDrone(k: GameCtx, run: RunState, slotIndex: number): DroneObj {
    const player = run.player!;

    const drone = run.world.add([
        k.pos(player.pos),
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
            contactHitsUntil: new Map<number, number>(),
            update(this: DroneObj) {
                const player = run.player;
                if (run.finished || run.isGameplayPaused || !player?.exists()) {
                    return;
                }

                const total = Math.max(1, run.weapons.drone.count);
                const orbitAngle =
                    k.time() * run.weapons.drone.orbitSpeed
                    + (360 / total) * this.slotIndex;
                const desiredPos = player.pos.add(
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
                    player.aimDir,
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
    ]) as DroneObj;

    drone.onCollideUpdate("enemy", (enemy: GameObj) => {
        const player = run.player;
        if (run.finished || run.isGameplayPaused || !player?.exists() || enemy.dead) {
            return;
        }

        const nextAllowedHit = drone.contactHitsUntil.get(enemy.id) ?? 0;
        if (k.time() < nextAllowedHit) {
            return;
        }

        drone.contactHitsUntil.set(enemy.id, k.time() + 0.18);

        const direction = normalizedOr(
            enemy.pos.sub(drone.pos),
            player.aimDir,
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

export function createWeaponController(k: GameCtx, run: RunState) {
    const controller = run.world.add([
        {
            fireCooldown: 0,
            pulseCooldown: run.weapons.pulse.cooldown,
            drones: [],
            syncDrones(this: WeaponControllerObj) {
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
            fireMainWeapon(this: WeaponControllerObj) {
                const player = run.player;
                if (!player?.exists()) {
                    return;
                }

                const muzzle = player.pos.add(
                    player.aimDir.scale(run.stats.radius + 18),
                );
                const baseAngle = player.aimDir.angle();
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
            emitPulse(this: WeaponControllerObj) {
                const player = run.player;
                if (!player?.exists()) {
                    return;
                }

                const pulse = run.weapons.pulse;
                this.pulseCooldown = pulse.cooldown;
                let hitCount = 0;

                spawnPulseRing(k, run, player.pos, {
                    color: COLORS.pulse,
                    maxRadius: pulse.radius,
                    duration: pulse.growTime,
                });

                for (const enemy of k.get("enemy")) {
                    if (!enemy.exists()) {
                        continue;
                    }

                    const distance = enemy.pos.dist(player.pos);
                    if (distance <= pulse.radius + (enemy.hitSize ?? 18)) {
                        const direction = normalizedOr(
                            enemy.pos.sub(player.pos),
                            player.aimDir,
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
            update(this: WeaponControllerObj) {
                const player = run.player;
                if (run.finished || run.isGameplayPaused || !player?.exists()) {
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
    ]) as WeaponControllerObj;

    run.weaponController = controller;
}
