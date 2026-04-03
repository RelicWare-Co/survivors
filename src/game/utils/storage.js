const STORAGE_KEY = "vector-siege-meta-v1";

const DEFAULT_META = {
    bestTime: 0,
    bestKills: 0,
    bestLevel: 1,
    bestScore: 0,
    runs: 0,
    victories: 0,
};

export function loadMeta() {
    try {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        if (!raw) {
            return { ...DEFAULT_META };
        }

        return {
            ...DEFAULT_META,
            ...JSON.parse(raw),
        };
    } catch {
        return { ...DEFAULT_META };
    }
}

export function saveRunSummary(summary) {
    const current = loadMeta();
    const next = {
        ...current,
        bestTime: Math.max(current.bestTime, summary.time ?? 0),
        bestKills: Math.max(current.bestKills, summary.kills ?? 0),
        bestLevel: Math.max(current.bestLevel, summary.level ?? 1),
        bestScore: Math.max(current.bestScore, summary.score ?? 0),
        runs: current.runs + 1,
        victories: current.victories + (summary.victory ? 1 : 0),
    };

    try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
        return current;
    }

    return next;
}
