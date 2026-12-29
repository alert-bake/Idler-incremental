import { normalizeState } from "./state.js";
import { buyProducer, tapCore, tick, ascend, applyOfflineProgress } from "./simulation.js";
import { loadGame, saveGame, clearSave, exportSave } from "./persistence.js";
import { bindUI, render, showNotice, showOfflineSummary } from "./ui.js";

const loaded = loadGame();
const state = normalizeState(loaded.state);
let previousFrame = performance.now();
let saveAccumulator = 0;
let lastRender = 0;

function persist() {
  if (!saveGame(state)) showNotice("SAVE FAILED · STORAGE UNAVAILABLE");
}

function refresh() {
  render(state, {
    onBuyProducer: producer => {
      const result = buyProducer(state, producer, state.settings.buyAmount);
      if (result.bought > 0) {
        showNotice(`PURCHASED ${result.bought} · ${producer.name.toUpperCase()}`);
        refresh();
      }
    },
    onAscend: () => {
      const gain = ascend(state);
      if (gain > 0) {
        persist();
        showNotice(`ASCENSION COMPLETE · +${gain} PC`);
        refresh();
      }
    },
    onTap: () => { tapCore(state); refresh(); },
    onSave: () => { persist(); showNotice("GAME SAVED"); },
    onExport: () => {
      try {
        const encoded = exportSave(state);
        navigator.clipboard.writeText(encoded)
          .then(() => showNotice("SAVE COPIED"))
          .catch(() => showNotice("CLIPBOARD ACCESS DENIED"));
      } catch {
        showNotice("SAVE EXPORT FAILED");
      }
    },
    onReset: () => {
      if (!confirm("Erase this Idler save? This cannot be undone.")) return;
      clearSave();
      location.reload();
    },
    onStateChanged: refresh
  });
}

function frame(now) {
  const elapsed = Math.max(0, Math.min(0.25, (now - previousFrame) / 1000));
  previousFrame = now;
  tick(state, elapsed);
  saveAccumulator += elapsed;

  if (now - lastRender >= 100) {
    refresh();
    lastRender = now;
  }
  if (saveAccumulator >= 5) {
    persist();
    saveAccumulator = 0;
  }
  requestAnimationFrame(frame);
}

bindUI(state, {
  onBuyProducer: () => {},
  onAscend: () => {},
  onTap: () => { tapCore(state); refresh(); },
  onSave: () => { persist(); showNotice("GAME SAVED"); },
  onExport: () => {},
  onReset: () => {},
  onStateChanged: refresh
});
refresh();
showOfflineSummary(loaded.offlineSeconds, loaded.offlineGain);
if (loaded.invalidSave) showNotice("SAVE COULD NOT BE READ · STARTED A NEW RUN");
window.addEventListener("pagehide", persist);
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "hidden") persist();
});
requestAnimationFrame(frame);
