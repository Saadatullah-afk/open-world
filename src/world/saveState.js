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
    placed: ['armchair', 'bookcase'],
  },
};

export function loadSaveState() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return structuredClone(DEFAULT_SAVE);
    const parsed = JSON.parse(raw);
    const base = structuredClone(DEFAULT_SAVE);
    return {
      ...base,
      ...parsed,
      quests: { ...base.quests, ...(parsed.quests || {}) },
      friendship: { ...(parsed.friendship || {}) },
      inventory: { ...base.inventory, ...(parsed.inventory || {}) },
      outfits: { ...base.outfits, ...(parsed.outfits || {}) },
      kayeHouse: { ...base.kayeHouse, ...(parsed.kayeHouse || {}) },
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
