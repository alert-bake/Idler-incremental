import { PRODUCER_DEFINITIONS } from "./state.js";

export const COST_GROWTH = 1.15;
export const ASCENSION_THRESHOLD = 5_000_000;
export const ASCENSION_STEP_ENERGY = 15_000_000;
export const MAX_OFFLINE_SECONDS = 43_200;
export const MAX_TICK_SECONDS = 0.25;

export function getProductionRate(state) {
  return PRODUCER_DEFINITIONS.reduce((total, producer) => {
    const count = state.producers[producer.id]?.count ?? 0;
    return total + count * producer.baseCps;
  }, 0);
}

export function getProducerCost(producer, owned) {
  return Math.max(1, Math.floor(producer.baseCost * Math.pow(COST_GROWTH, owned)));
}

export function getProducerBulkCost(producer, owned, amount) {
  if (!Number.isInteger(amount) || amount <= 0) return 0;
  const firstCost = producer.baseCost * Math.pow(COST_GROWTH, owned);
  const total = firstCost * (Math.pow(COST_GROWTH, amount) - 1) / (COST_GROWTH - 1);
  return Math.max(1, Math.floor(total));
}

export function getMaxAffordable(state, producer) {
  const owned = state.producers[producer.id]?.count ?? 0;
  const balance = state.energy;
  if (getProducerBulkCost(producer, owned, 1) > balance) return 0;

  // Binary search against the exact bulk-cost function so floor rounding
  // cannot make MAX disagree with a normal 1x purchase.
  let low = 1;
  let high = 2;
  while (high < 100_000 && getProducerBulkCost(producer, owned, high) <= balance) {
    low = high;
    high = Math.min(100_000, high * 2);
  }
  if (getProducerBulkCost(producer, owned, high) <= balance) return high;

  while (low + 1 < high) {
    const middle = Math.floor((low + high) / 2);
    if (getProducerBulkCost(producer, owned, middle) <= balance) low = middle;
    else high = middle;
  }
  return low;
}

export function buyProducer(state, producer, requestedAmount = 1) {
  const owned = state.producers[producer.id]?.count ?? 0;
  const amount = requestedAmount === -1
    ? getMaxAffordable(state, producer)
    : Math.max(0, Math.floor(requestedAmount));
  if (amount <= 0) return { bought: 0, spent: 0 };

  const cost = getProducerBulkCost(producer, owned, amount);
  if (!Number.isFinite(cost) || cost > state.energy) return { bought: 0, spent: 0 };

  state.energy -= cost;
  state.producers[producer.id].count += amount;
  return { bought: amount, spent: cost };
}

export function tapCore(state) {
  state.energy += 1;
  state.totalEnergy += 1;
  state.totalTaps += 1;
}

export function tick(state, elapsedSeconds) {
  const seconds = Math.max(0, Math.min(MAX_TICK_SECONDS, Number(elapsedSeconds) || 0));
  if (seconds === 0) return 0;
  const produced = getProductionRate(state) * seconds;
  state.energy += produced;
  state.totalEnergy += produced;
  state.playtimeSeconds += seconds;
  for (const producer of PRODUCER_DEFINITIONS) {
    const count = state.producers[producer.id]?.count ?? 0;
    state.producers[producer.id].totalProduced += count * producer.baseCps * seconds;
  }
  return produced;
}

export function calculateAscensionGain(energy) {
  if (!Number.isFinite(energy) || energy < ASCENSION_THRESHOLD) return 0;
  return 1 + Math.floor((energy - ASCENSION_THRESHOLD) / ASCENSION_STEP_ENERGY);
}

export function canAscend(state) {
  return calculateAscensionGain(state.energy) > 0;
}

export function ascend(state) {
  const gain = calculateAscensionGain(state.energy);
  if (gain <= 0) return 0;

  state.prestigeCurrency += gain;
  state.bestPrestigeGain = Math.max(state.bestPrestigeGain, gain);
  state.ascensions += 1;
  state.energy = 0;

  for (const producer of PRODUCER_DEFINITIONS) {
    state.producers[producer.id] = { count: 0, totalProduced: 0 };
  }
  return gain;
}

export function applyOfflineProgress(state, elapsedSeconds) {
  const seconds = Math.max(0, Math.min(MAX_OFFLINE_SECONDS, Number(elapsedSeconds) || 0));
  if (seconds < 1) return 0;
  const produced = getProductionRate(state) * seconds;
  state.energy += produced;
  state.totalEnergy += produced;
  state.playtimeSeconds += seconds;
  for (const producer of PRODUCER_DEFINITIONS) {
    const count = state.producers[producer.id]?.count ?? 0;
    state.producers[producer.id].totalProduced += count * producer.baseCps * seconds;
  }
  return produced;
}
