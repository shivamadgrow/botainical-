/**
 * Exact integer-paise monetary helpers so financial calculations never suffer
 * from IEEE-754 floating-point rounding drift.
 */
export function toPaise(amount: number | string | { toString(): string }): number {
  const str = typeof amount === "string" ? amount.trim() : amount.toString();
  const num = Number(str);
  if (!Number.isFinite(num)) {
    throw new Error(`Invalid monetary value: ${str}`);
  }
  return Math.round(num * 100);
}

export function fromPaise(paise: number): string {
  return (paise / 100).toFixed(2);
}

export function fromPaiseNumber(paise: number): number {
  return Math.round(paise) / 100;
}

export function computePercentOfPaise(
  amountPaise: number,
  pct: number | string | { toString(): string }
): number {
  const pctNum = Number(typeof pct === "string" ? pct : pct.toString());
  if (!Number.isFinite(pctNum) || pctNum < 0) {
    throw new Error(`Invalid percentage value: ${pct}`);
  }
  return Math.round((amountPaise * pctNum) / 100);
}
