'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';

interface Instance {
  id: string;
  wear: number;
  items_catalog: {
    name: string;
    model_name: string;
    base_price: number;
    image_url: string;
    brands: { name: string } | null;
    rarities: { name_ru: string; color_hex: string };
  };
}

export default function WardrobePage() {
  const supabase = createClient();
  const router = useRouter();
  const [items, setItems] = useState<Instance[]>([]);
  const [coins, setCoins] = useState(0);

  useEffect(() => {
    const load = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return router.push('/login');

      const [{ data: w }, { data: inv }] = await Promise.all([
        supabase.from('wallets').select('coins').eq('user_id', user.id).single(),
        supabase
          .from('item_instances')
          .select('id, wear, items_catalog(name, model_name, base_price, image_url, brands(name), rarities(name_ru, color_hex))')
          .eq('owner_id', user.id),
      ]);
      if (w) setCoins(w.coins);
      if (inv) setItems(inv as unknown as Instance[]);
    };
    load();
  }, []);

  return (
    <div className="min-h-screen bg-[#FFFFFF] text-[#111111] p-6 max-w-6xl mx-auto">
            <header className="flex justify-between items-center border-b border-[#E5E5E5] pb-4 mb-6">
        <div className="flex gap-6 items-center">
          <span className="font-bold text-lg">STYLE RIVALS</span>
          <Link href="/shop" className="text-sm text-[#777777] hover:text-[#111111]">Магазин</Link>
          <Link href="/wardrobe" className="text-sm font-semibold underline">Гардероб</Link>
          <Link href="/outfit-builder" className="text-sm text-[#777777] hover:text-[#111111]">Конструктор</Link>
          <Link href="/battles" className="text-sm text-[#777777] hover:text-[#111111]">Батлы</Link>
          <Link href="/repair" className="text-sm text-[#777777] hover:text-[#111111]">Ремонт</Link>
          <Link href="/upgrade" className="text-sm text-[#777777] hover:text-[#111111]">Апгрейд</Link>
                    <Link href="/marketplace" className="text-sm text-[#777777] hover:text-[#111111]">Маркетплейс</Link>
          <Link href="/profile" className="text-sm text-[#777777] hover:text-[#111111]">Профиль</Link>
        </div>
        <div className="px-3 py-1 bg-[#F5F5F5] border border-[#E5E5E5] rounded text-sm font-medium">
          {coins} COINS
        </div>
      </header>

      <h1 className="text-xl font-bold mb-6">Мой гардероб ({items.length})</h1>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
        {items.map((inst) => (
          <div key={inst.id} className="border border-[#E5E5E5] rounded-lg p-4">
            <img src={inst.items_catalog.image_url} alt={inst.items_catalog.name} className="w-full h-56 object-contain mb-4" />
            <div className="flex justify-between text-xs mb-1">
              <span className="text-[#777777]">{inst.items_catalog.brands?.name}</span>
              <span style={{ color: inst.items_catalog.rarities.color_hex }}>{inst.items_catalog.rarities.name_ru}</span>
            </div>
            <h2 className="font-medium text-sm">{inst.items_catalog.name}</h2>
            <p className="text-xs text-[#777777] mt-2">Износ: {inst.wear}%</p>
          </div>
        ))}
      </div>
    </div>
  );
}
