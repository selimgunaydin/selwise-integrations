import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { destroySession } from '@/lib/store/auth';
import { CART_COOKIE } from '@/lib/store/cart';

export async function POST() {
  await destroySession();
  // The basket stays with the account; this browser starts a fresh anonymous one.
  (await cookies()).delete(CART_COOKIE);
  return NextResponse.json({ ok: true });
}
