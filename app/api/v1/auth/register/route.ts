import { NextRequest, NextResponse } from 'next/server';
import db from '@/lib/db';
import { RegisterSchema } from '@/lib/validations';
import { hashPassword } from '@/lib/auth/argon2';
import { Role } from '@prisma/client';
import { isRateLimited } from '@/lib/rate-limit';

export async function POST(req: NextRequest) {
  try {
    if (isRateLimited(req, 'register', 5, 60 * 60 * 1000)) {
      return NextResponse.json({ success: false, error: 'Too many registration attempts. Please try again later.' }, { status: 429 });
    }
    const body = await req.json();
    const validated = RegisterSchema.parse(body);

    const existingUser = await db.user.findUnique({
      where: { email: validated.email.toLowerCase().trim() },
    });

    if (existingUser) {
      return NextResponse.json({ success: false, error: 'An account with this email already exists.' }, { status: 400 });
    }

    let payout: { method: string; provider: string; recipientCode: string; accountName: string; last4: string; bankName: string } | null = null;
    if (validated.role === 'BUSINESS_OWNER') {
      const secret = process.env.PAYSTACK_SECRET_KEY;
      const method = body.payoutMethod === 'bank' ? 'bank' : body.payoutMethod === 'mobile_money' ? 'mobile_money' : null;
      const provider = String(body.payoutProvider || '');
      const payoutAccount = String(body.payoutAccount || '').replace(/\s+/g, '');
      if (!secret || !method || !provider || payoutAccount.length < 8 || payoutAccount.length > 30) return NextResponse.json({ success: false, error: 'Add a valid Ghana bank or mobile money payout method to register as a seller.' }, { status: 400 });
      const paystackType = method === 'bank' ? 'ghipss' : 'mobile_money';
      const providersResponse = await fetch(`https://api.paystack.co/bank?currency=GHS&type=${paystackType}`, { headers: { Authorization: `Bearer ${secret}` }, cache: 'no-store' });
      const providers = await providersResponse.json();
      if (!providersResponse.ok || !providers.status || !providers.data?.some((item: { code?: string }) => String(item.code) === provider)) return NextResponse.json({ success: false, error: 'Choose a valid payout provider.' }, { status: 400 });
      const recipientResponse = await fetch('https://api.paystack.co/transferrecipient', { method: 'POST', headers: { Authorization: `Bearer ${secret}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ type: paystackType, name: validated.name, account_number: payoutAccount, bank_code: provider, currency: 'GHS' }) });
      const recipient = await recipientResponse.json();
      if (!recipientResponse.ok || !recipient.status || !recipient.data?.recipient_code) return NextResponse.json({ success: false, error: String(recipient.message || 'Could not verify that payout destination. Check the details and try again.').slice(0, 300) }, { status: 422 });
      payout = { method, provider, recipientCode: recipient.data.recipient_code, accountName: validated.name, last4: payoutAccount.slice(-4), bankName: String(recipient.data.details?.bank_name || provider).slice(0, 100) };
    }

    const passwordHash = await hashPassword(validated.password);

    const user = await db.user.create({
      data: {
        name: validated.name,
        email: validated.email.toLowerCase().trim(),
        phone: validated.phone,
        passwordHash,
        role: validated.role === 'BUSINESS_OWNER' ? Role.BUSINESS_OWNER : Role.VISITOR,
        ...(payout ? { payoutMethod: payout.method, payoutProvider: payout.provider, payoutRecipientCode: payout.recipientCode, payoutAccountName: payout.accountName, payoutAccountLast4: payout.last4, payoutBankName: payout.bankName } : {}),
      },
    });

    return NextResponse.json(
      {
        success: true,
        message: 'Account registered successfully.',
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('Register API Error:', error);
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : 'Registration failed.' },
      { status: 400 }
    );
  }
}
