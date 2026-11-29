'use client';

import { useState } from 'react';
import { ShoppingCart, Check } from 'lucide-react';
import { addToCart } from '@/lib/cart';

export default function AddToCartButton({ productId, className = '' }: { productId: string; className?: string }) {
  const [added, setAdded] = useState(false);
  return <button type="button" onClick={(event) => { event.stopPropagation(); addToCart(productId); setAdded(true); window.setTimeout(() => setAdded(false), 1800); }} className={`inline-flex items-center justify-center gap-2 rounded-xl bg-amber-400 px-4 py-3 text-sm font-extrabold text-slate-950 transition hover:bg-amber-300 ${className}`}>
    {added ? <><Check className="h-4 w-4" /> Added to cart</> : <><ShoppingCart className="h-4 w-4" /> Add to cart</>}
  </button>;
}
