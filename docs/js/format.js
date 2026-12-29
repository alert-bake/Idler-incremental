const SUFFIXES = ["", "K", "M", "B", "T", "Qa", "Qi", "Sx", "Sp", "Oc", "No", "Dc"];

export function formatNumber(value) {
  if (!Number.isFinite(value)) return "∞";
  if (value === 0) return "0";
  if (Math.abs(value) < 1) return value.toFixed(2).replace(/0+$/, "").replace(/\.$/, "");
  if (Math.abs(value) < 1_000) return Math.floor(value).toLocaleString("en-US");
  const exponent = Math.floor(Math.log10(Math.abs(value)) / 3);
  if (exponent < SUFFIXES.length) {
    const scaled = value / Math.pow(1_000, exponent);
    return `${scaled.toFixed(2)} ${SUFFIXES[exponent]}`.trim();
  }
  return value.toExponential(2).replace("e+", "e");
}

export function formatTime(seconds) {
  const total = Math.max(0, Math.floor(Number(seconds) || 0));
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const secs = total % 60;
  return [hours, minutes, secs].map(part => String(part).padStart(2, "0")).join(":");
}
