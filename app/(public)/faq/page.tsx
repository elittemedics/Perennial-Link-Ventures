import type { Metadata } from 'next';
import Link from 'next/link';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { MessageCircle, ShieldCheck, Truck, Store, CreditCard, HelpCircle } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Frequently Asked Questions — Buying & Selling on Market PLV',
  description:
    'Answers about browsing products, contacting sellers, delivery, and selling on Market PLV.',
  alternates: { canonical: '/faq' },
  openGraph: {
    title: 'FAQ — Buying & Selling on Market PLV',
    description:
      'How to buy, how to sell, how to pay safely, delivery options, and more on Market PLV marketplace.',
    type: 'website',
    siteName: 'Market PLV',
  },
};

const FAQS = [
  {
    q: 'Is Market PLV an online store or a marketplace?',
    a: 'Market PLV is an online marketplace. Independent sellers list products and buyers contact them directly to discuss a purchase and arrange payment.',
  },
  {
    q: 'How do I buy a product on Market PLV?',
    a: 'Choose a product and contact the seller using the phone, WhatsApp, or message options on their listing. Agree on payment and delivery or pickup details directly with them.',
  },
  {
    q: 'How do I pay for a product?',
    a: 'Contact the seller and agree on a payment method directly. Market PLV does not collect or process buyer payments.',
  },
  {
    q: 'Can I pay a vendor outside Market PLV?',
    a: 'Market PLV does not collect payments. Confirm product details and payment arrangements directly with the seller.',
  },
  {
    q: 'Is it safe to buy on Market PLV?',
    a: 'Review product details, delivery terms, seller profiles, and customer reviews before arranging payment directly with a seller.',
  },
  {
    q: 'Can seller accounts also buy products?',
    a: 'Yes. Seller accounts can browse products and contact other sellers. Switch to buyer mode in the account menu to hide seller dashboard controls while browsing.',
  },
  {
    q: 'How do I sell my products on Market PLV?',
    a: 'Register a seller account, create your business profile, and add products. Buyers can reach you using the contact details shown on your listings.',
  },
  {
    q: 'What delivery options are available?',
    a: 'Each listing shows whether delivery or pickup is available. Buyers and sellers agree directly on timing, method, and any delivery charge. See our Shipping Policy for more information.',
  },
  {
    q: 'Can I return an item and get a refund?',
    a: 'Contact the seller directly to discuss a cancellation, return, replacement, refund, or other purchase concern. Market PLV does not collect payments or issue purchase refunds.',
  },
  {
    q: 'Where is Market PLV located and how do I contact support?',
    a: 'Market PLV is operated by Perennial Link Ventures, based in Tuba/Weija, Greater Accra, Ghana. You can reach us by phone on 0594772823 or email info@market-plv.com. We serve buyers and sellers across Ghana and worldwide.',
  },
];

export default function FAQPage() {
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://market-plv.com';

  // FAQPage structured data — eligible for FAQ rich results in Google Search.
  const faqSchema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: FAQS.map((f) => ({
      '@type': 'Question',
      name: f.q,
      acceptedAnswer: { '@type': 'Answer', text: f.a },
    })),
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
      />

      <div className="bg-slate-50 min-h-screen">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12 sm:py-16">
          {/* Header */}
          <div className="text-center mb-10">
            <Badge variant="info" className="mb-3">Help Center</Badge>
            <h1 className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tight">
              Frequently Asked Questions
            </h1>
            <p className="mt-3 text-slate-500 text-sm sm:text-base max-w-2xl mx-auto">
              Learn how buyers and sellers connect directly through Market PLV.
            </p>
          </div>

          {/* Quick category chips */}
          <div className="flex flex-wrap justify-center gap-2 mb-10">
            {[
              { icon: Store, label: 'How to Buy' },
              { icon: CreditCard, label: 'Buying' },
              { icon: ShieldCheck, label: 'Safety' },
              { icon: Truck, label: 'Delivery' },
              { icon: HelpCircle, label: 'Selling' },
            ].map(({ icon: Icon, label }) => (
              <span
                key={label}
                className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-600"
              >
                <Icon className="w-3.5 h-3.5 text-sea" /> {label}
              </span>
            ))}
          </div>

          {/* FAQ accordion (native <details>, no JS required) */}
          <div className="space-y-3">
            {FAQS.map((faq, i) => (
              <details key={i} className="group rounded-2xl border border-slate-200 bg-white shadow-sm open:shadow-md transition-all">
                <summary className="flex cursor-pointer items-center justify-between gap-4 px-5 py-4 text-sm sm:text-base font-bold text-slate-800 list-none [&::-webkit-details-marker]:hidden">
                  <span>{faq.q}</span>
                  <HelpCircle className="w-4 h-4 shrink-0 text-sea transition-transform group-open:rotate-180" />
                </summary>
                <div className="border-t border-slate-100 px-5 py-4">
                  <p className="text-sm text-slate-600 leading-relaxed whitespace-pre-line">{faq.a}</p>
                </div>
              </details>
            ))}
          </div>

          {/* Still need help */}
          <Card className="mt-12 p-8 text-center space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-brand-50 border border-brand-100 flex items-center justify-center mx-auto">
              <MessageCircle className="w-7 h-7 text-sea" />
            </div>
            <h2 className="text-2xl font-black text-slate-900">Still have questions?</h2>
            <p className="text-slate-500 text-sm max-w-md mx-auto">
              Our support team is happy to help you buy or sell on the marketplace. Reach out anytime.
            </p>
            <div className="flex flex-wrap justify-center gap-3 pt-2">
              <Link
                href="/about"
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-6 py-3 text-sm font-bold text-slate-700 hover:border-sea transition-colors"
              >
                Contact Us
              </Link>
            </div>
          </Card>
        </div>
      </div>
    </>
  );
}
