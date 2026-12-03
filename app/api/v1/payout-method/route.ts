import { NextRequest, NextResponse } from 'next/server';
import db from '@/lib/db';
import { getSessionUser } from '@/lib/auth/better-auth';

export async function GET(req: NextRequest) {
  const type = req.nextUrl.searchParams.get('type') === 'bank' ? 'ghipss' : 'mobile_money';
  if (!process.env.PAYSTACK_SECRET_KEY) return NextResponse.json({ success: false, error: 'Payout setup is temporarily unavailable.' }, { status: 503 });
  const response = await fetch(`https://api.paystack.co/bank?currency=GHS&type=${type}`, { headers: { Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}` }, cache: 'no-store' });
  const payload = await response.json();
  if (!response.ok || !payload.status) return NextResponse.json({ success: false, error: 'Could not load payout providers.' }, { status: 502 });
  return NextResponse.json({ success: true, providers: (payload.data || []).map((row: { name?: string; code?: string }) => ({ name: row.name, code: row.code })) }, { headers: { 'Cache-Control': 'private, max-age=3600' } });
}

export async function POST(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ success: false, error: 'Sign in to add a payout method.' }, { status: 401 });
  if (user.role !== 'BUSINESS_OWNER') return NextResponse.json({ success: false, error: 'Only seller accounts can add payout methods.' }, { status: 403 });
  const secret = process.env.PAYSTACK_SECRET_KEY;
  if (!secret) return NextResponse.json({ success: false, error: 'Payout setup is temporarily unavailable.' }, { status: 503 });
  try {
    const body = await req.json();
    const method = body.method === 'bank' ? 'bank' : body.method === 'mobile_money' ? 'mobile_money' : null;
    const name = String(body.name || '').trim();
    const accountNumber = String(body.accountNumber || '').replace(/\s+/g, '');
    const bankCode = String(body.providerCode || '');
    if (!method || name.length < 2 || accountNumber.length < 6 || accountNumber.length > 30 || !bankCode) return NextResponse.json({ success: false, error: 'Enter a valid account name, account or mobile number, and provider.' }, { status: 400 });
    const type = method === 'bank' ? 'ghipss' : 'mobile_money';
    const availableResponse = await fetch(`https://api.paystack.co/bank?currency=GHS&type=${type}`, { headers: { Authorization: `Bearer ${secret}` }, cache: 'no-store' });
    const available = await availableResponse.json();
    if (!availableResponse.ok || !available.status || !available.data?.some((provider: { code?: string }) => String(provider.code) === bankCode)) return NextResponse.json({ success: false, error: 'Choose a provider from the available list.' }, { status: 400 });
    const response = await fetch('https://api.paystack.co/transferrecipient', {
      method: 'POST', headers: { Authorization: `Bearer ${secret}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ type, name, account_number: accountNumber, bank_code: bankCode, currency: 'GHS' }),
    });
    const result = await response.json();
    if (!response.ok || !result.status || !result.data?.recipient_code) return NextResponse.json({ success: false, error: String(result.message || 'Could not verify this payout destination.').slice(0, 300) }, { status: 422 });
    await db.user.update({ where: { id: user.id }, data: {
      payoutMethod: method, payoutProvider: bankCode, payoutRecipientCode: result.data.recipient_code,
      payoutAccountName: name, payoutAccountLast4: accountNumber.slice(-4), payoutBankName: String(result.data.details?.bank_name || result.data.details?.bank_code || '').slice(0, 100),
    } });
    return NextResponse.json({ success: true, message: 'Payout method saved.' });
  } catch {
    return NextResponse.json({ success: false, error: 'Could not save the payout method. Please try again.' }, { status: 400 });
  }
}
