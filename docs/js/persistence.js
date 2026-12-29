import { createInitialState, normalizeState } from "./state.js";
import { applyOfflineProgress, MAX_OFFLINE_SECONDS } from "./simulation.js";

const SAVE_KEY = "idler.incremental.save.v2";

export function loadGame(storage = globalThis.localStorage, now = Date.now()) {
  if (!storage) return { state: createInitialState(), offlineSeconds: 0, offlineGain: 0, loaded: false };
  try {
    const serialized = storage.getItem(SAVE_KEY);
    if (!serialized) return { state: createInitialState(), offlineSeconds: 0, offlineGain: 0, loaded: false };

    const state = normalizeState(JSON.parse(serialized));
    const elapsed = Math.max(0, (now - state.savedAt) / 1000);
    const offlineSeconds = Math.min(MAX_OFFLINE_SECONDS, elapsed);
    const offlineGain = applyOfflineProgress(state, offlineSeconds);
    state.savedAt = now;
    return { state, offlineSeconds, offlineGain, loaded: true };
  } catch {
    return { state: createInitialState(), offlineSeconds: 0, offlineGain: 0, loaded: false, invalidSave: true };
  }
}

export function saveGame(state, storage = globalThis.localStorage, now = Date.now()) {
  if (!storage) return false;
  try {
    state.savedAt = now;
    storage.setItem(SAVE_KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

export function exportSave(state) {
  return btoa(unescape(encodeURIComponent(JSON.stringify(state))));
}

export function importSave(encoded) {
  const decoded = decodeURIComponent(escape(atob(String(encoded).trim())));
  return normalizeState(JSON.parse(decoded));
}

export function clearSave(storage = globalThis.localStorage) {
  if (!storage) return;
  storage.removeItem(SAVE_KEY);
}
