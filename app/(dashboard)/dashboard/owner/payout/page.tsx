'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';

type Provider = { name: string; code: string };
export default function PayoutSettingsPage() {
  const [method, setMethod] = useState<'mobile_money' | 'bank'>('mobile_money');
  const [providers, setProviders] = useState<Provider[]>([]);
  const [providerCode, setProviderCode] = useState('');
  const [name, setName] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [saved, setSaved] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => { fetch('/api/v1/auth/me', { cache: 'no-store' }).then((r) => r.json()).then((data) => { if (data.user?.name) setName(data.user.name); if (data.user?.phone) { const digits = String(data.user.phone).replace(/\D/g, ''); setAccountNumber(digits.startsWith('233') ? `0${digits.slice(3)}` : digits); } }).catch(() => undefined); }, []);
  useEffect(() => { fetch(`/api/v1/payout-method?type=${method === 'bank' ? 'bank' : 'mobile_money'}`).then((r) => r.json()).then((data) => { setProviders(data.providers || []); setProviderCode(''); }).catch(() => setError('Could not load payout providers.')); }, [method]);
  const submit = async (event: React.FormEvent) => {
    event.preventDefault(); setBusy(true); setError(''); setSaved('');
    try {
      const response = await fetch('/api/v1/payout-method', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ method, providerCode, name, accountNumber }) });
      const data = await response.json();
      if (!response.ok || !data.success) throw new Error(data.error || 'Could not save payout method.');
      setSaved('Payout method saved. Online order payouts will be sent here after payment confirmation.'); setAccountNumber('');
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Could not save payout method.'); }
    finally { setBusy(false); }
  };
  return <main className="mx-auto max-w-2xl space-y-5 px-4 py-10"><Link href="/dashboard/owner" className="text-sm font-bold text-sea">← Seller dashboard</Link><div><h1 className="text-3xl font-black">Payout method</h1><p className="mt-2 text-sm text-slate-600">Add a Ghana bank account or mobile money wallet for online order payouts. Card details cannot receive payouts.</p></div>{error && <p role="alert" className="rounded-xl bg-rose-50 p-3 text-sm text-rose-700">{error}</p>}{saved && <p role="status" className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800">{saved}</p>}<form onSubmit={submit} className="space-y-4 rounded-2xl border bg-white p-5"><label className="block text-sm font-bold">Payout type<select className="mt-1 w-full rounded-xl border p-3" value={method} onChange={(e) => setMethod(e.target.value as typeof method)}><option value="mobile_money">Mobile Money</option><option value="bank">Bank account</option></select></label><label className="block text-sm font-bold">Provider<select required className="mt-1 w-full rounded-xl border p-3" value={providerCode} onChange={(e) => setProviderCode(e.target.value)}><option value="">Select provider</option>{providers.map((item) => <option key={item.code} value={item.code}>{item.name}</option>)}</select></label><label className="block text-sm font-bold">Account holder name<input required minLength={2} className="mt-1 w-full rounded-xl border p-3" value={name} onChange={(e) => setName(e.target.value)} /></label><label className="block text-sm font-bold">{method === 'bank' ? 'Bank account number' : 'Mobile money number'}<input required inputMode="numeric" autoComplete="off" className="mt-1 w-full rounded-xl border p-3" value={accountNumber} onChange={(e) => setAccountNumber(e.target.value)} /></label><p className="text-xs text-slate-500">Your full account number is sent securely for recipient setup and is not stored by Market PLV.</p><button disabled={busy || !providers.length} className="rounded-xl bg-sea px-5 py-3 text-sm font-bold text-white disabled:opacity-50">{busy ? 'Saving…' : 'Save payout method'}</button></form></main>;
}
