import type { GameObj, Vec2 } from "kaplay";
import type { ColorValue, GameCtx, RunState } from "../types.js";

type BurstFxObj = GameObj & {
    velocity: Vec2;
    age: number;
    update(this: BurstFxObj): void;
};

type FloatingTextFxObj = GameObj & {
    age: number;
    update(this: FloatingTextFxObj): void;
};

type PulseRingFxObj = GameObj & {
    age: number;
    draw(this: PulseRingFxObj): void;
    update(this: PulseRingFxObj): void;
};

interface BurstOptions {
    color?: ColorValue;
    count?: number;
    radius?: number;
    speedMin?: number;
    speedMax?: number;
    lifetime?: number;
}

function resolveColor(k: GameCtx, color: ColorValue) {
    return typeof color === "string" ? k.rgb(color) : color;
}

export function spawnBurst(
    k: GameCtx,
    run: RunState,
    pos: Vec2,
    {
        color = "#ffffff",
        count = 8,
        radius = 2,
        speedMin = 80,
        speedMax = 220,
        lifetime = 0.35,
    }: BurstOptions = {},
) {
    for (let index = 0; index < count; index += 1) {
        const direction = k.Vec2.fromAngle(k.rand(0, 360));
        const speed = k.rand(speedMin, speedMax);

        run.fx.add([
            k.pos(pos),
            k.anchor("center"),
            k.circle(radius),
            k.color(resolveColor(k, color)),
            k.opacity(0.95),
            k.z(900),
            {
                velocity: direction.scale(speed),
                age: 0,
                update(this: BurstFxObj) {
                    if (run.isGameplayPaused) {
                        return;
                    }

                    this.age += k.dt();
                    this.move(this.velocity);
                    this.velocity = this.velocity.lerp(k.vec2(0), Math.min(1, k.dt() * 8));
                    this.opacity = Math.max(0, 1 - this.age / lifetime);

                    if (this.age >= lifetime) {
                        this.destroy();
                    }
                },
            },
        ]);
    }
}

export function spawnFloatingText(
    k: GameCtx,
    run: RunState,
    label: string,
    pos: Vec2,
    color: ColorValue = "#ffffff",
    size = 14,
) {
    run.fx.add([
        k.pos(pos),
        k.anchor("center"),
        k.text(label, { size }),
        k.color(resolveColor(k, color)),
        k.opacity(1),
        k.z(950),
        {
            age: 0,
            update(this: FloatingTextFxObj) {
                if (run.isGameplayPaused) {
                    return;
                }

                this.age += k.dt();
                this.move(0, -45);
                this.opacity = Math.max(0, 1 - this.age / 0.7);

                if (this.age >= 0.7) {
                    this.destroy();
                }
            },
        },
    ]);
}

export function spawnPulseRing(
    k: GameCtx,
    run: RunState,
    pos: Vec2,
    { color = "#ffffff", maxRadius = 120, duration = 0.26 } = {},
) {
    run.fx.add([
        k.pos(pos),
        k.z(820),
        {
            age: 0,
            draw(this: PulseRingFxObj) {
                const progress = Math.min(1, this.age / duration);
                const width = 8 - progress * 5;

                k.drawCircle({
                    pos: k.vec2(0),
                    radius: maxRadius * progress,
                    outline: {
                        color: resolveColor(k, color),
                        width: Math.max(2, width),
                    },
                    opacity: 1 - progress,
                });
            },
            update(this: PulseRingFxObj) {
                if (run.isGameplayPaused) {
                    return;
                }

                this.age += k.dt();
                if (this.age >= duration) {
                    this.destroy();
                }
            },
        },
    ]);
}
