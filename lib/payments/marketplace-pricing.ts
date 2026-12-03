export const MARKETPLACE_FEE_BPS = 500;

export function toMinorUnits(amount: number) {
  return Math.round(amount * 100);
}

export function getMarketplaceFeeMinor(baseAmountMinor: number) {
  return Math.round((baseAmountMinor * MARKETPLACE_FEE_BPS) / 10_000);
}

export function getCustomerPriceDetails(basePrice: number) {
  const baseAmountMinor = toMinorUnits(basePrice);
  const feeMinor = getMarketplaceFeeMinor(baseAmountMinor);
  return {
    baseAmount: baseAmountMinor / 100,
    fee: feeMinor / 100,
    total: (baseAmountMinor + feeMinor) / 100,
  };
}
