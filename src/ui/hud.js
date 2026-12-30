import { getRiverCenterX } from '../world/terrain.js';

export class HudSystem {
  constructor(rootEl, env, onToggleMap) {
    this.env = env;
    this.onToggleMap = onToggleMap;
    this.mapOpen = false;
    this.dialogueOpen = false;
    this.onDialogueClose = null;

    rootEl.insertAdjacentHTML(
      'beforeend',
      `
      <div class="location-banner" id="loc-banner">
        <div class="loc-title" id="loc-title">Oakhaven Town</div>
        <div class="loc-sub" id="loc-sub">Medieval Market & Cottages</div>
      </div>

      <div class="top-right-controls">
        <button class="hud-pill-btn" id="btn-photo">Photo (P)</button>
        <button class="hud-pill-btn" id="btn-house">Home (B)</button>
        <button class="hud-pill-btn" id="btn-outfits">Outfits (O)</button>
        <button class="hud-pill-btn" id="btn-quests">Quests (J)</button>
        <button class="hud-pill-btn" id="btn-map">Map (Tab)</button>
        <button class="hud-pill-btn" id="btn-controls">Controls</button>
      </div>

      <div class="quest-tracker" id="quest-tracker">
        <div class="qt-title">
          <span>Active Quest</span>
          <span id="hud-gold">0g</span>
        </div>
        <div class="qt-body" id="qt-body">Talk to Bob the cat in Oakhaven Square</div>
      </div>

      <div class="bottom-left-hud">
        <div class="minimap-wrap">
          <canvas id="minimap-canvas" width="160" height="110"></canvas>
        </div>
        <div class="compass-bar">
          <span>COMPASS</span>
          <span class="compass-dir" id="compass-dir">N</span>
          <span id="compass-deg">0°</span>
        </div>
        <div class="env-row">
          <span id="hud-time">10:30 AM</span>
          <span id="hud-weather">☀ Sunny</span>
        </div>
        <div class="env-controls">
          <button class="env-btn active" id="btn-sunny">☀ Sunny</button>
          <button class="env-btn" id="btn-rainy">🌧 Rainy</button>
          <button class="env-btn active" id="btn-day">🌤 Day</button>
          <button class="env-btn" id="btn-night">🌙 Night</button>
        </div>
      </div>

      <div class="posture-badge" id="posture-badge">
        <strong>Jhanku</strong> · Standing
      </div>

      <div class="interact-prompt" id="interact-prompt">
        <span class="key-cap">E</span>
        <span id="interact-label">Talk</span>
      </div>

      <div class="crosshair" id="crosshair"></div>
      <div class="combat-toast" id="combat-toast"></div>

      <div class="dialogue-box" id="dialogue-box">
        <div class="dialogue-header">
          <span class="dialogue-speaker" id="dlg-speaker">Bob</span>
          <span class="dialogue-role" id="dlg-role">Town Cat</span>
        </div>
        <div class="dialogue-text" id="dlg-text">Hello, darling!</div>
        <div class="dialogue-footer">
          <button class="dialogue-btn" id="dlg-action" style="display:none;"></button>
          <button class="dialogue-btn" id="dlg-close">Close (E / Esc)</button>
        </div>
      </div>

      <div class="dialogue-box" id="photo-bar" style="width:auto; min-width:440px; bottom:24px; padding:12px 18px;">
        <div style="display:flex; align-items:center; gap:12px; justify-content:center; flex-wrap:wrap;">
          <span style="font-family:'Cinzel',serif; color:var(--gold); font-weight:700;">PHOTO MODE (Paused)</span>
          <span id="photo-toast" style="font-size:11px; color:var(--text-muted);">WASD Move · Space/C Up/Down · Drag Look</span>
          <button class="dialogue-btn" id="btn-photo-snap">📸 Save Screenshot</button>
          <button class="dialogue-btn" id="btn-photo-hide">Hide UI (H)</button>
          <button class="dialogue-btn" id="btn-photo-exit">Exit (P)</button>
        </div>
      </div>

      <div class="world-map-overlay" id="world-map-overlay">
        <div class="world-map-card">
          <div class="world-map-header">
            <h2>Realm of Oakhaven — World Map</h2>
            <button class="hud-pill-btn" id="btn-close-map">Close (Tab)</button>
          </div>
          <canvas id="fullmap-canvas" width="800" height="600"></canvas>
          <div class="world-map-legend">
            <span>🟡 Jhanku (You)</span>
            <span>🏰 Grand 300m Citadel (North)</span>
            <span>🏘 Oakhaven Town (Center)</span>
            <span>🌉 River & Bridge (East)</span>
            <span>🌿 Elven Woods & Café (Far East)</span>
            <span>🐉 Snowy Mountains & White Dragon (Southwest)</span>
          </div>
        </div>
      </div>

      <div class="controls-modal" id="house-modal">
        <div class="controls-card">
          <h3>Jhanku's Cottage — Decorate</h3>
          <div id="house-list" style="display:flex; flex-direction:column; gap:8px; margin-bottom:14px;"></div>
          <button class="dialogue-btn" id="btn-close-house">Close (B)</button>
        </div>
      </div>

      <div class="controls-modal" id="outfits-modal">
        <div class="controls-card">
          <h3>Jhanku's Wardrobe</h3>
          <div id="outfits-list" style="display:flex; flex-direction:column; gap:8px; margin-bottom:14px;"></div>
          <button class="dialogue-btn" id="btn-close-outfits">Close (O)</button>
        </div>
      </div>

      <div class="controls-modal" id="quests-modal">
        <div class="controls-card">
          <h3>Quest Journal & Keepsakes</h3>
          <div id="quests-list" style="font-size:13px; line-height:1.55; margin-bottom:14px; max-height:320px; overflow-y:auto;"></div>
          <button class="dialogue-btn" id="btn-close-quests">Close (J)</button>
        </div>
      </div>

      <div class="controls-modal" id="controls-modal">
        <div class="controls-card">
          <h3>Controls</h3>
          <div class="controls-grid">
            <strong>W A S D</strong><span>Move Jhanku</span>
            <strong>Mouse</strong><span>Look / Orbit Camera (Click screen to lock)</span>
            <strong>Scroll</strong><span>Zoom Camera</span>
            <strong>Shift</strong><span>Run</span>
            <strong>Space</strong><span>Jump</span>
            <strong>C</strong><span>Toggle Crouch</span>
            <strong>X</strong><span>Toggle Lie Down</span>
            <strong>E</strong><span>Interact / Talk / Sit / Pet</span>
            <strong>G / Click</strong><span>Shoot Flintlock Pistol</span>
            <strong>J</strong><span>Quest Journal & Keepsakes</span>
            <strong>O</strong><span>Wardrobe / Outfits</span>
            <strong>B</strong><span>Decorate Jhanku's House</span>
            <strong>F</strong><span>Cast Fishing Rod (on Bridge)</span>
            <strong>R</strong><span>Mount / Dismount Horse</span>
            <strong>P</strong><span>Photo Mode (Free Camera & Screenshot)</span>
            <strong>Tab</strong><span>Open / Close World Map</span>
          </div>
          <button class="dialogue-btn" id="btn-close-controls">Got it</button>
        </div>
      </div>

      <div class="start-overlay" id="start-overlay">
        <div class="start-card">
          <h1>Jhanku: Chronicles of the Realm</h1>
          <p>
            Step into the boots of Kareema ("Jhanku")! Explore Oakhaven Town's 30 enterable cottages, cross the reflecting
            river into the sunlit Elven Woods & Café, climb the 300-meter Royal Citadel tower, and ascend the snowy peaks.
          </p>
          <button class="start-btn" id="btn-start-game">Enter the Realm</button>
        </div>
      </div>
    `
    );

    this.locTitle = document.getElementById('loc-title');
    this.locSub = document.getElementById('loc-sub');
    this.compassDir = document.getElementById('compass-dir');
    this.compassDeg = document.getElementById('compass-deg');
    this.hudTime = document.getElementById('hud-time');
    this.hudWeather = document.getElementById('hud-weather');
    this.postureBadge = document.getElementById('posture-badge');
    this.interactPrompt = document.getElementById('interact-prompt');
    this.interactLabel = document.getElementById('interact-label');
    this.dialogueBox = document.getElementById('dialogue-box');
    this.dlgSpeaker = document.getElementById('dlg-speaker');
    this.dlgRole = document.getElementById('dlg-role');
    this.dlgText = document.getElementById('dlg-text');
    this.dlgAction = document.getElementById('dlg-action');
    this.worldMapOverlay = document.getElementById('world-map-overlay');
    this.controlsModal = document.getElementById('controls-modal');
    this.questsModal = document.getElementById('quests-modal');
    this.outfitsModal = document.getElementById('outfits-modal');
    this.outfitsList = document.getElementById('outfits-list');
    this.houseModal = document.getElementById('house-modal');
    this.houseList = document.getElementById('house-list');
    this.photoBar = document.getElementById('photo-bar');
    this.photoToast = document.getElementById('photo-toast');
    this.crosshair = document.getElementById('crosshair');
    this.combatToast = document.getElementById('combat-toast');
    this.photoMode = false;
    this.onPhotoSnap = null;
    this.onPhotoToggle = null;
    this.questsList = document.getElementById('quests-list');
    this.hudGold = document.getElementById('hud-gold');
    this.qtBody = document.getElementById('qt-body');
    this.startOverlay = document.getElementById('start-overlay');

    this.minimapCtx = document.getElementById('minimap-canvas').getContext('2d');
    this.fullmapCtx = document.getElementById('fullmap-canvas').getContext('2d');

    // Weather & Time buttons
    const btnSunny = document.getElementById('btn-sunny');
    const btnRainy = document.getElementById('btn-rainy');
    const btnDay = document.getElementById('btn-day');
    const btnNight = document.getElementById('btn-night');
    this.btnDay = btnDay;
    this.btnNight = btnNight;

    btnSunny.onclick = (e) => {
      e.stopPropagation();
      e.currentTarget.blur();
      env.setWeather('sunny');
      btnSunny.classList.add('active');
      btnRainy.classList.remove('active');
    };
    btnRainy.onclick = (e) => {
      e.stopPropagation();
      e.currentTarget.blur();
      env.setWeather('rainy');
      btnRainy.classList.add('active');
      btnSunny.classList.remove('active');
    };
    btnDay.onclick = (e) => {
      e.stopPropagation();
      e.currentTarget.blur();
      env.setDay();
      btnDay.classList.add('active');
      btnNight.classList.remove('active');
    };
    btnNight.onclick = (e) => {
      e.stopPropagation();
      e.currentTarget.blur();
      env.setNight();
      btnNight.classList.add('active');
      btnDay.classList.remove('active');
    };

    document.getElementById('btn-map').onclick = (e) => {
      e.stopPropagation();
      e.currentTarget.blur();
      if (this.dialogueOpen) this.closeDialogue();
      this.toggleMap();
    };
    const minimapWrap = document.querySelector('.minimap-wrap');
    if (minimapWrap) {
      minimapWrap.style.cursor = 'pointer';
      minimapWrap.title = 'Open World Map (Tab)';
      minimapWrap.onclick = (e) => {
        e.stopPropagation();
        if (this.dialogueOpen) this.closeDialogue();
        this.toggleMap();
      };
    }
    document.getElementById('btn-close-map').onclick = (e) => {
      e.stopPropagation();
      e.currentTarget.blur();
      this.toggleMap(false);
    };
    this.worldMapOverlay.addEventListener('click', (e) => {
      if (e.target === this.worldMapOverlay) this.toggleMap(false);
    });
    this.houseModal.addEventListener('click', (e) => {
      if (e.target === this.houseModal) this.toggleHouseDecor(false);
    });
    this.outfitsModal.addEventListener('click', (e) => {
      if (e.target === this.outfitsModal) this.toggleOutfits(false);
    });
    this.questsModal.addEventListener('click', (e) => {
      if (e.target === this.questsModal) this.toggleQuests(false);
    });
    this.controlsModal.addEventListener('click', (e) => {
      if (e.target === this.controlsModal) this.controlsModal.classList.remove('visible');
    });
    document.getElementById('btn-photo').onclick = (e) => {
      e.stopPropagation();
      e.currentTarget.blur();
      if (this.dialogueOpen) this.closeDialogue();
      this.togglePhotoMode();
    };
    document.getElementById('btn-photo-exit').onclick = (e) => {
      e.stopPropagation();
      e.currentTarget.blur();
      this.togglePhotoMode(false);
    };
    document.getElementById('btn-photo-snap').onclick = (e) => {
      e.stopPropagation();
      e.currentTarget.blur();
      if (this.onPhotoSnap) this.onPhotoSnap();
    };
    document.getElementById('btn-photo-hide').onclick = (e) => {
      e.stopPropagation();
      e.currentTarget.blur();
      this.togglePhotoHudVisibility();
    };
    document.getElementById('btn-house').onclick = (e) => {
      e.stopPropagation();
      e.currentTarget.blur();
      if (this.dialogueOpen) this.closeDialogue();
      this.toggleHouseDecor();
    };
    document.getElementById('btn-close-house').onclick = (e) => {
      e.stopPropagation();
      e.currentTarget.blur();
      this.toggleHouseDecor(false);
    };
    document.getElementById('btn-outfits').onclick = (e) => {
      e.stopPropagation();
      e.currentTarget.blur();
      if (this.dialogueOpen) this.closeDialogue();
      this.toggleOutfits();
    };
    document.getElementById('btn-close-outfits').onclick = (e) => {
      e.stopPropagation();
      e.currentTarget.blur();
      this.toggleOutfits(false);
    };
    document.getElementById('btn-quests').onclick = (e) => {
      e.stopPropagation();
      e.currentTarget.blur();
      if (this.dialogueOpen) this.closeDialogue();
      this.toggleQuests();
    };
    document.getElementById('btn-close-quests').onclick = (e) => {
      e.stopPropagation();
      e.currentTarget.blur();
      this.toggleQuests(false);
    };
    document.getElementById('btn-controls').onclick = (e) => {
      e.stopPropagation();
      e.currentTarget.blur();
      if (this.dialogueOpen) this.closeDialogue();
      const open = !this.controlsModal.classList.contains('visible');
      if (open) {
        if (this.photoMode) return;
        this.closeModals();
        if (this.mapOpen) this.toggleMap(false);
      }
      this.controlsModal.classList.toggle('visible', open);
      if (open && document.pointerLockElement) {
        document.exitPointerLock();
      }
    };
    document.getElementById('btn-close-controls').onclick = (e) => {
      e.stopPropagation();
      e.currentTarget.blur();
      this.controlsModal.classList.remove('visible');
    };
    document.getElementById('dlg-close').onclick = (e) => {
      e.stopPropagation();
      e.currentTarget.blur();
      this.closeDialogue();
    };
  }

  onStartClick(cb) {
    document.getElementById('btn-start-game').onclick = (e) => {
      e.currentTarget?.blur?.();
      this.startOverlay.classList.add('hidden');
      cb();
    };
  }

  toggleQuests(force) {
    const open = force !== undefined ? force : !this.questsModal.classList.contains('visible');
    if (open) {
      if (this.photoMode) return;
      if (this.dialogueOpen) this.closeDialogue();
      this.closeModals();
      if (this.mapOpen) this.toggleMap(false);
    }
    this.questsModal.classList.toggle('visible', open);
    if (open && document.pointerLockElement) {
      document.exitPointerLock();
    }
  }

  updateQuestUI(saveState, activeObjective) {
    if (this.hudGold) this.hudGold.textContent = `${saveState.gold}g`;
    if (this.qtBody) this.qtBody.textContent = activeObjective;
    if (this.questsList) {
      const completed = saveState.quests.completed || [];
      const keepsakes = saveState.inventory.keepsakes || [];
      const dishes = saveState.inventory.dishes || [];
      const rumors = saveState.quests.rumors || [];
      const friends = Object.entries(saveState.friendship || {});
      const activeRumors = [];
      if (rumors.includes('rumor_moonpetal') && !completed.includes('Rumor: The Moonpetal Bloom')) {
        activeRumors.push('Rumor: Find Moonpetal Bloom in Silverleaf Woods (E)');
      }
      if (rumors.includes('rumor_goblet') && !completed.includes('Rumor: Sunken Silver Goblet')) {
        activeRumors.push('Rumor: Find Sunken Silver Goblet south of bridge (E)');
      }
      this.questsList.innerHTML = `
        <div style="margin-bottom:10px;">
          <strong style="color:var(--gold);">Current Objective:</strong><br/>
          ${activeObjective}
          ${activeRumors.length ? '<br/>' + activeRumors.map((r) => `• ${r}`).join('<br/>') : ''}
        </div>
        <div style="margin-bottom:10px;">
          <strong style="color:var(--gold);">Gold & Gathering:</strong> ${saveState.gold}g · Fish: ${saveState.inventory.fish || 0} · Herbs: ${saveState.inventory.herbs || 0} · Dishes: ${dishes.length}
        </div>
        <div style="margin-bottom:10px;">
          <strong style="color:var(--gold);">Friendships (${friends.length}):</strong><br/>
          ${friends.length ? friends.map(([n, d]) => `${n}: ★${Math.min(3, d.points)}/3${d.invited ? ' (Home Invited)' : ''}`).join('<br/>') : '<span style="color:var(--text-muted)">Greet townspeople to build friendship</span>'}
        </div>
        <div style="margin-bottom:10px;">
          <strong style="color:var(--gold);">Completed Quests (${completed.length}):</strong><br/>
          ${completed.length ? completed.map((q) => `✓ ${q}`).join('<br/>') : '<span style="color:var(--text-muted)">None yet</span>'}
        </div>
        <div>
          <strong style="color:var(--gold);">Keepsakes & Gifts (${keepsakes.length}):</strong><br/>
          ${keepsakes.length ? keepsakes.map((k) => `★ ${k}`).join('<br/>') : '<span style="color:var(--text-muted)">None yet</span>'}
        </div>
      `;
    }
  }

  toggleMap(force) {
    const open = force !== undefined ? force : !this.mapOpen;
    if (open) {
      if (this.photoMode) return;
      if (this.dialogueOpen) this.closeDialogue();
      this.closeModals();
    }
    this.mapOpen = open;
    this.worldMapOverlay.classList.toggle('visible', this.mapOpen);
    if (this.mapOpen && this._lastMapState) {
      this.drawFullMap(this._lastMapState.playerPos, this._lastMapState.cameraYaw, this._lastMapState.landmarks);
    }
    if (this.mapOpen && document.pointerLockElement) {
      document.exitPointerLock();
    }
    if (this.onToggleMap) this.onToggleMap(this.mapOpen);
  }

  showInteract(label) {
    if (label && !this.dialogueOpen && !this._hudHidden && !this.photoMode) {
      this.interactLabel.textContent = label;
      this.interactPrompt.classList.add('visible');
    } else {
      this.interactPrompt.classList.remove('visible');
    }
  }

  isAnyModalOpen() {
    return (
      this.questsModal.classList.contains('visible') ||
      this.controlsModal.classList.contains('visible') ||
      this.outfitsModal.classList.contains('visible') ||
      this.houseModal.classList.contains('visible')
    );
  }

  closeModals() {
    this.questsModal.classList.remove('visible');
    this.controlsModal.classList.remove('visible');
    this.outfitsModal.classList.remove('visible');
    this.houseModal.classList.remove('visible');
  }

  showCombatToast(msg, isKill = false) {
    if (!this.combatToast) return;
    this.combatToast.textContent = msg;
    this.combatToast.style.color = isKill ? '#ffd166' : '#f6f3e8';
    this.combatToast.style.borderColor = isKill ? '#ff6b6b' : 'rgba(240, 207, 123, 0.45)';
    this.combatToast.classList.add('visible');
    clearTimeout(this._combatToastTimer);
    this._combatToastTimer = setTimeout(() => {
      if (this.combatToast) this.combatToast.classList.remove('visible');
    }, 2400);
  }

  isStartOpen() {
    return !this.startOverlay.classList.contains('hidden');
  }

  showPhotoToast(msg) {
    if (!this.photoToast) return;
    this.photoToast.textContent = msg;
    this.photoToast.style.color = '#8ff0a4';
    clearTimeout(this._photoToastTimer);
    this._photoToastTimer = setTimeout(() => {
      if (this.photoToast) {
        this.photoToast.textContent = 'WASD Move · Space/C Up/Down · Drag Look';
        this.photoToast.style.color = 'var(--text-muted)';
      }
    }, 3000);
  }

  togglePhotoMode(force) {
    this.photoMode = force !== undefined ? force : !this.photoMode;
    if (this.photoMode) {
      if (this.dialogueOpen) this.closeDialogue();
      this.closeModals();
      if (this.mapOpen) this.toggleMap(false);
      this.interactPrompt.classList.remove('visible');
    }
    this.photoBar.classList.toggle('visible', this.photoMode);
    this.setHudHidden(false);
    if (this.photoMode && document.pointerLockElement) {
      document.exitPointerLock();
    }
    if (this.onPhotoToggle) this.onPhotoToggle(this.photoMode);
  }

  setHudHidden(hidden) {
    this._hudHidden = hidden;
    const topRight = document.querySelector('.top-right-controls');
    const interactEl = this.interactPrompt || document.getElementById('interact-prompt');
    const els = [
      document.getElementById('loc-banner'),
      document.getElementById('quest-tracker'),
      document.querySelector('.bottom-left-hud'),
      document.getElementById('posture-badge'),
      interactEl,
    ];
    for (const el of els) {
      if (!el) continue;
      el.style.opacity = hidden ? '0' : '1';
      el.style.pointerEvents = hidden ? 'none' : '';
      el.style.visibility = hidden ? 'hidden' : '';
    }
    if (hidden && interactEl) {
      interactEl.classList.remove('visible');
    }
    if (topRight) {
      const hideTopRight = hidden || this.photoMode;
      topRight.style.opacity = hideTopRight ? '0' : '1';
      topRight.style.visibility = hideTopRight ? 'hidden' : '';
      topRight.style.pointerEvents = hideTopRight ? 'none' : '';
      for (const btn of topRight.querySelectorAll('button')) {
        btn.style.pointerEvents = hideTopRight ? 'none' : '';
      }
    }
    const btnPhotoHide = document.getElementById('btn-photo-hide');
    if (btnPhotoHide) {
      btnPhotoHide.textContent = hidden ? 'Show UI (H)' : 'Hide UI (H)';
    }
  }

  togglePhotoHudVisibility() {
    this.setHudHidden(!this._hudHidden);
  }

  toggleHouseDecor(force) {
    const open = force !== undefined ? force : !this.houseModal.classList.contains('visible');
    if (open) {
      if (this.photoMode) return;
      if (this.dialogueOpen) this.closeDialogue();
      this.closeModals();
      if (this.mapOpen) this.toggleMap(false);
    }
    this.houseModal.classList.toggle('visible', open);
    if (open && document.pointerLockElement) {
      document.exitPointerLock();
    }
  }

  updateHouseUI(saveState, onToggleItem) {
    if (!this.houseList) return;
    const items = [
      { id: 'armchair', name: 'Velvet Armchair', cost: 0 },
      { id: 'bookcase', name: 'Oak Bookcase', cost: 0 },
      { id: 'chandelier', name: 'Golden Chandelier', cost: 15 },
      { id: 'bellStand', name: "Bob's Lucky Bell Stand", cost: 0 },
      { id: 'moonpetalVase', name: 'Moonpetal Crystal Vase', cost: 0 },
      { id: 'dragonTrophy', name: 'White Dragon Scale Trophy', cost: 0 },
    ];
    const placed = saveState.jhankuHouse.placed || [];
    if (!Array.isArray(saveState.jhankuHouse.owned)) {
      saveState.jhankuHouse.owned = [...new Set(['armchair', 'bookcase', ...placed])];
    }
    const owned = saveState.jhankuHouse.owned;
    this.houseList.innerHTML = '';
    for (const it of items) {
      const isPlaced = placed.includes(it.id);
      if (isPlaced && !owned.includes(it.id)) {
        owned.push(it.id);
      }
      const isOwned = it.cost === 0 || owned.includes(it.id);
      const displayName = !isOwned && it.cost > 0 ? `${it.name} (${it.cost}g)` : it.name;
      const statusText = isPlaced ? 'Placed in Cottage' : isOwned ? 'Stored' : `Unlock for ${it.cost}g`;
      const row = document.createElement('div');
      row.style.cssText = 'display:flex; justify-content:space-between; align-items:center; padding:8px 10px; border:1px solid rgba(240,207,123,0.28); border-radius:8px; background:rgba(255,255,255,0.04);';
      row.innerHTML = `<div><strong style="color:var(--gold); font-size:13px;">${displayName}</strong><div style="font-size:11px; color:var(--text-muted);">${statusText}</div></div>`;
      const btn = document.createElement('button');
      btn.className = 'dialogue-btn';
      if (isPlaced) {
        btn.textContent = 'Remove';
        btn.onclick = () => onToggleItem(it.id, 0);
      } else if (isOwned) {
        btn.textContent = 'Place';
        btn.onclick = () => onToggleItem(it.id, 0);
      } else if (saveState.gold >= it.cost) {
        btn.textContent = `Place (${it.cost}g)`;
        btn.onclick = () => {
          if (saveState.gold < it.cost) return;
          saveState.gold -= it.cost;
          if (!owned.includes(it.id)) owned.push(it.id);
          onToggleItem(it.id, it.cost);
        };
      } else {
        btn.textContent = `Need ${it.cost}g`;
        btn.disabled = true;
        btn.style.opacity = '0.5';
      }
      row.appendChild(btn);
      this.houseList.appendChild(row);
    }
  }

  toggleOutfits(force) {
    const open = force !== undefined ? force : !this.outfitsModal.classList.contains('visible');
    if (open) {
      if (this.photoMode) return;
      if (this.dialogueOpen) this.closeDialogue();
      this.closeModals();
      if (this.mapOpen) this.toggleMap(false);
    }
    this.outfitsModal.classList.toggle('visible', open);
    if (open && document.pointerLockElement) {
      document.exitPointerLock();
    }
  }

  updateOutfitsUI(saveState, onEquip) {
    if (!this.outfitsList) return;
    const catalog = [
      { id: 'adventurer', name: 'Adventurer Tunic', hint: 'Default outfit' },
      { id: 'royal', name: 'Royal Gown & Tiara', hint: 'Unlock in Castle Throne Room (or 60g)' },
      { id: 'elven', name: 'Elven Cloak', hint: 'Unlock at Whispering Leaf Café (or 60g)' },
      { id: 'snow', name: 'Snow Clothes', hint: "Unlock at Dragon's Peak (or 60g)" },
    ];
    this.outfitsList.innerHTML = '';
    for (const item of catalog) {
      const unlocked = saveState.outfits.unlocked.includes(item.id);
      const equipped = saveState.outfits.equipped === item.id;
      const row = document.createElement('div');
      row.style.cssText = 'display:flex; justify-content:space-between; align-items:center; padding:8px 10px; border:1px solid rgba(240,207,123,0.28); border-radius:8px; background:rgba(255,255,255,0.04);';
      row.innerHTML = `<div><strong style="color:var(--gold); font-size:13px;">${item.name}</strong><div style="font-size:11px; color:var(--text-muted);">${equipped ? 'Equipped' : unlocked ? 'Unlocked' : item.hint}</div></div>`;
      const btn = document.createElement('button');
      btn.className = 'dialogue-btn';
      if (equipped) {
        btn.textContent = 'Equipped';
        btn.disabled = true;
      } else if (unlocked) {
        btn.textContent = 'Equip';
        btn.onclick = () => onEquip(item.id, false);
      } else if (saveState.gold >= 60) {
        btn.textContent = 'Unlock (60g)';
        btn.onclick = () => onEquip(item.id, true);
      } else {
        btn.textContent = 'Locked';
        btn.disabled = true;
        btn.style.opacity = '0.5';
      }
      row.appendChild(btn);
      this.outfitsList.appendChild(row);
    }
  }

  openDialogue(speaker, role, text, onClose = null, actionBtn = null) {
    this.closeModals();
    if (this.mapOpen) this.toggleMap(false);
    this.dialogueOpen = true;
    this.onDialogueClose = onClose;
    this.dlgSpeaker.textContent = speaker;
    this.dlgRole.textContent = role;
    this.dlgText.textContent = text;
    if (actionBtn && this.dlgAction) {
      this.dlgAction.textContent = actionBtn.label;
      this.dlgAction.style.display = 'inline-block';
      this.dlgAction.onclick = (e) => {
        e.stopPropagation();
        e.currentTarget?.blur?.();
        actionBtn.onClick();
      };
    } else if (this.dlgAction) {
      this.dlgAction.style.display = 'none';
      this.dlgAction.onclick = null;
    }
    this.dialogueBox.classList.add('visible');
    this.interactPrompt.classList.remove('visible');
    if (document.pointerLockElement) {
      document.exitPointerLock?.();
    }
  }

  closeDialogue() {
    if (!this.dialogueOpen) return;
    this.dialogueOpen = false;
    this.dialogueBox.classList.remove('visible');
    if (this.onDialogueClose) {
      const cb = this.onDialogueClose;
      this.onDialogueClose = null;
      cb();
    }
  }

  update(playerPos, cameraYaw, locInfo, postureLabel, landmarks = []) {
    if (this.locTitle.textContent !== locInfo.title) {
      this.locTitle.textContent = locInfo.title;
      this.locSub.textContent = locInfo.subtitle;
    }

    // Compass (0 deg = North = -Z)
    let deg = ((-cameraYaw * 180) / Math.PI) % 360;
    if (deg < 0) deg += 360;
    const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
    const idx = Math.round(deg / 45) % 8;
    this.compassDir.textContent = dirs[idx];
    this.compassDeg.textContent = `${Math.round(deg)}°`;

    this.hudTime.textContent = this.env.getFormattedTime();
    this.hudWeather.textContent = this.env.weather === 'rainy' ? '🌧 Rainy' : '☀ Sunny';
    const night = this.env.isNight();
    this.btnDay.classList.toggle('active', !night);
    this.btnNight.classList.toggle('active', night);
    this.postureBadge.innerHTML = `<strong>Jhanku</strong> · ${postureLabel}`;

    this._lastMapState = { playerPos, cameraYaw, landmarks };
    if (this.crosshair) {
      const showCross = !this.isStartOpen() && !this.photoMode && !this.mapOpen && !this.dialogueOpen && !this.isAnyModalOpen() && !this._hudHidden;
      this.crosshair.classList.toggle('visible', showCross);
    }

    this.drawMinimap(playerPos, cameraYaw, landmarks);
    if (this.mapOpen) {
      this.drawFullMap(playerPos, cameraYaw, landmarks);
    }
  }

  drawMinimap(playerPos, cameraYaw, landmarks) {
    const ctx = this.minimapCtx;
    const w = 160;
    const h = 110;
    ctx.fillStyle = '#2d4d32';
    ctx.fillRect(0, 0, w, h);

    // Local radar around player
    const scale = 0.44;
    const cx = w / 2;
    const cy = h / 2;
    const toMap = (wx, wz) => [cx + (wx - playerPos.x) * scale, cy + (wz - playerPos.z) * scale];

    // River strip
    ctx.strokeStyle = '#3b82b6';
    ctx.lineWidth = 14;
    ctx.beginPath();
    for (let wz = playerPos.z - 180; wz <= playerPos.z + 180; wz += 16) {
      const [mx, my] = toMap(getRiverCenterX(wz), wz);
      if (wz === playerPos.z - 180) ctx.moveTo(mx, my);
      else ctx.lineTo(mx, my);
    }
    ctx.stroke();

    // Landmarks / houses
    for (const lm of landmarks) {
      const [mx, my] = toMap(lm.x, lm.z);
      if (mx < -12 || mx > w + 12 || my < -12 || my > h + 12) continue;
      ctx.fillStyle = lm.color || '#d8b77c';
      const s = lm.size || 4;
      ctx.fillRect(mx - s / 2, my - s / 2, s, s);
    }

    // Player arrow
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(-cameraYaw);
    ctx.fillStyle = '#f0cf7b';
    ctx.beginPath();
    ctx.moveTo(0, -7);
    ctx.lineTo(5, 6);
    ctx.lineTo(0, 3);
    ctx.lineTo(-5, 6);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  drawFullMap(playerPos, cameraYaw, landmarks) {
    const ctx = this.fullmapCtx;
    const w = 800;
    const h = 600;
    ctx.fillStyle = '#2d5336';
    ctx.fillRect(0, 0, w, h);

    const toMap = (wx, wz) => [((wx + 420) / 840) * w, ((wz + 420) / 840) * h];

    // Snowy mountains zone
    const [mx0, mz0] = toMap(-250, 255);
    const grad = ctx.createRadialGradient(mx0, mz0, 15, mx0, mz0, 150);
    grad.addColorStop(0, '#eef5fc');
    grad.addColorStop(0.55, '#8c98a6');
    grad.addColorStop(1, 'rgba(45,83,54,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(mx0, mz0, 150, 0, Math.PI * 2);
    ctx.fill();

    // River
    ctx.strokeStyle = '#3b88c3';
    ctx.lineWidth = 18;
    ctx.beginPath();
    for (let wz = -420; wz <= 420; wz += 18) {
      const [rx, rz] = toMap(getRiverCenterX(wz), wz);
      if (wz === -420) ctx.moveTo(rx, rz);
      else ctx.lineTo(rx, rz);
    }
    ctx.stroke();

    // Landmarks
    for (const lm of landmarks) {
      const [lx, lz] = toMap(lm.x, lm.z);
      ctx.fillStyle = lm.color || '#d8b77c';
      const s = (lm.size || 4) * 1.1;
      ctx.fillRect(lx - s / 2, lz - s / 2, s, s);
    }

    // Labels
    ctx.font = 'bold 14px Cinzel, serif';
    ctx.fillStyle = '#f6f3e8';
    ctx.strokeStyle = 'rgba(10, 14, 22, 0.92)';
    ctx.lineWidth = 4;
    ctx.textAlign = 'center';
    const labels = [
      ['Grand Citadel (300m)', 0, -230],
      ['Oakhaven Town', 0, 0],
      ['Bridge', 148, -14],
      ['Elven Woods & Café', 260, 20],
      ["Dragon's Peak", -235, 255],
    ];
    for (const [text, wx, wz] of labels) {
      const [lx, lz] = toMap(wx, wz);
      ctx.strokeText(text, lx, lz - 12);
      ctx.fillText(text, lx, lz - 12);
    }

    // Player marker
    const [px, pz] = toMap(playerPos.x, playerPos.z);
    ctx.save();
    ctx.translate(px, pz);
    ctx.rotate(-cameraYaw);
    ctx.fillStyle = '#f0cf7b';
    ctx.strokeStyle = '#111';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -10);
    ctx.lineTo(7, 8);
    ctx.lineTo(0, 4);
    ctx.lineTo(-7, 8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
}
