import test from "node:test";
import assert from "node:assert/strict";
import { createInitialState, PRODUCER_DEFINITIONS } from "../docs/js/state.js";
import {
  tapCore, tick, getProductionRate, getProducerCost, getProducerBulkCost,
  buyProducer, calculateAscensionGain, ascend, applyOfflineProgress
} from "../docs/js/simulation.js";

test("core tap grants one energy and updates lifetime counters", () => {
  const state = createInitialState();
  tapCore(state);
  assert.equal(state.energy, 1);
  assert.equal(state.totalEnergy, 1);
  assert.equal(state.totalTaps, 1);
});

test("producer purchases spend the geometric-series cost", () => {
  const state = createInitialState();
  const worker = PRODUCER_DEFINITIONS[0];
  state.energy = 1_000;
  const result = buyProducer(state, worker, 10);
  assert.equal(result.bought, 10);
  assert.equal(result.spent, getProducerBulkCost(worker, 0, 10));
  assert.equal(state.producers.worker.count, 10);
  assert.equal(state.energy, 1_000 - result.spent);
});

test("producer cost scales by 15 percent per owned unit", () => {
  const worker = PRODUCER_DEFINITIONS[0];
  assert.equal(getProducerCost(worker, 0), 10);
  assert.equal(getProducerCost(worker, 1), 11);
});

test("production tick uses elapsed seconds and clamps long frames", () => {
  const state = createInitialState();
  state.producers.worker.count = 10;
  assert.equal(getProductionRate(state), 10);
  tick(state, 0.1);
  assert.equal(state.energy, 1);
  tick(state, 5);
  assert.equal(state.energy, 3.5);
});

test("ascension staircase starts at five million energy", () => {
  assert.equal(calculateAscensionGain(4_999_999), 0);
  assert.equal(calculateAscensionGain(5_000_000), 1);
  assert.equal(calculateAscensionGain(20_000_000), 2);
});

test("ascension resets run producers but retains prestige currency", () => {
  const state = createInitialState();
  state.energy = 5_000_000;
  state.prestigeCurrency = 3;
  state.producers.worker.count = 25;
  assert.equal(ascend(state), 1);
  assert.equal(state.energy, 0);
  assert.equal(state.producers.worker.count, 0);
  assert.equal(state.prestigeCurrency, 4);
  assert.equal(state.ascensions, 1);
});

test("offline production is capped at twelve hours", () => {
  const state = createInitialState();
  state.producers.worker.count = 2;
  const gain = applyOfflineProgress(state, 50_000);
  assert.equal(gain, 86_400);
  assert.equal(state.energy, 86_400);
});

test("max affordable purchase never spends beyond the balance", () => {
  const state = createInitialState();
  const worker = PRODUCER_DEFINITIONS[0];
  state.energy = 100;
  const result = buyProducer(state, worker, -1);
  assert.ok(result.bought > 0);
  assert.ok(result.spent <= 100);
  assert.ok(state.energy >= 0);
});

test("MAX respects floored single-unit costs at fractional price boundaries", () => {
  const state = createInitialState();
  const worker = PRODUCER_DEFINITIONS[0];
  state.producers.worker.count = 1;
  state.energy = 11; // next theoretical price is 11.5, displayed/purchased price floors to 11
  const result = buyProducer(state, worker, -1);
  assert.equal(result.bought, 1);
  assert.equal(result.spent, 11);
});
