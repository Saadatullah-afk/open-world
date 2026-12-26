const SAVE_KEY = 'jhanku_realm_save_v1';
const LEGACY_SAVE_KEY = 'kaye_realm_save_v1';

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
  jhankuHouse: {
    placed: ['armchair', 'bookcase'],
    owned: ['armchair', 'bookcase'],
  },
};

function isPlainObject(val) {
  return typeof val === 'object' && val !== null && !Array.isArray(val);
}

function sanitizeStringArray(arr, fallback) {
  if (!Array.isArray(arr)) return [...fallback];
  return arr.filter((v) => typeof v === 'string');
}

export function loadSaveState() {
  try {
    const raw = localStorage.getItem(SAVE_KEY) || localStorage.getItem(LEGACY_SAVE_KEY);
    if (!raw) return structuredClone(DEFAULT_SAVE);
    const parsed = JSON.parse(raw);
    const base = structuredClone(DEFAULT_SAVE);
    if (!isPlainObject(parsed)) return base;

    const pQuests = isPlainObject(parsed.quests) ? parsed.quests : {};
    const pInv = isPlainObject(parsed.inventory) ? parsed.inventory : {};
    const pOutfits = isPlainObject(parsed.outfits) ? parsed.outfits : {};
    const rawHouse = parsed.jhankuHouse ?? parsed.kayeHouse;
    const pHouse = isPlainObject(rawHouse) ? rawHouse : {};
    const pFriendship = isPlainObject(parsed.friendship) ? parsed.friendship : {};

    const gold =
      typeof parsed.gold === 'number' && Number.isFinite(parsed.gold)
        ? Math.max(0, parsed.gold)
        : base.gold;

    const bobStage =
      typeof pQuests.bobStage === 'number' && Number.isFinite(pQuests.bobStage)
        ? Math.max(0, Math.floor(pQuests.bobStage))
        : base.quests.bobStage;

    const friendship = {};
    for (const [name, entry] of Object.entries(pFriendship)) {
      if (!isPlainObject(entry)) continue;
      friendship[name] = {
        points:
          typeof entry.points === 'number' && Number.isFinite(entry.points)
            ? Math.max(0, entry.points)
            : 0,
        gifted: Boolean(entry.gifted),
        invited: Boolean(entry.invited),
        helpedAck: Boolean(entry.helpedAck),
      };
    }

    const unlockedOutfits = sanitizeStringArray(pOutfits.unlocked, base.outfits.unlocked);
    if (!unlockedOutfits.includes('adventurer')) {
      unlockedOutfits.unshift('adventurer');
    }

    const placed = sanitizeStringArray(pHouse.placed, base.jhankuHouse.placed);
    const owned = sanitizeStringArray(pHouse.owned, base.jhankuHouse.owned);
    for (const id of placed) {
      if (!owned.includes(id)) owned.push(id);
    }

    return {
      gold,
      quests: {
        bobStage,
        bobActive: pQuests.bobActive !== undefined ? Boolean(pQuests.bobActive) : base.quests.bobActive,
        bobFoundItem:
          pQuests.bobFoundItem !== undefined ? Boolean(pQuests.bobFoundItem) : base.quests.bobFoundItem,
        completed: sanitizeStringArray(pQuests.completed, base.quests.completed),
        rumors: sanitizeStringArray(pQuests.rumors, base.quests.rumors),
      },
      friendship,
      inventory: {
        fish:
          typeof pInv.fish === 'number' && Number.isFinite(pInv.fish)
            ? Math.max(0, Math.floor(pInv.fish))
            : base.inventory.fish,
        herbs:
          typeof pInv.herbs === 'number' && Number.isFinite(pInv.herbs)
            ? Math.max(0, Math.floor(pInv.herbs))
            : base.inventory.herbs,
        dishes: sanitizeStringArray(pInv.dishes, base.inventory.dishes),
        keepsakes: sanitizeStringArray(pInv.keepsakes, base.inventory.keepsakes),
      },
      outfits: {
        unlocked: unlockedOutfits,
        equipped:
          typeof pOutfits.equipped === 'string' && unlockedOutfits.includes(pOutfits.equipped)
            ? pOutfits.equipped
            : base.outfits.equipped,
      },
      jhankuHouse: {
        placed,
        owned,
      },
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
