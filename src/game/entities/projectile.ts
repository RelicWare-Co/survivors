import type { ColorValue, GameCtx, RunState } from "../types.js";
import { COLORS } from "../config.js";
import type { GameObj, Vec2 } from "kaplay";

type ProjectileObj = GameObj & {
    dir: Vec2;
    damage: number;
    knockback: number;
    hitsLeft: number;
    travelled: number;
    critChance?: number;
    critDamage?: number;
    ricochet?: number;
    ricochetRange?: number;
    speed: number;
    registerHit(this: ProjectileObj): void;
    update(this: ProjectileObj): void;
};

interface ProjectileOptions {
    pos: Vec2;
    dir: Vec2;
    speed: number;
    damage: number;
    range: number;
    width: number;
    height: number;
    color: ColorValue;
    outline: ColorValue;
    tags: string[];
    ignore?: string[];
    hitsLeft?: number;
    knockback?: number;
    shape?: "rect" | "circle";
    critChance?: number;
    critDamage?: number;
    ricochet?: number;
    ricochetRange?: number;
}

interface ProjectileOverrides {
    speed?: number;
    damage?: number;
    range?: number;
    width?: number;
    height?: number;
    color?: ColorValue;
    outline?: ColorValue;
    hitsLeft?: number;
    knockback?: number;
    shape?: "rect" | "circle";
    critChance?: number;
    critDamage?: number;
    ricochet?: number;
    ricochetRange?: number;
}

function resolveColor(k: GameCtx, color: ColorValue) {
    return typeof color === "string" ? k.rgb(color) : color;
}

function spawnProjectile(k: GameCtx, run: RunState, options: ProjectileOptions): ProjectileObj {
    const {
        pos,
        dir,
        speed,
        damage,
        range,
        width,
        height,
        color,
        outline,
        tags,
        ignore = [],
        hitsLeft = 1,
        knockback = 0,
        shape = "rect",
        critChance = 0,
        critDamage = 1,
        ricochet = 0,
        ricochetRange = 0,
    } = options;

    const renderComps = shape === "circle"
        ? [
              k.anchor("center"),
              k.circle(width / 2),
              k.area({
                  shape: new k.Circle(k.vec2(0), width / 2),
                  collisionIgnore: ignore,
                  isSensor: true,
              }),
          ]
        : [
              k.anchor("center"),
              k.rect(width, height, { radius: Math.min(width, height) / 2 }),
              k.area({
                  shape: new k.Rect(k.vec2(-width / 2, -height / 2), width, height),
                  collisionIgnore: ignore,
                  isSensor: true,
              }),
        ];

    return run.world.add([
        k.pos(pos),
        k.rotate(dir.angle()),
        ...renderComps,
        k.color(resolveColor(k, color)),
        k.outline(2, resolveColor(k, outline)),
        k.z(120),
        ...tags,
        {
            dir: dir.clone(),
            damage,
            knockback,
            hitsLeft,
            travelled: 0,
            critChance,
            critDamage,
            ricochet,
            ricochetRange,
            speed,
            update(this: ProjectileObj) {
                if (run.isGameplayPaused) {
                    return;
                }

                this.move(this.dir.scale(speed));
                this.travelled += speed * k.dt();
                this.z = Math.floor(this.pos.y) + 4;

                if (this.travelled >= range) {
                    this.destroy();
                }
            },
            registerHit(this: ProjectileObj) {
                this.hitsLeft -= 1;
                if (this.hitsLeft <= 0) {
                    this.destroy();
                }
            },
        },
    ] as any) as ProjectileObj;
}

export function spawnPlayerProjectile(
    k: GameCtx,
    run: RunState,
    pos: Vec2,
    dir: Vec2,
    overrides: ProjectileOverrides = {},
) {
    const blaster = {
        color: COLORS.bullet,
        outline: "#fff1aa",
        width: run.weapons.blaster.size.width,
        height: run.weapons.blaster.size.height,
        damage: run.weapons.blaster.damage,
        speed: run.weapons.blaster.projectileSpeed,
        range: run.weapons.blaster.range,
        hitsLeft: 1 + run.weapons.blaster.pierce,
        knockback: run.weapons.blaster.knockback,
        critChance: run.weapons.blaster.critChance ?? 0,
        critDamage: run.weapons.blaster.critDamage ?? 1.5,
        ricochet: run.weapons.blaster.ricochet ?? 0,
        ricochetRange: run.weapons.blaster.ricochetRange ?? 0,
        ...overrides,
    };

    return spawnProjectile(k, run, {
        pos,
        dir,
        speed: blaster.speed,
        damage: blaster.damage,
        range: blaster.range,
        width: blaster.width,
        height: blaster.height,
        color: blaster.color,
        outline: blaster.outline,
        hitsLeft: blaster.hitsLeft,
        knockback: blaster.knockback,
        critChance: blaster.critChance,
        critDamage: blaster.critDamage,
        ricochet: blaster.ricochet,
        ricochetRange: blaster.ricochetRange,
        ignore: ["player", "playerBullet", "xp", "cache"],
        tags: ["projectile", "playerBullet"],
        shape: blaster.shape ?? "rect",
    });
}

export function spawnEnemyProjectile(
    k: GameCtx,
    run: RunState,
    pos: Vec2,
    dir: Vec2,
    overrides: ProjectileOverrides = {},
) {
    return spawnProjectile(k, run, {
        pos,
        dir,
        speed: overrides.speed ?? 360,
        damage: overrides.damage ?? 10,
        range: overrides.range ?? 820,
        width: overrides.width ?? 10,
        height: overrides.height ?? 10,
        color: overrides.color ?? COLORS.enemyBullet,
        outline: overrides.outline ?? "#fff2f5",
        hitsLeft: 1,
        knockback: overrides.knockback ?? 0,
        ignore: ["enemy", "enemyBullet", "xp", "cache"],
        tags: ["projectile", "enemyBullet"],
        shape: overrides.shape ?? "circle",
    });
}
