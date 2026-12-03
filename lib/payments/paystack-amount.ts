/**
 * Paystack may report the checkout amount before or after a merchant-enabled
 * customer fee pass-through. In either case, the transaction must net to the
 * exact amount initialized for this order.
 */
export function matchesPaystackOrderAmount(data: { amount?: unknown; fees?: unknown }, expectedMinor: number) {
  const chargedMinor = Number(data.amount);
  if (!Number.isSafeInteger(chargedMinor) || chargedMinor < expectedMinor) return false;
  if (chargedMinor === expectedMinor) return true;
  const feeMinor = Number(data.fees);
  return Number.isSafeInteger(feeMinor) && feeMinor > 0 && chargedMinor - feeMinor === expectedMinor;
}
