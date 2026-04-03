import { COLORS } from "../config.js";
import { formatTime } from "../utils/math.js";
import { loadMeta } from "../utils/storage.js";
import type { GameCtx, RunSummary } from "../types.js";

export function registerResultScene(k: GameCtx): void {
    k.scene("result", (summary?: RunSummary) => {
        const meta = loadMeta();
        const victory = Boolean(summary?.victory);

        k.setCursor("default");
        k.setBackground(k.rgb(COLORS.background));

        k.add([
            k.pos(k.width() / 2, 110),
            k.anchor("center"),
            k.text(victory ? "SYSTEM STABLE" : "SYSTEM FAILURE", { size: 42 }),
            k.color(k.rgb(victory ? COLORS.cacheAccent : COLORS.danger)),
        ]);

        k.add([
            k.pos(k.width() / 2, 160),
            k.anchor("center"),
            k.text(victory ? "You held the arena until the timer ended." : "The swarm broke through your perimeter.", {
                size: 16,
            }),
            k.color(k.rgb(COLORS.subtext)),
        ]);

        k.add([
            k.pos(k.width() / 2, 285),
            k.anchor("center"),
            k.rect(360, 220, { radius: 22 }),
            k.color(k.rgb(COLORS.panel)),
            k.outline(4, k.rgb(COLORS.panelLine)),
            k.opacity(0.95),
        ]);

        k.add([
            k.pos(k.width() / 2, 230),
            k.anchor("center"),
            k.text(
                `Time   ${formatTime(summary?.time ?? 0)}\n`
                    + `Kills  ${summary?.kills ?? 0}\n`
                    + `Level  ${summary?.level ?? 1}\n`
                    + `Score  ${Math.floor(summary?.score ?? 0)}`,
                { size: 22 },
            ),
            k.color(k.rgb(COLORS.text)),
        ]);

        k.add([
            k.pos(k.width() / 2, 380),
            k.anchor("center"),
            k.text(
                `Best time ${formatTime(meta.bestTime)}   Best kills ${meta.bestKills}\n`
                    + `Best level ${meta.bestLevel}   Victories ${meta.victories}`,
                { size: 16 },
            ),
            k.color(k.rgb(COLORS.cacheAccent)),
        ]);

        k.add([
            k.pos(k.width() / 2, k.height() - 110),
            k.anchor("center"),
            k.text("Enter to run again  |  M for menu", { size: 22 }),
            k.color(k.rgb(COLORS.playerAccent)),
        ]);

        k.onKeyPress("enter", () => k.go("game"));
        k.onKeyPress("m", () => k.go("menu"));
        k.onMousePress(() => k.go("game"));
    });
}
