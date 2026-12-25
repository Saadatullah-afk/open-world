const SAVE_KEY = 'kaye_realm_save_v1';

const DEFAULT_SAVE = {
  gold: 0,
  quests: {
    bobStage: 0,
    bobActive: false,
    bobFoundItem: false,
    completed: [],
    rumors: [],
  },
  friendship: {},
  inventory: {
    fish: 0,
    herbs: 0,
    dishes: [],
    keepsakes: [],
  },
  outfits: {
    unlocked: ['adventurer'],
    equipped: 'adventurer',
  },
  kayeHouse: {
    placed: ['bed', 'rug', 'table'],
  },
};

export function loadSaveState() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return structuredClone(DEFAULT_SAVE);
    const parsed = JSON.parse(raw);
    return {
      ...structuredClone(DEFAULT_SAVE),
      ...parsed,
      quests: { ...DEFAULT_SAVE.quests, ...(parsed.quests || {}) },
      friendship: { ...(parsed.friendship || {}) },
      inventory: { ...DEFAULT_SAVE.inventory, ...(parsed.inventory || {}) },
      outfits: { ...DEFAULT_SAVE.outfits, ...(parsed.outfits || {}) },
      kayeHouse: { ...DEFAULT_SAVE.kayeHouse, ...(parsed.kayeHouse || {}) },
    };
  } catch {
    return structuredClone(DEFAULT_SAVE);
  }
}

export function persistSaveState(state) {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}
