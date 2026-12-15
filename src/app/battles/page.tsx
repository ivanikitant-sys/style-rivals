'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';

interface Outfit {
  id: string;
  name: string;
  total_value: number;
  items_json: { name: string; image_url: string }[];
}

interface BattleResult {
  is_win: boolean;
  player_score: number;
  bot_score: number;
  reward_coins: number;
  reward_sp: number;
}

export default function BattlesPage() {
  const supabase = createClient();
  const router = useRouter();
  const [outfits, setOutfits] = useState<Outfit[]>([]);
  const [selectedOutfitId, setSelectedOutfitId] = useState<string>('');
  const [coins, setCoins] = useState(0);
  const [sp, setSp] = useState(0);
  const [rating, setRating] = useState(1000);
  const [fighting, setFighting] = useState(false);
  const [result, setResult] = useState<BattleResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return router.push('/login');

    const [{ data: w }, { data: p }, { data: o }] = await Promise.all([
      supabase.from('wallets').select('coins, style_points').eq('user_id', user.id).single(),
      supabase.from('user_profiles').select('rating').eq('id', user.id).single(),
      supabase.from('outfits').select('*').eq('user_id', user.id).order('created_at', { ascending: false }),
    ]);

    if (w) {
      setCoins(w.coins);
      setSp(w.style_points);
    }
    if (p) setRating(p.rating);
    if (o && o.length > 0) {
      setOutfits(o as unknown as Outfit[]);
      if (!selectedOutfitId) setSelectedOutfitId(o[0].id);
    }
  };

  useEffect(() => { load(); }, []);

  const startBattle = async () => {
    if (!selectedOutfitId) return;
    setFighting(true);
    setResult(null);
    setError(null);

    try {
      const res = await fetch('/api/battles/play', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ outfitId: selectedOutfitId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setResult(data);
      await load();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Ошибка батла');
    } finally {
      setFighting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FFFFFF] text-[#111111] p-6 max-w-6xl mx-auto">
      <header className="flex justify-between items-center border-b border-[#E5E5E5] pb-4 mb-6">
        <div className="flex gap-6 items-center">
          <span className="font-bold text-lg">STYLE RIVALS</span>
          <Link href="/shop" className="text-sm text-[#777777] hover:text-[#111111]">Магазин</Link>
          <Link href="/wardrobe" className="text-sm text-[#777777] hover:text-[#111111]">Гардероб</Link>
          <Link href="/outfit-builder" className="text-sm text-[#777777] hover:text-[#111111]">Конструктор</Link>
          <Link href="/battles" className="text-sm font-semibold underline">Батлы</Link>
          <Link href="/repair" className="text-sm text-[#777777] hover:text-[#111111]">Ремонт</Link>
          <Link href="/upgrade" className="text-sm text-[#777777] hover:text-[#111111]">Апгрейд</Link>
                    <Link href="/marketplace" className="text-sm text-[#777777] hover:text-[#111111]">Маркетплейс</Link>
          <Link href="/profile" className="text-sm text-[#777777] hover:text-[#111111]">Профиль</Link>
        </div>
        <div className="flex gap-2 text-sm font-medium">
          <span className="px-3 py-1 bg-[#F5F5F5] border border-[#E5E5E5] rounded">{coins} COINS</span>
          <span className="px-3 py-1 bg-[#F5F5F5] border border-[#E5E5E5] rounded">{sp} SP</span>
        </div>
      </header>

      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-xl font-bold">Арена Батлов</h1>
          <p className="text-xs text-[#777777] mt-1">Выбери сохранённый образ и сразись с соперником за монеты и рейтинг</p>
        </div>
        <div className="text-sm border border-[#E5E5E5] px-4 py-2 rounded">
          Рейтинг: <strong>{rating}</strong>
        </div>
      </div>

      {error && <div className="mb-4 p-3 bg-red-50 text-red-700 border border-red-200 rounded text-sm">{error}</div>}

      {outfits.length === 0 ? (
        <div className="border border-[#E5E5E5] rounded-lg p-8 text-center text-sm text-[#777777]">
          У тебя пока нет сохранённых образов. Сначала собери образ в разделе{' '}
          <Link href="/outfit-builder" className="underline text-[#111111]">Конструктор</Link>.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="border border-[#E5E5E5] rounded-lg p-5">
            <h2 className="font-bold text-sm mb-3">1. Выбери свой образ</h2>
            <div className="space-y-2 mb-6">
              {outfits.map((outfit) => (
                <div
                  key={outfit.id}
                  onClick={() => setSelectedOutfitId(outfit.id)}
                  className={`p-3 border rounded cursor-pointer flex justify-between items-center ${
                    selectedOutfitId === outfit.id ? 'border-[#222222] bg-[#F5F5F5]' : 'border-[#E5E5E5]'
                  }`}
                >
                  <div>
                    <div className="font-medium text-sm">{outfit.name}</div>
                    <div className="text-xs text-[#777777]">Вещей: {outfit.items_json.length} | Ценность: {outfit.total_value} COINS</div>
                  </div>
                  <div className="flex gap-1">
                    {outfit.items_json.slice(0, 3).map((item, idx) => (
                      <img key={idx} src={item.image_url} alt={item.name} className="w-10 h-10 object-contain bg-white border border-[#E5E5E5] rounded" />
                    ))}
                  </div>
                </div>
              ))}
            </div>

            <button
              onClick={startBattle}
              disabled={fighting}
              className="w-full bg-[#222222] text-white text-sm py-3 rounded hover:bg-[#111111] disabled:opacity-50"
            >
              {fighting ? 'Судьи оценивают образы...' : 'Начать батл'}
            </button>
          </div>

          <div className="border border-[#E5E5E5] rounded-lg p-5 flex flex-col justify-center items-center text-center">
            {!result ? (
              <p className="text-xs text-[#777777]">Нажми «Начать батл», чтобы сравнить свой образ с соперником</p>
            ) : (
              <div className="w-full space-y-4">
                <div className={`text-2xl font-bold ${result.is_win ? 'text-green-700' : 'text-red-700'}`}>
                  {result.is_win ? 'ПОБЕДА!' : 'ПОРАЖЕНИЕ'}
                </div>

                <div className="grid grid-cols-2 gap-4 py-4 border-y border-[#E5E5E5]">
                  <div>
                    <div className="text-xs text-[#777777]">Твой счёт</div>
                    <div className="text-xl font-bold">{result.player_score}</div>
                  </div>
                  <div>
                    <div className="text-xs text-[#777777]">Соперник</div>
                    <div className="text-xl font-bold">{result.bot_score}</div>
                  </div>
                </div>

                <div className="text-sm">
                  Награда: <strong>+{result.reward_coins} COINS</strong> и <strong>+{result.reward_sp} SP</strong>
                </div>
                <div className="text-xs text-[#777777]">Вещи в образе получили +4% износа</div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
