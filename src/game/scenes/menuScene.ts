import { COLORS, RUN_DURATION } from "../config.js";
import { formatTime } from "../utils/math.js";
import { loadMeta } from "../utils/storage.js";
import type { GameCtx } from "../types.js";

export function registerMenuScene(k: GameCtx): void {
    k.scene("menu", () => {
        const meta = loadMeta();

        k.setCursor("default");
        k.setBackground(k.rgb(COLORS.background));

        k.add([
            k.pos(k.width() - 160, 120),
            k.anchor("center"),
            k.circle(120),
            k.color(k.rgb("#0b2232")),
            k.opacity(0.8),
        ]);

        k.add([
            k.pos(170, k.height() - 120),
            k.anchor("center"),
            k.rotate(28),
            k.rect(220, 80, { radius: 24 }),
            k.color(k.rgb("#10293b")),
            k.opacity(0.9),
        ]);

        k.add([
            k.pos(74, 72),
            k.text("VECTOR SIEGE", { size: 48 }),
            k.color(k.rgb(COLORS.text)),
        ]);

        k.add([
            k.pos(78, 132),
            k.text("Survivors loop, shooter feel, only pure geometry.", { size: 16 }),
            k.color(k.rgb(COLORS.subtext)),
        ]);

        k.add([
            k.pos(80, 210),
            k.text(
                `Survive ${formatTime(RUN_DURATION)}.\n`
                    + "Move with WASD, aim with the mouse and hold left click to fire.\n"
                    + "Level up, choose synergies and keep the arena under control.",
                { size: 18 },
            ),
            k.color(k.rgb(COLORS.text)),
        ]);

        k.add([
            k.pos(80, 340),
            k.text(
                `Best time  ${formatTime(meta.bestTime)}\n`
                    + `Best kills ${meta.bestKills}\n`
                    + `Best level ${meta.bestLevel}\n`
                    + `Runs       ${meta.runs}`,
                { size: 18 },
            ),
            k.color(k.rgb(COLORS.cacheAccent)),
        ]);

        k.add([
            k.pos(80, k.height() - 110),
            k.text("Press Enter or click to start", { size: 22 }),
            k.color(k.rgb(COLORS.playerAccent)),
        ]);

        k.add([
            k.pos(80, k.height() - 70),
            k.text("F2 toggles KAPLAY inspect mode if you want to debug the scene.", {
                size: 13,
            }),
            k.color(k.rgb(COLORS.subtext)),
        ]);

        const startRun = () => k.go("game");
        k.onKeyPress("enter", startRun);
        k.onKeyPress("space", startRun);
        k.onMousePress(startRun);
    });
}
