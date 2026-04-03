import type { GameObj } from "kaplay";
import { COLORS, RUN_DURATION, UI_Z } from "../config.js";
import { formatTime } from "../utils/math.js";
import type { ColorValue, GameCtx, RunState } from "../types.js";

type BannerObj = GameObj & {
    timer: number;
    update(this: BannerObj): void;
};

function resolveColor(k: GameCtx, color: ColorValue) {
    return typeof color === "string" ? k.rgb(color) : color;
}

export function createUiSystem(k: GameCtx, run: RunState): void {
    const hud = run.ui.add([
        k.pos(0, 0),
        k.fixed(),
        k.z(UI_Z),
    ]);

    const panel = hud.add([
        k.pos(18, 18),
        k.rect(340, 122, { radius: 18 }),
        k.color(k.rgb(COLORS.panel)),
        k.outline(3, k.rgb(COLORS.panelLine)),
        k.opacity(0.94),
    ]);

    panel.add([
        k.pos(18, 12),
        k.text("STATUS", { size: 13 }),
        k.color(k.rgb(COLORS.subtext)),
    ]);

    const hpLabel = panel.add([
        k.pos(18, 34),
        k.text("", { size: 15 }),
        k.color(k.rgb(COLORS.text)),
    ]);

    panel.add([
        k.pos(18, 58),
        k.rect(304, 14, { radius: 7 }),
        k.color(k.rgb(COLORS.healthBg)),
    ]);

    const hpBar = panel.add([
        k.pos(18, 58),
        k.rect(304, 14, { radius: 7 }),
        k.color(k.rgb(COLORS.health)),
    ]);

    panel.add([
        k.pos(18, 58),
        k.rect(304, 14, { radius: 7, fill: false }),
        k.outline(2, k.rgb(COLORS.healthBg)),
        k.opacity(0.6),
    ]);

    const xpLabel = panel.add([
        k.pos(18, 80),
        k.text("", { size: 15 }),
        k.color(k.rgb(COLORS.text)),
    ]);

    panel.add([
        k.pos(18, 104),
        k.rect(304, 10, { radius: 5 }),
        k.color(k.rgb(COLORS.xpBg)),
    ]);

    const xpBar = panel.add([
        k.pos(18, 104),
        k.rect(304, 10, { radius: 5 }),
        k.color(k.rgb(COLORS.xpBar)),
    ]);

    panel.add([
        k.pos(18, 104),
        k.rect(304, 10, { radius: 5, fill: false }),
        k.outline(2, k.rgb(COLORS.xpBg)),
        k.opacity(0.6),
    ]);

    const timerText = hud.add([
        k.pos(k.width() / 2, 28),
        k.anchor("center"),
        k.text("", { size: 26 }),
        k.color(k.rgb(COLORS.text)),
        k.z(UI_Z + 1),
    ]);

    const infoText = hud.add([
        k.pos(20, k.height() - 70),
        k.text("", { size: 14 }),
        k.color(k.rgb(COLORS.subtext)),
        k.z(UI_Z + 1),
    ]);

    hud.add([
        k.pos(k.width() - 20, k.height() - 70),
        k.anchor("topright"),
        k.text("WASD move\nMouse aim\nHold LMB shoot", { size: 13 }),
        k.color(k.rgb(COLORS.subtext)),
        k.z(UI_Z + 1),
    ]);

    const banner = hud.add([
        k.pos(k.width() / 2, k.height() * 0.16),
        k.anchor("center"),
        k.text("", { size: 28 }),
        k.color(k.rgb(COLORS.playerAccent)),
        k.opacity(0),
        k.z(UI_Z + 2),
        {
            timer: 0,
            update(this: BannerObj) {
                if (this.timer <= 0) {
                    this.opacity = 0;
                    return;
                }

                this.timer -= k.dt();
                this.opacity = Math.min(1, this.timer * 2.5);
            },
        },
    ]) as BannerObj;

    hud.add([
        k.pos(0, 0),
        k.z(UI_Z + 3),
        {
            draw() {
                const mouse = k.mousePos();
                const color = k.rgb(run.choiceOpen ? COLORS.xpBar : COLORS.playerAccent);

                k.drawLine({
                    p1: mouse.add(-12, 0),
                    p2: mouse.add(-4, 0),
                    width: 2,
                    color,
                });
                k.drawLine({
                    p1: mouse.add(4, 0),
                    p2: mouse.add(12, 0),
                    width: 2,
                    color,
                });
                k.drawLine({
                    p1: mouse.add(0, -12),
                    p2: mouse.add(0, -4),
                    width: 2,
                    color,
                });
                k.drawLine({
                    p1: mouse.add(0, 4),
                    p2: mouse.add(0, 12),
                    width: 2,
                    color,
                });
                k.drawCircle({
                    pos: mouse,
                    radius: 3.5,
                    outline: {
                        color,
                        width: 2,
                    },
                });
            },
        },
    ]);

    function refreshHud() {
        const hpRatio = run.player?.exists()
            ? Math.max(0, run.player.hp / run.player.maxHP)
            : 0;
        const xpRatio = Math.max(0, Math.min(1, run.xp / run.xpToNext));

        hpLabel.text = `Integrity ${Math.ceil(run.player?.hp ?? 0)} / ${Math.ceil(run.player?.maxHP ?? run.stats.maxHP)}`;
        xpLabel.text = `Level ${run.level}  XP ${Math.floor(run.xp)} / ${Math.floor(run.xpToNext)}`;
        hpBar.width = 304 * hpRatio;
        xpBar.width = 304 * xpRatio;

        timerText.text = `${formatTime(run.elapsed)} / ${formatTime(RUN_DURATION)}`;
        infoText.text =
            `Kills ${run.kills}  Score ${Math.floor(run.score)}\n`
            + `Blaster x${run.weapons.blaster.projectiles}  `
            + `Drone ${run.weapons.drone.count || 0}  `
            + `Pulse ${run.weapons.pulse.unlocked ? "ON" : "--"}`;
    }

    run.refreshHud = refreshHud;
    run.banner = (label, duration = 1.4, color: ColorValue = COLORS.playerAccent) => {
        banner.text = label;
        banner.color = resolveColor(k, color);
        banner.timer = duration;
        banner.opacity = 1;
    };

    hud.add([
        {
            update() {
                refreshHud();
            },
        },
    ]);

    refreshHud();
}
