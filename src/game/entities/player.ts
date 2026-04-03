import type { Vec2 } from "kaplay";
import { COLORS, PLAYER_BASE } from "../config.js";
import type { GameCtx, PlayerObj, RunState } from "../types.js";
import { spawnBurst, spawnFloatingText } from "./fx.js";

function getMoveInput(k: GameCtx): Vec2 {
    const direction = k.vec2(0, 0);

    if (k.isKeyDown(["a", "left"])) {
        direction.x -= 1;
    }
    if (k.isKeyDown(["d", "right"])) {
        direction.x += 1;
    }
    if (k.isKeyDown(["w", "up"])) {
        direction.y -= 1;
    }
    if (k.isKeyDown(["s", "down"])) {
        direction.y += 1;
    }

    return direction.len() > 0 ? direction.unit() : direction;
}

export function createPlayer(k: GameCtx, run: RunState, spawnPos: Vec2): PlayerObj {
    const bodyColor = k.rgb(COLORS.player);
    const flashColor = k.rgb("#ffffff");

    const player = run.world.add([
        k.pos(spawnPos),
        k.anchor("center"),
        k.rotate(0),
        k.circle(PLAYER_BASE.radius),
        k.area({
            shape: new k.Circle(k.vec2(0), PLAYER_BASE.radius),
            collisionIgnore: ["playerBullet"],
            isSensor: true,
        }),
        k.color(bodyColor),
        k.outline(4, k.rgb(COLORS.playerAccent)),
        k.health(run.stats.maxHP),
        k.z(90),
        "player",
        {
            aimDir: k.vec2(1, 0),
            invulnTimer: 0,
            takeDamage(this: PlayerObj, amount: number, fromPos?: Vec2) {
                if (run.finished || this.invulnTimer > 0) {
                    return false;
                }

                this.invulnTimer = run.stats.invulnDuration;
                this.hp -= amount;
                spawnFloatingText(
                    k,
                    run,
                    `-${Math.ceil(amount)}`,
                    this.pos.add(0, -30),
                    COLORS.danger,
                );
                spawnBurst(k, run, this.pos, {
                    color: COLORS.danger,
                    count: 12,
                    radius: 3,
                    speedMin: 90,
                    speedMax: 240,
                    lifetime: 0.32,
                });

                if (fromPos) {
                    const pushDirection = this.pos.sub(fromPos).unit();
                    this.move(pushDirection.scale(180));
                }

                k.shake(18);
                run.refreshHud?.();
                return true;
            },
        },
    ]) as PlayerObj;

    player.add([
        k.pos(22, 0),
        k.anchor("center"),
        k.rect(28, 8, { radius: 4 }),
        k.color(k.rgb(COLORS.playerAccent)),
        k.outline(2, k.rgb("#fff0ae")),
    ]);

    player.add([
        k.pos(0, 0),
        k.anchor("center"),
        k.circle(6),
        k.color(k.rgb(COLORS.playerCore)),
    ]);

    player.onUpdate(() => {
        if (run.isGameplayPaused || run.finished) {
            return;
        }

        const moveDirection = getMoveInput(k);
        if (moveDirection.len() > 0) {
            player.move(moveDirection.scale(run.stats.moveSpeed));
        }

        const mouseWorld = k.toWorld(k.mousePos());
        const aimVector = mouseWorld.sub(player.pos);
        if (aimVector.len() > run.stats.aimHoldTolerance) {
            player.aimDir = aimVector.unit();
        }

        player.angle = player.aimDir.angle();
        player.z = Math.floor(player.pos.y);

        if (player.invulnTimer > 0) {
            player.invulnTimer = Math.max(0, player.invulnTimer - k.dt());
            player.color = player.invulnTimer % 0.1 < 0.05 ? flashColor : bodyColor;
        } else {
            player.color = bodyColor;
        }
    });

    player.onDeath(() => {
        run.finish?.(false);
    });

    return player;
}
