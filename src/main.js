import kaplay from "kaplay";

import { COLORS } from "./game/config.js";
import { registerGameScene } from "./game/scenes/gameScene.js";
import { registerMenuScene } from "./game/scenes/menuScene.js";
import { registerResultScene } from "./game/scenes/resultScene.js";

const k = kaplay({
    background: [0, 0, 0],
    debug: true,
    debugKey: "f2",
});

k.setBackground(k.rgb(COLORS.background));

registerMenuScene(k);
registerGameScene(k);
registerResultScene(k);

k.go("menu");
