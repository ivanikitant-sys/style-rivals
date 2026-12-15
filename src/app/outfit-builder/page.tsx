'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';

interface WardrobeItem {
  id: string;
  wear: number;
  items_catalog: {
    name: string;
    base_price: number;
    image_url: string;
  };
}

interface CanvasItem {
  instanceId: string;
  name: string;
  image_url: string;
  price: number;
  x: number;
  y: number;
  scale: number;
}

export default function OutfitBuilderPage() {
  const supabase = createClient();
  const router = useRouter();
  const [wardrobe, setWardrobe] = useState<WardrobeItem[]>([]);
  const [canvasItems, setCanvasItems] = useState<CanvasItem[]>([]);
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [outfitName, setOutfitName] = useState('Мой образ #1');
  const [coins, setCoins] = useState(0);
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return router.push('/login');

      const [{ data: w }, { data: inv }] = await Promise.all([
        supabase.from('wallets').select('coins').eq('user_id', user.id).single(),
        supabase
          .from('item_instances')
          .select('id, wear, items_catalog(name, base_price, image_url)')
          .eq('owner_id', user.id),
      ]);
      if (w) setCoins(w.coins);
      if (inv) setWardrobe(inv as unknown as WardrobeItem[]);
    };
    load();
  }, []);

  const addToCanvas = (item: WardrobeItem) => {
    if (canvasItems.some((c) => c.instanceId === item.id)) return;
    setCanvasItems([
      ...canvasItems,
      {
        instanceId: item.id,
        name: item.items_catalog.name,
        image_url: item.items_catalog.image_url,
        price: item.items_catalog.base_price,
        x: 120 + canvasItems.length * 30,
        y: 80 + canvasItems.length * 30,
        scale: 1,
      },
    ]);
    setSelectedIdx(canvasItems.length);
  };

  const moveItem = (dx: number, dy: number) => {
    if (selectedIdx === null) return;
    setCanvasItems((prev) =>
      prev.map((item, i) => (i === selectedIdx ? { ...item, x: item.x + dx, y: item.y + dy } : item))
    );
  };

  const resizeItem = (delta: number) => {
    if (selectedIdx === null) return;
    setCanvasItems((prev) =>
      prev.map((item, i) =>
        i === selectedIdx ? { ...item, scale: Math.max(0.5, Math.min(2, Number((item.scale + delta).toFixed(1)))) } : item
      )
    );
  };

  const saveOutfit = async () => {
    if (canvasItems.length === 0) return setMsg('Добавь хотя бы одну вещь на холст');
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const totalValue = canvasItems.reduce((sum, item) => sum + item.price, 0);
    const { error } = await supabase.from('outfits').insert({
      user_id: user.id,
      name: outfitName,
      items_json: canvasItems,
      total_value: totalValue,
    });

    if (error) setMsg('Ошибка сохранения: ' + error.message);
    else setMsg(`Образ «${outfitName}» сохранён! Стоимость образа: ${totalValue} COINS`);
  };

  return (
    <div className="min-h-screen bg-[#FFFFFF] text-[#111111] p-6 max-w-6xl mx-auto">
      <header className="flex justify-between items-center border-b border-[#E5E5E5] pb-4 mb-6">
        <div className="flex gap-6 items-center">
          <span className="font-bold text-lg">STYLE RIVALS</span>
          <Link href="/shop" className="text-sm text-[#777777] hover:text-[#111111]">Магазин</Link>
          <Link href="/wardrobe" className="text-sm text-[#777777] hover:text-[#111111]">Гардероб</Link>
          <Link href="/outfit-builder" className="text-sm font-semibold underline">Конструктор</Link>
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

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Левая колонка: вещи из гардероба */}
        <div className="border border-[#E5E5E5] rounded-lg p-4">
          <h2 className="font-bold text-sm mb-3">Вещи из гардероба</h2>
          <div className="space-y-2 max-h-[460px] overflow-y-auto">
            {wardrobe.map((item) => (
              <div
                key={item.id}
                onClick={() => addToCanvas(item)}
                className="flex items-center gap-3 p-2 border border-[#E5E5E5] rounded cursor-pointer hover:bg-[#F5F5F5]"
              >
                <img src={item.items_catalog.image_url} alt={item.items_catalog.name} className="w-12 h-12 object-contain" />
                <div>
                  <div className="text-xs font-medium">{item.items_catalog.name}</div>
                  <div className="text-[11px] text-[#777777]">+ Добавить на холст</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Правая колонка: белый холст */}
        <div className="md:col-span-2 flex flex-col gap-4">
          <div className="flex flex-wrap gap-2 items-center justify-between border border-[#E5E5E5] p-3 rounded-lg">
            <input
              type="text"
              value={outfitName}
              onChange={(e) => setOutfitName(e.target.value)}
              className="border border-[#E5E5E5] rounded px-3 py-1.5 text-sm"
            />
            <div className="flex gap-1">
              <button onClick={() => moveItem(0, -15)} className="px-2.5 py-1 border border-[#E5E5E5] rounded text-xs">↑</button>
              <button onClick={() => moveItem(0, 15)} className="px-2.5 py-1 border border-[#E5E5E5] rounded text-xs">↓</button>
              <button onClick={() => moveItem(-15, 0)} className="px-2.5 py-1 border border-[#E5E5E5] rounded text-xs">←</button>
              <button onClick={() => moveItem(15, 0)} className="px-2.5 py-1 border border-[#E5E5E5] rounded text-xs">→</button>
              <button onClick={() => resizeItem(0.1)} className="px-2.5 py-1 border border-[#E5E5E5] rounded text-xs">+</button>
              <button onClick={() => resizeItem(-0.1)} className="px-2.5 py-1 border border-[#E5E5E5] rounded text-xs">−</button>
              <button onClick={() => setCanvasItems([])} className="px-2.5 py-1 border border-[#E5E5E5] rounded text-xs text-red-600">Очистить</button>
            </div>
            <button onClick={saveOutfit} className="px-4 py-1.5 bg-[#222222] text-white text-xs rounded hover:bg-[#111111]">
              Сохранить образ
            </button>
          </div>

          <div className="relative w-full h-[440px] bg-[#FFFFFF] border border-[#E5E5E5] rounded-lg overflow-hidden">
            {canvasItems.length === 0 && (
              <div className="absolute inset-0 flex items-center justify-center text-xs text-[#777777]">
                Нажми на вещь слева, чтобы разместить её на белом холсте
              </div>
            )}
            {canvasItems.map((item, idx) => (
              <img
                key={item.instanceId}
                src={item.image_url}
                alt={item.name}
                onClick={() => setSelectedIdx(idx)}
                style={{
                  left: `${item.x}px`,
                  top: `${item.y}px`,
                  transform: `scale(${item.scale})`,
                }}
                className={`absolute w-36 h-36 object-contain cursor-pointer select-none ${
                  selectedIdx === idx ? 'ring-1 ring-[#222222]' : ''
                }`}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
