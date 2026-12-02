import { NextResponse } from 'next/server';
import { lookboards } from '@/lib/art/lookbook';

export const dynamic = 'force-dynamic';

/**
 * The lookbook boards (picture, size and the products on it) in the shape a Shop the Look strip
 * stores: a point is a fraction of the picture and names a product by group and colour. Read by
 * the account's setup, so the boards the account draws are the pictures this store serves.
 */
export function GET() {
  return NextResponse.json({ boards: lookboards() });
}
