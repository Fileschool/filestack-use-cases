import { NextResponse, type NextRequest } from 'next/server';

import { sweepExpired } from '@/lib/sweep';

export const dynamic = 'force-dynamic';

/**
 * For a scheduler (Vercel Cron, a GitHub Action, crontab and curl). The board
 * also sweeps whenever it is loaded, so locally this route is optional.
 */
export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get('authorization') !== `Bearer ${secret}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  return NextResponse.json(await sweepExpired());
}
