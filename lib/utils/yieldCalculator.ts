export function projectYield(principal: number, apy: number, years = 1) {
  return principal * apy * years;
}

// Returns an array of {month, balance} datapoints for charting.
export function projectMonthly(principal: number, apy: number, months = 12) {
  const out: { month: number; balance: number }[] = [];
  for (let i = 0; i <= months; i++) {
    out.push({ month: i, balance: principal * (1 + apy * (i / 12)) });
  }
  return out;
}
