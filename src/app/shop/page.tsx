'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';

interface Item {
  id: string;
  name: string;
  model_name: string;
  base_price: number;
  image_url: string;
  brands: { name: string } | null;
  rarities: { name_ru: string; color_hex: string };
}

export default function ShopPage() {
  const supabase = createClient();
  const router = useRouter();
  const [items, setItems] = useState<Item[]>([]);
  const [coins, setCoins] = useState(0);
  const [msg, setMsg] = useState<string | null>(null);

  const load = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return router.push('/login');

    const [{ data: w }, { data: cat }] = await Promise.all([
      supabase.from('wallets').select('coins').eq('user_id', user.id).single(),
      supabase.from('items_catalog').select('id, name, model_name, base_price, image_url, brands(name), rarities(name_ru, color_hex)'),
    ]);
    if (w) setCoins(w.coins);
    if (cat) setItems(cat as unknown as Item[]);
  };

  useEffect(() => { load(); }, []);

  const buy = async (catalogId: string) => {
    setMsg(null);
    const res = await fetch('/api/shop/purchase', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ catalogId }),
    });
    const data = await res.json();
    if (!res.ok) setMsg('Ошибка: ' + data.error);
    else {
      setMsg('Вещь куплена и добавлена в гардероб!');
      load();
    }
  };

  return (
    <div className="min-h-screen bg-[#FFFFFF] text-[#111111] p-6 max-w-6xl mx-auto">
      <header className="flex justify-between items-center border-b border-[#E5E5E5] pb-4 mb-6">
        <div className="flex gap-6 items-center">
          <span className="font-bold text-lg">STYLE RIVALS</span>
          <Link href="/shop" className="text-sm font-semibold underline">Магазин</Link>
          <Link href="/wardrobe" className="text-sm text-[#777777] hover:text-[#111111]">Гардероб</Link>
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

      {msg && <div className="mb-4 p-3 bg-[#F5F5F5] border border-[#E5E5E5] rounded text-sm">{msg}</div>}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
        {items.map((item) => (
          <div key={item.id} className="border border-[#E5E5E5] rounded-lg p-4 flex flex-col justify-between">
            <div>
              <img src={item.image_url} alt={item.name} className="w-full h-56 object-contain mb-4" />
              <div className="flex justify-between text-xs mb-1">
                <span className="text-[#777777]">{item.brands?.name}</span>
                <span style={{ color: item.rarities.color_hex }}>{item.rarities.name_ru}</span>
              </div>
              <h2 className="font-medium text-sm">{item.name}</h2>
              <p className="text-xs text-[#777777]">{item.model_name}</p>
            </div>
            <div className="mt-4 pt-3 border-t border-[#E5E5E5] flex justify-between items-center">
              <span className="font-bold text-sm">{item.base_price} COINS</span>
              <button
                onClick={() => buy(item.id)}
                className="px-4 py-1.5 bg-[#222222] text-white text-xs rounded hover:bg-[#111111]"
              >
                Купить
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
