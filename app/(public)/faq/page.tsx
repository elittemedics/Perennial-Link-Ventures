import type { Metadata } from 'next';
import Link from 'next/link';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { MessageCircle, ShieldCheck, Truck, Store, CreditCard, HelpCircle } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Frequently Asked Questions — Buying & Selling on Market PLV',
  description:
    'Answers about ordering, seller payouts, delivery, returns, and messaging businesses on Market PLV.',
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
    a: 'Market PLV is an online marketplace. Independent vendors list and fulfill their own products, while buyers place orders and pay through Market PLV checkout. Product questions can be sent to vendors using the message form on their business profile.',
  },
  {
    q: 'How do I buy a product on Market PLV?',
    a: 'Choose an available product, add it to your cart, enter delivery or pickup details, then pay online or choose cash on delivery or pickup. To ask a question before ordering, use the message form on the vendor\'s Market PLV business profile.',
  },
  {
    q: 'How are payments processed and settled?',
    a: 'Online card and supported Ghana Mobile Money payments are processed by our payment provider. After a confirmed online payment, Market PLV initiates a transfer of the vendor’s listed product amount to the bank account or mobile money destination they added. Online checkout totals include marketplace operating costs. Cash orders are paid to the vendor at delivery or pickup and do not include a Market PLV commission. Market PLV does not provide user wallets or user-to-user transfers.',
  },
  {
    q: 'Can I pay a vendor outside Market PLV?',
    a: 'Orders placed through Market PLV must be paid through the checkout shown on the order. Do not send payment to a vendor based on an external message claiming to represent Market PLV. Contact support through the website if you have a question about an order.',
  },
  {
    q: 'Is it safe to buy on Market PLV?',
    a: 'Review the product details, delivery terms, vendor profile, and customer reviews before ordering. Pay only through Market PLV checkout and keep order-related messages on the platform. Contact support if an order is late, incorrect, damaged, or otherwise disputed.',
  },
  {
    q: 'What amount will I pay at checkout?',
    a: 'The full total is shown before you place an order. Online payment totals include marketplace operating costs; cash-on-delivery or pickup orders use the vendor’s listed price. Any delivery charge is agreed with the vendor and is not included in checkout.',
  },
  {
    q: 'How do I sell my products on Market PLV?',
    a: 'Register as a seller and add a Ghana bank account or mobile money payout destination when prompted. Existing sellers can add one from the seller dashboard. No card number is accepted as a payout destination. Buyers can message you through your business profile.',
  },
  {
    q: 'What delivery options are available?',
    a: 'Each listing shows whether delivery or pickup is available. Buyers and vendors confirm timing, method, and any delivery charge through Market PLV messages; delivery charges are not part of checkout. Vendors are responsible for packing and dispatching orders. See our Shipping Policy for more information.',
  },
  {
    q: 'Can I return an item and get a refund?',
    a: 'Contact Market PLV support with your order number as soon as possible if you need to cancel, return an item, request a refund, or report a dispute. We review the order and vendor information and coordinate with the vendor. Approved refunds are sent through Paystack to the original payment method. See our Returns & Refunds Policy for the request process.',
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
              Learn how checkout, seller payouts, vendor messaging, delivery, and returns work on Market PLV.
            </p>
          </div>

          {/* Quick category chips */}
          <div className="flex flex-wrap justify-center gap-2 mb-10">
            {[
              { icon: Store, label: 'How to Buy' },
              { icon: CreditCard, label: 'Payments' },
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
