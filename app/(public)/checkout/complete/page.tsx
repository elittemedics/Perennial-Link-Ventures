'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { writeCart } from '@/lib/cart';

export default function CheckoutCompletePage() {
  const router = useRouter();
  const [message, setMessage] = useState('Confirming your payment securely…');
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    const reference = new URLSearchParams(window.location.search).get('reference');
    if (!reference) { setMessage('No payment reference was provided.'); return; }
    fetch(`/api/v1/orders/verify?reference=${encodeURIComponent(reference)}`, { method: 'POST' }).then(async (response) => {
      const data = await response.json();
      if (!response.ok || !data.success) throw new Error(data.error || 'Payment is still pending.');
      writeCart([]);
      router.replace(`/account/orders?placed=${encodeURIComponent(data.orderNumber || '')}`);
    }).catch((error) => { setMessage(error instanceof Error ? error.message : 'Payment is still pending.'); setRetry((value) => value + 1); });
  }, [router]);
  return <main className="mx-auto max-w-xl px-4 py-16 text-center"><h1 className="text-2xl font-black text-slate-900">Payment update</h1><p className="mt-3 text-sm text-slate-600">{message}</p>{retry > 0 && <div className="mt-5 flex justify-center gap-3"><button type="button" onClick={() => window.location.reload()} className="rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-bold text-white">Check again</button><Link href="/account/orders" className="rounded-xl border px-4 py-2.5 text-sm font-bold">View orders</Link></div>}</main>;
}
