type OrderItemForSplit = {
  unitPrice: number;
  quantity: number;
  deliveryFee: number;
  platformFee?: number;
  product?: { business?: { paystackSubaccountCode: string | null } | null } | null;
};

export function expectedPaystackShares(items: OrderItemForSplit[]) {
  const expected = new Map<string, number>();
  let totalAmount = 0;
  for (const item of items) {
    const subaccount = item.product?.business?.paystackSubaccountCode;
    if (!subaccount) return null;
    const amount = Math.round(item.unitPrice * 100) * item.quantity + Math.round(item.deliveryFee * 100);
    expected.set(subaccount, (expected.get(subaccount) || 0) + amount);
    totalAmount += amount + Math.round((item.platformFee || 0) * 100);
  }
  return { sellers: expected, totalAmount };
}

export function paystackSplitMatches(items: OrderItemForSplit[], data: any) {
  const expected = expectedPaystackShares(items);
  const actualRows = data?.split?.shares?.subaccounts;
  if (!expected || !Array.isArray(actualRows) || actualRows.length !== expected.sellers.size) return false;

  const actual = new Map<string, number>();
  for (const row of actualRows) {
    const code = row?.subaccount_code || row?.subaccount;
    const amount = Number(row?.amount);
    if (typeof code !== 'string' || !Number.isInteger(amount) || actual.has(code)) return false;
    actual.set(code, amount);
  }

  const sellersMatch = [...expected.sellers].every(([code, amount]) => actual.get(code) === amount);
  return sellersMatch && Number(data?.amount) === expected.totalAmount;
}
