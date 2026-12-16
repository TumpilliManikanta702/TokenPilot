const MICROS_PER_USD = 1_000_000;

export function toMicros(usd: number): number {
  if (!Number.isFinite(usd) || usd <= 0) return 0;
  return Math.round(usd * MICROS_PER_USD);
}

export function fromMicros(micros: number): number {
  if (!Number.isFinite(micros) || micros <= 0) return 0;
  return Number((micros / MICROS_PER_USD).toFixed(6));
}

export function roundUsd(usd: number, decimals = 2): number {
  if (!Number.isFinite(usd)) return 0;
  const factor = 10 ** decimals;
  return Math.round((usd + Number.EPSILON) * factor) / factor;
}

export function clampNonNegative(value: number): number {
  if (!Number.isFinite(value) || value < 0) return 0;
  return value;
}

export function computeTokenCostMicros(
  requests: number,
  tokensPerRequest: number,
  pricePerMillionUsd: number,
): number {
  if (requests <= 0 || tokensPerRequest <= 0 || pricePerMillionUsd <= 0) {
    return 0;
  }
  const usd = (requests * tokensPerRequest * pricePerMillionUsd) / 1_000_000;
  return Math.max(0, Math.round(usd * MICROS_PER_USD));
}
