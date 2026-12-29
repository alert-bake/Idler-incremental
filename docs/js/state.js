export const SAVE_VERSION = 2;

export const PRODUCER_DEFINITIONS = Object.freeze([
  { id: "worker", name: "Worker", baseCost: 10, baseCps: 1, description: "Creates energy by working somehow." },
  { id: "factory", name: "Factory", baseCost: 100, baseCps: 10, description: "Converts industrial activity into energy." },
  { id: "radium-mine", name: "Radium Mine", baseCost: 1_000, baseCps: 100, description: "Extracts high-grade radium." },
  { id: "strange-bank", name: "Strange Bank", baseCost: 5_000, baseCps: 500, description: "Collects interest on energy itself." },
  { id: "power-lab", name: "Power Lab", baseCost: 20_000, baseCps: 2_000, description: "Produces energy through controlled experiments." },
  { id: "ai-orb", name: "AI Orb", baseCost: 100_000, baseCps: 10_000, description: "A self-optimizing energy system." },
  { id: "dyson-sphere", name: "Dyson Sphere", baseCost: 1_000_000, baseCps: 10_000, description: "Star inside me teehee." }
]);

export function createInitialState() {
  return {
    version: SAVE_VERSION,
    energy: 0,
    prestigeCurrency: 0,
    bestPrestigeGain: 0,
    totalEnergy: 0,
    totalTaps: 0,
    playtimeSeconds: 0,
    ascensions: 0,
    producers: Object.fromEntries(PRODUCER_DEFINITIONS.map(p => [p.id, { count: 0, totalProduced: 0 }])),
    settings: { buyAmount: 1 },
    savedAt: Date.now()
  };
}

export function normalizeState(raw) {
  const fresh = createInitialState();
  if (!raw || typeof raw !== "object") return fresh;
  const numberOr = (value, fallback = 0) =>
    Number.isFinite(Number(value)) && Number(value) >= 0 ? Number(value) : fallback;

  fresh.energy = numberOr(raw.energy);
  fresh.prestigeCurrency = numberOr(raw.prestigeCurrency);
  fresh.bestPrestigeGain = numberOr(raw.bestPrestigeGain);
  fresh.totalEnergy = numberOr(raw.totalEnergy);
  fresh.totalTaps = numberOr(raw.totalTaps);
  fresh.playtimeSeconds = numberOr(raw.playtimeSeconds);
  fresh.ascensions = Math.floor(numberOr(raw.ascensions));
  fresh.savedAt = numberOr(raw.savedAt, Date.now());

  for (const definition of PRODUCER_DEFINITIONS) {
    const saved = raw.producers?.[definition.id];
    fresh.producers[definition.id] = {
      count: Math.floor(numberOr(saved?.count)),
      totalProduced: numberOr(saved?.totalProduced)
    };
  }

  const buyAmount = Number(raw.settings?.buyAmount);
  fresh.settings.buyAmount = [1, 10, 100, -1].includes(buyAmount) ? buyAmount : 1;
  return fresh;
}
