'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { Navbar } from '@/components/Navbar';

interface WardrobeItem {
  id: string;
  wear: number;
  items_catalog: {
    name: string;
    style_tag: string;
    base_price: number;
    image_url: string;
  };
}

interface CanvasItem {
  instanceId: string;
  name: string;
  style_tag: string;
  image_url: string;
  price: number;
  x: number;
  y: number;
  scale: number;
  zIndex: number;
}

export default function OutfitBuilderPage() {
  const supabase = createClient();
  const router = useRouter();
  const canvasRef = useRef<HTMLDivElement>(null);

  const [wardrobe, setWardrobe] = useState<WardrobeItem[]>([]);
  const [canvasItems, setCanvasItems] = useState<CanvasItem[]>([]);
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [draggingIdx, setDraggingIdx] = useState<number | null>(null);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });

  const [outfitName, setOutfitName] = useState('Мой стиль #1');
  const [coins, setCoins] = useState(0);
  const [sp, setSp] = useState(0);
  const [isAdmin, setIsAdmin] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return router.push('/login');

      const [{ data: w }, { data: p }, { data: inv }] = await Promise.all([
        supabase.from('wallets').select('coins, style_points').eq('user_id', user.id).single(),
        supabase.from('user_profiles').select('role').eq('id', user.id).single(),
        supabase
          .from('item_instances')
          .select('id, wear, items_catalog(name, style_tag, base_price, image_url)')
          .eq('owner_id', user.id)
          .eq('status', 'available'),
      ]);

      if (w) {
        setCoins(w.coins);
        setSp(w.style_points);
      }
      if (p) setIsAdmin(p.role === 'admin');
      if (inv) setWardrobe(inv as unknown as WardrobeItem[]);
    };
    load();
  }, []);

  const addToCanvas = (item: WardrobeItem) => {
    if (canvasItems.some((c) => c.instanceId === item.id)) return;
    const nextItem: CanvasItem = {
      instanceId: item.id,
      name: item.items_catalog.name,
      style_tag: item.items_catalog.style_tag || 'Streetwear',
      image_url: item.items_catalog.image_url,
      price: Math.max(1, Math.round(item.items_catalog.base_price * (1 - Number(item.wear) / 100))),
      x: 110 + canvasItems.length * 25,
      y: 70 + canvasItems.length * 25,
      scale: 1,
      zIndex: canvasItems.length + 1,
    };
    setCanvasItems([...canvasItems, nextItem]);
    setSelectedIdx(canvasItems.length);
  };

  const handlePointerDown = (e: React.PointerEvent, idx: number) => {
    e.stopPropagation();
    setSelectedIdx(idx);
    setDraggingIdx(idx);
    const rect = canvasRef.current?.getBoundingClientRect();
    if (rect) {
      setDragOffset({
        x: e.clientX - rect.left - canvasItems[idx].x,
        y: e.clientY - rect.top - canvasItems[idx].y,
      });
    }
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (draggingIdx === null || !canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const newX = Math.max(0, Math.min(rect.width - 120, e.clientX - rect.left - dragOffset.x));
    const newY = Math.max(0, Math.min(rect.height - 120, e.clientY - rect.top - dragOffset.y));

    setCanvasItems((prev) =>
      prev.map((item, i) => (i === draggingIdx ? { ...item, x: Math.round(newX), y: Math.round(newY) } : item))
    );
  };

  const handlePointerUp = () => {
    setDraggingIdx(null);
  };

  const updateSelected = (updater: (item: CanvasItem) => CanvasItem) => {
    if (selectedIdx === null) return;
    setCanvasItems((prev) => prev.map((item, i) => (i === selectedIdx ? updater(item) : item)));
  };

  const removeSelected = () => {
    if (selectedIdx === null) return;
    setCanvasItems((prev) => prev.filter((_, i) => i !== selectedIdx));
    setSelectedIdx(null);
  };

  const totalValue = canvasItems.reduce((sum, item) => sum + item.price, 0);
  const detectedStyle = canvasItems[0]?.style_tag || 'Не определён';

  const saveOutfit = async () => {
    if (canvasItems.length === 0) return setMsg('Добавьте хотя бы одну вещь на холст');
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const { error } = await supabase.from('outfits').insert({
      user_id: user.id,
      name: outfitName,
      items_json: canvasItems,
      total_value: totalValue,
    });

    if (error) setMsg('Ошибка сохранения: ' + error.message);
    else setMsg(`Образ «${outfitName}» сохранён! Стиль: ${detectedStyle}, ценность: ${totalValue} COINS`);
  };

  return (
    <div className="min-h-screen bg-[#FFFFFF] text-[#111111] p-6 pb-20 max-w-6xl mx-auto">
      <Navbar coins={coins} sp={sp} isAdmin={isAdmin} />

      <div className="mb-4">
        <h1 className="text-2xl font-bold tracking-tight">Outfit Builder</h1>
        <p className="text-xs text-[#777777] mt-1">Перетаскивайте вещи мышкой по белому холсту, настраивайте размер и слои</p>
      </div>

      {msg && <div className="mb-4 p-3 bg-[#F5F5F5] border border-[#E5E5E5] rounded text-xs font-medium">{msg}</div>}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="border border-[#E5E5E5] rounded-lg p-4">
          <h2 className="font-bold text-sm mb-3">Гардероб ({wardrobe.length})</h2>
          <div className="space-y-2 max-h-[480px] overflow-y-auto">
            {wardrobe.map((item) => (
              <div
                key={item.id}
                onClick={() => addToCanvas(item)}
                className="flex items-center gap-3 p-2 border border-[#E5E5E5] rounded cursor-pointer hover:bg-[#F5F5F5]"
              >
                <img src={item.items_catalog.image_url} alt={item.items_catalog.name} className="w-12 h-12 object-contain bg-white" />
                <div>
                  <div className="text-xs font-semibold">{item.items_catalog.name}</div>
                  <div className="text-[11px] text-[#777777]">{item.items_catalog.style_tag} • + На холст</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="md:col-span-2 flex flex-col gap-3">
          <div className="flex flex-wrap gap-2 items-center justify-between border border-[#E5E5E5] p-3 rounded-lg">
            <input
              type="text"
              value={outfitName}
              onChange={(e) => setOutfitName(e.target.value)}
              className="border border-[#E5E5E5] rounded px-3 py-1.5 text-xs font-medium"
            />
            <div className="flex flex-wrap gap-1">
              <button onClick={() => updateSelected((it) => ({ ...it, scale: Math.min(2, Number((it.scale + 0.1).toFixed(1))) }))} className="px-2.5 py-1 border border-[#E5E5E5] rounded text-xs">Размер +</button>
              <button onClick={() => updateSelected((it) => ({ ...it, scale: Math.max(0.5, Number((it.scale - 0.1).toFixed(1))) }))} className="px-2.5 py-1 border border-[#E5E5E5] rounded text-xs">Размер −</button>
              <button onClick={() => updateSelected((it) => ({ ...it, zIndex: it.zIndex + 1 }))} className="px-2.5 py-1 border border-[#E5E5E5] rounded text-xs">Выше</button>
              <button onClick={() => updateSelected((it) => ({ ...it, zIndex: Math.max(1, it.zIndex - 1) }))} className="px-2.5 py-1 border border-[#E5E5E5] rounded text-xs">Ниже</button>
              <button onClick={removeSelected} className="px-2.5 py-1 border border-[#E5E5E5] rounded text-xs text-red-600">Убрать</button>
            </div>
            <button onClick={saveOutfit} className="px-4 py-1.5 bg-[#222222] text-white text-xs rounded hover:bg-[#111111]">
              Сохранить образ
            </button>
          </div>

          <div
            ref={canvasRef}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerLeave={handlePointerUp}
            className="relative w-full h-[440px] bg-[#FFFFFF] border border-[#E5E5E5] rounded-lg overflow-hidden touch-none"
          >
            {canvasItems.length === 0 && (
              <div className="absolute inset-0 flex items-center justify-center text-xs text-[#777777]">
                Нажмите на вещь слева, чтобы разместить её на холсте и перетаскивать мышкой
              </div>
            )}
            {canvasItems.map((item, idx) => (
              <img
                key={item.instanceId}
                src={item.image_url}
                alt={item.name}
                draggable={false}
                onPointerDown={(e) => handlePointerDown(e, idx)}
                style={{
                  left: `${item.x}px`,
                  top: `${item.y}px`,
                  zIndex: item.zIndex,
                  transform: `scale(${item.scale})`,
                }}
                className={`absolute w-36 h-36 object-contain cursor-grab active:cursor-grabbing select-none ${
                  selectedIdx === idx ? 'ring-1 ring-[#222222]' : ''
                }`}
              />
            ))}
          </div>

          <div className="flex justify-between text-xs text-[#777777] border border-[#E5E5E5] rounded-lg px-4 py-2.5">
            <span>Стиль образа: <strong className="text-[#111111]">{detectedStyle}</strong></span>
            <span>Вещей: <strong className="text-[#111111]">{canvasItems.length}</strong></span>
            <span>Стоимость образа: <strong className="text-[#111111]">{totalValue} COINS</strong></span>
          </div>
        </div>
      </div>
    </div>
  );
}
