import type { Metadata } from 'next';
import Link from 'next/link';
import { FileText, Mail, Phone, MapPin, ArrowLeft } from 'lucide-react';
import { Card } from '@/components/ui/card';

export const metadata: Metadata = {
  title: 'Terms of Service | Perennial Link Ventures',
  description: 'Terms of Service for Perennial Link Ventures business directory and marketplace.',
};

export default function TermsPage() {
  return (
    <div className="min-h-screen bg-slate-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto space-y-8">
        
        {/* Header banner */}
        <div className="bg-white rounded-3xl p-8 sm:p-10 border border-slate-200 shadow-sm space-y-4">
          <Link href="/" className="inline-flex items-center gap-1.5 text-xs font-bold text-sea hover:underline">
            <ArrowLeft className="w-4 h-4" /> Back to Home
          </Link>
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-brand-50 border border-brand-100 flex items-center justify-center text-sea shrink-0">
              <FileText className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-3xl font-black text-slate-900 tracking-tight">Terms of Service</h1>
              <p className="text-xs text-slate-500 font-semibold mt-0.5">Perennial Link Ventures · Last Updated: December 3, 2026</p>
            </div>
          </div>
          <p className="text-sm text-slate-600 leading-relaxed pt-2 border-t border-slate-100">
              Welcome to Perennial Link Ventures. These terms describe how our marketplace, orders, payment processing, messaging, delivery, and support work.
          </p>
        </div>

        {/* Content */}
        <Card className="p-8 sm:p-10 space-y-8 text-slate-700 text-sm leading-relaxed border-slate-200">
          
          <section className="space-y-3">
            <h2 className="text-lg font-bold text-slate-900 border-b border-slate-100 pb-2">1. Using Perennial Link Ventures</h2>
            <p>
              You may use this directory and marketplace only for lawful business discovery, promotion, product listing, and communication. You must provide accurate, truthful information and must not impersonate any person or business.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-bold text-slate-900 border-b border-slate-100 pb-2">2. Product Postings and Business Listings</h2>
            <p>
              Vendors are responsible for accurate product descriptions, prices, stock, payout details, and delivery information, and for fulfilling accepted orders. Market PLV may review, suspend, or remove listings that are misleading, fraudulent, abusive, unlawful, or infringe intellectual property rights. Sellers must add a supported bank or mobile money payout destination before accepting online payments.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-bold text-slate-900 border-b border-slate-100 pb-2">3. Orders, Payments &amp; Settlement</h2>
            <p>
              Buyers place orders through Market PLV checkout. Paystack processes online payments; after a confirmed payment, Market PLV initiates a transfer of the vendor&apos;s listed product amount to their saved bank or mobile money destination. Transfer timing depends on available settlement funds and payment provider processing. Online checkout totals include marketplace operating costs. Cash orders are paid to the vendor at delivery or pickup and do not include a Market PLV commission. Market PLV does not provide user wallets or user-to-user transfers. Delivery timing, method, and any delivery charge are arranged between the buyer and vendor through Market PLV messages and are not included in checkout.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-bold text-slate-900 border-b border-slate-100 pb-2">4. Messaging &amp; Order Issues</h2>
            <p>
              Buyers and vendors can communicate through Market PLV&apos;s messaging and inquiry features. Keep order questions and payment arrangements on the platform. Contact Market PLV support with your order number to report non-delivery, an incorrect or damaged item, a cancellation request, or another dispute. We review reports and may coordinate with the vendor. Where a refund is approved, it is returned through Paystack to the original payment method, subject to provider processing times. See our <Link href="/returns" className="text-sea underline">Returns &amp; Refunds Policy</Link> for details.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-bold text-slate-900 border-b border-slate-100 pb-2">5. Vendor Policies</h2>
            <p>
              Use of the marketplace is also subject to our <Link href="/acceptable-use" className="text-sea underline">Acceptable Use Policy</Link> and <Link href="/shipping" className="text-sea underline">Shipping Policy</Link>.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-bold text-slate-900 border-b border-slate-100 pb-2">6. Contact Information</h2>
            <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-1 text-xs font-medium">
              <p className="font-bold text-slate-900 mb-1">Perennial Link Ventures</p>
              <p className="flex items-center gap-2"><MapPin className="w-3.5 h-3.5 text-sea shrink-0" /> Tuba/Weija, Greater Accra, Ghana</p>
              <p className="flex items-center gap-2"><Mail className="w-3.5 h-3.5 text-sea shrink-0" /> Email: info@market-plv.com</p>
              <p className="flex items-center gap-2"><Phone className="w-3.5 h-3.5 text-sea shrink-0" /> Phone: 0594772823</p>
            </div>
          </section>

        </Card>
      </div>
    </div>
  );
}
