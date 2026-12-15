import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';

const actionSchema = z.discriminatedUnion('action', [
  z.object({ action: z.literal('list'), instanceId: z.string().uuid(), price: z.number().int().positive() }),
  z.object({ action: z.literal('cancel'), listingId: z.string().uuid() }),
  z.object({ action: z.literal('buy'), listingId: z.string().uuid() }),
]);

export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: 'Не авторизован' }, { status: 401 });

    const body = await request.json();
    const parsed = actionSchema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: 'Некорректные данные' }, { status: 400 });

    const payload = parsed.data;
    let rpcResult;

    if (payload.action === 'list') {
      rpcResult = await supabase.rpc('create_market_listing', {
        p_instance_id: payload.instanceId,
        p_price: payload.price,
        p_user_id: user.id,
      });
    } else if (payload.action === 'cancel') {
      rpcResult = await supabase.rpc('cancel_market_listing', {
        p_listing_id: payload.listingId,
        p_user_id: user.id,
      });
    } else {
      rpcResult = await supabase.rpc('buy_market_listing', {
        p_listing_id: payload.listingId,
        p_buyer_id: user.id,
      });
    }

    if (rpcResult.error) {
      return NextResponse.json({ error: rpcResult.error.message }, { status: 400 });
    }

    return NextResponse.json(rpcResult.data);
  } catch {
    return NextResponse.json({ error: 'Ошибка сервера' }, { status: 500 });
  }
}
