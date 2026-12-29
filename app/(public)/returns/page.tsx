import type { Metadata } from 'next';
import Link from 'next/link';
import { Card } from '@/components/ui/card';

export const metadata: Metadata = {
  title: 'Returns & Refunds Policy | Market PLV',
  description: 'Learn how to resolve a purchase directly with a seller you contacted through Market PLV.',
};

export default function ReturnsPolicyPage() {
  return <main className="min-h-screen bg-slate-50 px-4 py-12 sm:px-6 lg:px-8"><div className="mx-auto max-w-4xl space-y-6">
    <header className="rounded-3xl border border-slate-200 bg-white p-8 shadow-sm"><Link href="/" className="text-xs font-bold text-sea hover:underline">Market PLV</Link><h1 className="mt-4 text-3xl font-black text-slate-900">Purchase Resolution</h1><p className="mt-2 text-xs font-semibold text-slate-500">Perennial Link Ventures</p><p className="mt-4 text-sm leading-relaxed text-slate-600">Market PLV connects buyers with independent sellers. Buyers arrange purchases and payment directly with each seller.</p></header>
    <Card className="space-y-6 p-8 text-sm leading-relaxed text-slate-700">
      <section><h2 className="font-bold text-slate-900">Request help promptly</h2><p className="mt-2">If you need to cancel an order, return an item, or report non-delivery, damage, or an item that differs materially from its listing, contact Market PLV support with your order number and a short description of the issue. Include relevant photos or other details when available.</p></section>
      <section><h2 className="font-bold text-slate-900">Review and resolution</h2><p className="mt-2">We review the order and may contact the vendor and buyer for more information. A cancellation may be possible before dispatch. Return, replacement, or refund requests are reviewed based on the order details, the issue reported, and applicable consumer requirements. Keep communication about the order on Market PLV while it is being reviewed.</p></section>
      <section><h2 className="font-bold text-slate-900">Questions about a purchase</h2><p className="mt-2">Contact the seller directly to discuss a cancellation, return, replacement, or refund. Market PLV does not collect payments or issue refunds for purchases arranged directly between buyers and sellers.</p></section>
      <section><h2 className="font-bold text-slate-900">Contact support</h2><p className="mt-2">Send the order number and details through our <Link href="/about" className="text-sea underline">Contact Us</Link> page. For delivery or pickup details, see our <Link href="/shipping" className="text-sea underline">Shipping Policy</Link>.</p></section>
    </Card>
  </div></main>;
}
