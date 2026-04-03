import {
    CAMERA_LERP,
    COLORS,
    GRID_SIZE,
    PLAYER_BASE,
    RUN_DURATION,
    WEAPON_BASE,
    getXpToNextLevel,
} from "../config.js";
import { createPlayer } from "../entities/player.js";
import { spawnStageCaches } from "../entities/pickups.js";
import { createCombatSystem } from "../systems/combat.js";
import { createDirector } from "../systems/director.js";
import { createProgressionSystem } from "../systems/progression.js";
import { createUiSystem } from "../systems/ui.js";
import { createWeaponController } from "../systems/weaponController.js";
import { cloneWeapons } from "../utils/math.js";
import { saveRunSummary } from "../utils/storage.js";
import type { GameCtx, RunState, RunSummary } from "../types.js";

function drawBackdrop(k: GameCtx) {
    const cam = k.getCamPos();
    const halfWidth = k.width() / 2;
    const halfHeight = k.height() / 2;
    const startX = Math.floor((cam.x - halfWidth) / GRID_SIZE) * GRID_SIZE - GRID_SIZE;
    const endX = Math.ceil((cam.x + halfWidth) / GRID_SIZE) * GRID_SIZE + GRID_SIZE;
    const startY = Math.floor((cam.y - halfHeight) / GRID_SIZE) * GRID_SIZE - GRID_SIZE;
    const endY = Math.ceil((cam.y + halfHeight) / GRID_SIZE) * GRID_SIZE + GRID_SIZE;

    for (let x = startX; x <= endX; x += GRID_SIZE) {
        const strong = x % (GRID_SIZE * 4) === 0;
        k.drawLine({
            p1: k.vec2(x, startY),
            p2: k.vec2(x, endY),
            width: strong ? 2 : 1,
            color: k.rgb(strong ? COLORS.gridStrong : COLORS.grid),
        });
    }

    for (let y = startY; y <= endY; y += GRID_SIZE) {
        const strong = y % (GRID_SIZE * 4) === 0;
        k.drawLine({
            p1: k.vec2(startX, y),
            p2: k.vec2(endX, y),
            width: strong ? 2 : 1,
            color: k.rgb(strong ? COLORS.gridStrong : COLORS.grid),
        });
    }

    k.drawCircle({
        pos: k.vec2(0, 0),
        radius: 130,
        outline: {
            color: k.rgb("#183245"),
            width: 3,
        },
        opacity: 0.7,
    });
}

export function registerGameScene(k: GameCtx): void {
    k.scene("game", () => {
        k.setCursor("none");
        k.setBackground(k.rgb(COLORS.background));

        const run = {
            elapsed: 0,
            spawnBudget: 0,
            nextEliteTime: 75,
            finished: false,
            isGameplayPaused: false,
            choiceOpen: false,
            kills: 0,
            score: 0,
            level: 1,
            xp: 0,
            xpToNext: getXpToNextLevel(1),
            pendingLevelUps: 0,
            currentChoices: [],
            upgradeRanks: {},
            stats: { ...PLAYER_BASE },
            weapons: cloneWeapons(WEAPON_BASE),
            player: null,
            world: null,
            fx: null,
            ui: null,
            weaponController: null,
            refreshHud: null,
            banner: null,
        } as unknown as RunState;

        run.world = k.add([k.pos(0, 0)]);
        run.fx = run.world.add([k.pos(0, 0)]);
        run.ui = k.add([k.pos(0, 0)]);

        run.finish = (victory: boolean) => {
            if (run.finished) {
                return;
            }

            run.finished = true;
            run.isGameplayPaused = true;
            run.world.paused = true;
            k.setCursor("default");

            const summary: RunSummary = {
                victory,
                time: Math.min(run.elapsed, RUN_DURATION),
                kills: run.kills,
                level: run.level,
                score: Math.floor(run.score),
            };

            saveRunSummary(summary);
            k.go("result", summary);
        };

        run.world.add([
            k.z(-5000),
            {
                draw() {
                    drawBackdrop(k);
                },
            },
        ]);

        run.player = createPlayer(k, run, k.vec2(0, 0));
        k.setCamPos(run.player.pos);

        createUiSystem(k, run);
        createProgressionSystem(k, run);
        createCombatSystem(k, run);
        createWeaponController(k, run);
        createDirector(k, run);
        spawnStageCaches(k, run);

        run.banner?.("HOLD THE GRID", 1.2, COLORS.playerAccent);

        run.world.add([
            {
                update() {
                    if (run.finished || !run.player?.exists()) {
                        return;
                    }

                    const nextCam = k.getCamPos().lerp(run.player.pos, CAMERA_LERP);
                    k.setCamPos(nextCam);
                },
            },
        ]);

        k.onKeyPress("escape", () => {
            if (!run.choiceOpen) {
                k.go("menu");
            }
        });
    });
}
