import { PRODUCER_DEFINITIONS } from "./state.js";
import {
  ASCENSION_THRESHOLD, calculateAscensionGain, canAscend,
  getMaxAffordable, getProducerCost, getProducerBulkCost, getProductionRate
} from "./simulation.js";
import { formatNumber, formatTime } from "./format.js";

const $ = (id) => document.getElementById(id);
let activeTab = "main";
let noticeTimer = 0;

export function showNotice(message) {
  const notice = $("notice");
  notice.textContent = message;
  notice.hidden = false;
  clearTimeout(noticeTimer);
  noticeTimer = setTimeout(() => { notice.hidden = true; }, 2600);
}

function setTab(tab) {
  activeTab = tab;
  document.querySelectorAll("[data-tab-panel]").forEach(panel => {
    panel.hidden = panel.dataset.tabPanel !== tab;
  });
  document.querySelectorAll("[data-tab]").forEach(button => {
    const selected = button.dataset.tab === tab;
    button.classList.toggle("selected", selected);
    button.setAttribute("aria-selected", String(selected));
  });
}

function renderProducers(state, onBuy, buyAmount) {
  const container = $("producer-list");

  for (const producer of PRODUCER_DEFINITIONS) {
    const owned = state.producers[producer.id].count;
    const cost = getProducerCost(producer, owned);
    const totalCps = owned * producer.baseCps;
    const maxAmount = getMaxAffordable(state, producer);
    const amount = buyAmount === -1 ? maxAmount : buyAmount;
    const displayCost = amount > 0 ? getProducerBulkCost(producer, owned, amount) : cost;
    const affordable = amount > 0 && state.energy >= displayCost;

    let row = container.querySelector(`[data-producer-row="${producer.id}"]`);
    if (!row) {
      row = document.createElement("article");
      row.className = "producer-row";
      row.dataset.producerRow = producer.id;

      const details = document.createElement("div");
      details.className = "producer-details";
      const name = document.createElement("div");
      name.className = "producer-name";
      const description = document.createElement("div");
      description.className = "producer-description";
      const stats = document.createElement("div");
      stats.className = "producer-stats";
      details.append(name, description, stats);

      const buy = document.createElement("button");
      buy.className = "buy-button";
      buy.dataset.buyId = producer.id;
      row.append(details, buy);
      container.append(row);
    }

    row.querySelector(".producer-name").textContent = producer.name;
    row.querySelector(".producer-description").textContent = producer.description;
    row.querySelector(".producer-stats").textContent =
      `OWNED ${formatNumber(owned)}  ·  EACH ${formatNumber(producer.baseCps)}/s  ·  TOTAL ${formatNumber(totalCps)}/s`;

    const buy = row.querySelector(".buy-button");
    buy.disabled = !affordable;
    const amountLabel = buyAmount === -1 ? "MAX" : `×${buyAmount}`;
    buy.textContent = `${amountLabel} · ${formatNumber(displayCost)} E`;
  }

  container.onclick = event => {
    const button = event.target.closest("[data-buy-id]");
    if (!button) return;
    const producer = PRODUCER_DEFINITIONS.find(item => item.id === button.dataset.buyId);
    if (producer) onBuy(producer);
  };
}

function renderPrestige(state, onAscend) {
  const gain = calculateAscensionGain(state.energy);
  $("ascension-gain").textContent = formatNumber(gain);
  $("ascension-threshold").textContent = formatNumber(ASCENSION_THRESHOLD);
  $("ascension-status").textContent = canAscend(state)
    ? "ASCENSION AVAILABLE"
    : `${formatNumber(Math.max(0, ASCENSION_THRESHOLD - state.energy))} ENERGY REMAINING`;
  $("ascend-button").disabled = !canAscend(state);
  $("ascend-button").onclick = onAscend;
}

export function render(state, callbacks) {
  $("energy-value").textContent = formatNumber(state.energy);
  $("pc-value").textContent = formatNumber(state.prestigeCurrency);
  $("production-value").textContent = `${formatNumber(getProductionRate(state))} /s`;
  $("ascension-count").textContent = formatNumber(state.ascensions);
  $("playtime-value").textContent = formatTime(state.playtimeSeconds);
  $("total-energy-value").textContent = formatNumber(state.totalEnergy);
  $("tap-count-value").textContent = formatNumber(state.totalTaps);

  document.querySelectorAll("[data-buy-amount]").forEach(button => {
    const selected = Number(button.dataset.buyAmount) === state.settings.buyAmount;
    button.classList.toggle("selected", selected);
    button.setAttribute("aria-pressed", String(selected));
  });

  renderProducers(state, callbacks.onBuyProducer, state.settings.buyAmount);
  renderPrestige(state, callbacks.onAscend);
}

export function bindUI(state, callbacks) {
  document.querySelectorAll("[data-tab]").forEach(button => {
    button.addEventListener("click", () => setTab(button.dataset.tab));
  });
  document.querySelectorAll("[data-buy-amount]").forEach(button => {
    button.addEventListener("click", () => {
      state.settings.buyAmount = Number(button.dataset.buyAmount);
      callbacks.onStateChanged();
    });
  });
  $("core-tap").addEventListener("click", callbacks.onTap);
  $("save-button").addEventListener("click", callbacks.onSave);
  $("export-button").addEventListener("click", callbacks.onExport);
  $("reset-button").addEventListener("click", callbacks.onReset);
  setTab(activeTab);
}

export function showOfflineSummary(seconds, gain) {
  if (seconds < 15 || gain <= 0) return;
  showNotice(`OFFLINE: +${formatNumber(gain)} ENERGY · ${formatTime(seconds)}`);
}
