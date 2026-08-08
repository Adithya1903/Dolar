export function formatUsd(amount: number, opts?: { decimals?: number; signed?: boolean }) {
  const decimals = opts?.decimals ?? 2;
  const abs = Math.abs(amount);
  const formatted = abs.toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
  const sign = amount < 0 ? '-' : opts?.signed ? '+' : '';
  return `${sign}$${formatted}`;
}

export function formatArs(amount: number) {
  return `ARS ${Math.round(amount).toLocaleString('en-US')}`;
}

export function splitDollars(amount: number, decimals = 2) {
  const safe = Math.max(0, amount);
  const fixed = safe.toFixed(decimals);
  const [whole, frac] = fixed.split('.');
  const wholeWithCommas = Number(whole).toLocaleString('en-US');
  return { whole: wholeWithCommas, frac: frac ?? '' };
}
