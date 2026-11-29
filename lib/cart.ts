export type CartEntry = { productId: string; quantity: number };
const CART_KEY = 'plv-market-cart';

export function readCart(): CartEntry[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = JSON.parse(localStorage.getItem(CART_KEY) || '[]');
    if (!Array.isArray(raw)) return [];
    return raw.filter((item) => typeof item.productId === 'string' && Number.isInteger(item.quantity) && item.quantity > 0);
  } catch { return []; }
}

export function writeCart(cart: CartEntry[]) {
  localStorage.setItem(CART_KEY, JSON.stringify(cart));
  window.dispatchEvent(new Event('plv-cart-change'));
}

export function addToCart(productId: string, quantity = 1) {
  const cart = readCart();
  const existing = cart.find((item) => item.productId === productId);
  if (existing) existing.quantity = Math.min(50, existing.quantity + quantity);
  else cart.push({ productId, quantity: Math.min(50, quantity) });
  writeCart(cart);
}
