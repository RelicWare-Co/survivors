import type { GameObj, Vec2 } from "kaplay";
import { COLORS, getXpToNextLevel } from "../config.js";
import { applyUpgrade, getAvailableUpgrades } from "../data/upgrades.js";
import { pickWeightedUnique } from "../utils/math.js";
import type { GameCtx, RunState, UpgradeChoice } from "../types.js";

const OVERLAY_BACKDROP_Z = 3100;
const OVERLAY_TEXT_Z = 3110;
const OVERLAY_CARD_Z = 3120;
const OVERLAY_CARD_CONTENT_Z = 3130;

type UpgradeCard = GameObj & {
    choiceIndex: number;
};

function makeFallbackChoice(): UpgradeChoice {
    return {
        id: "field-repair",
        title: "Field Repair",
        description: "Recupera vida y suma un boost pequeno.",
        color: COLORS.cache,
        weight: 1,
    };
}

export function createProgressionSystem(k: GameCtx, run: RunState) {
    let overlay: GameObj | null = null;

    function destroyOverlay() {
        overlay?.destroy();
        overlay = null;
    }

    function chooseUpgrade(index: number) {
        if (!run.choiceOpen) {
            return;
        }

        const choice = run.currentChoices[index];
        if (!choice) {
            return;
        }

        const applied = applyUpgrade(run, choice.id);
        run.choiceOpen = false;
        run.isGameplayPaused = false;
        run.world.paused = false;
        run.pendingLevelUps = Math.max(0, run.pendingLevelUps - 1);
        k.setCursor("none");

        destroyOverlay();
        run.refreshHud?.();

        if (applied) {
            run.banner?.(applied.title, 1.2, applied.color);
        }

        if (run.pendingLevelUps > 0) {
            openChoice();
        }
    }

    function createCard(
        parent: GameObj,
        choice: UpgradeChoice,
        index: number,
        pos: Vec2,
    ): UpgradeCard {
        const card = parent.add([
            k.pos(pos),
            k.fixed(),
            k.anchor("center"),
            k.z(OVERLAY_CARD_Z),
            k.rect(232, 196, { radius: 18 }),
            k.color(k.rgb(COLORS.panel)),
            k.outline(4, k.rgb(choice.color)),
            k.area({ cursor: "pointer" }),
            "upgrade-card",
            {
                choiceIndex: index,
            },
        ]) as UpgradeCard;

        card.add([
            k.pos(0, -70),
            k.anchor("center"),
            k.z(OVERLAY_CARD_CONTENT_Z),
            k.rect(184, 8, { radius: 4 }),
            k.color(k.rgb(choice.color)),
        ]);

        card.add([
            k.pos(-92, -74),
            k.anchor("center"),
            k.z(OVERLAY_CARD_CONTENT_Z),
            k.text(`${index + 1}`, { size: 18 }),
            k.color(k.rgb(COLORS.text)),
        ]);

        card.add([
            k.pos(0, -36),
            k.anchor("center"),
            k.z(OVERLAY_CARD_CONTENT_Z),
            k.text(choice.title, {
                size: 18,
                width: 172,
                align: "center",
                lineSpacing: 4,
            }),
            k.color(k.rgb(COLORS.text)),
        ]);

        card.add([
            k.pos(0, 20),
            k.anchor("center"),
            k.z(OVERLAY_CARD_CONTENT_Z),
            k.text(choice.description, {
                size: 12,
                width: 184,
                align: "center",
                lineSpacing: 5,
            }),
            k.color(k.rgb(COLORS.subtext)),
        ]);

        card.add([
            k.pos(0, 78),
            k.anchor("center"),
            k.z(OVERLAY_CARD_CONTENT_Z),
            k.text(`Rank ${(run.upgradeRanks[choice.id] ?? 0) + 1}`, { size: 12 }),
            k.color(k.rgb(COLORS.cacheAccent)),
        ]);

        return card;
    }

    function openChoice() {
        if (run.choiceOpen || run.finished || run.pendingLevelUps <= 0) {
            return;
        }

        const available = getAvailableUpgrades(run);
        const choices = pickWeightedUnique(
            available.length ? available : [makeFallbackChoice()],
            3,
            (choice) => choice.weight ?? 1,
        );

        run.currentChoices = choices;
        run.choiceOpen = true;
        run.isGameplayPaused = true;
        run.world.paused = true;
        k.setCursor("default");
        run.banner?.("LEVEL UP", 0.9, COLORS.xpBar);

        overlay = run.ui.add([
            k.pos(0, 0),
            k.fixed(),
            k.z(OVERLAY_BACKDROP_Z),
        ]);

        overlay.add([
            k.pos(0, 0),
            k.z(OVERLAY_BACKDROP_Z),
            k.rect(k.width(), k.height()),
            k.color(k.rgb("#02080f")),
            k.opacity(0.82),
        ]);

        overlay.add([
            k.pos(k.width() / 2, k.height() * 0.2),
            k.anchor("center"),
            k.z(OVERLAY_TEXT_Z),
            k.text("Choose an upgrade", { size: 28 }),
            k.color(k.rgb(COLORS.text)),
        ]);

        overlay.add([
            k.pos(k.width() / 2, k.height() * 0.27),
            k.anchor("center"),
            k.z(OVERLAY_TEXT_Z),
            k.text("Click or press 1 / 2 / 3", { size: 14 }),
            k.color(k.rgb(COLORS.subtext)),
        ]);

        const baseY = k.height() * 0.56;
        const baseX = k.width() / 2;
        const spacing = 250;

        const currentOverlay = overlay;

        choices.forEach((choice, index) => {
            createCard(
                currentOverlay!,
                choice,
                index,
                k.vec2(baseX + (index - 1) * spacing, baseY),
            );
        });
    }

    run.gainXp = (amount) => {
        if (run.finished) {
            return;
        }

        run.xp += amount;
        run.score += amount * 3;

        while (run.xp >= run.xpToNext) {
            run.xp -= run.xpToNext;
            run.level += 1;
            run.pendingLevelUps += 1;
            run.xpToNext = getXpToNextLevel(run.level);
        }

        run.refreshHud?.();

        if (run.pendingLevelUps > 0 && !run.choiceOpen) {
            openChoice();
        }
    };

    k.onKeyPress("1", () => chooseUpgrade(0));
    k.onKeyPress("2", () => chooseUpgrade(1));
    k.onKeyPress("3", () => chooseUpgrade(2));
    k.onClick("upgrade-card", (card) => chooseUpgrade((card as UpgradeCard).choiceIndex));
}
