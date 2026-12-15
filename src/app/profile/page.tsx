'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';

interface Profile {
  username: string;
  level: number;
  rating: number;
  wins: number;
  losses: number;
}

interface Tx {
  id: string;
  currency: string;
  amount: number;
  balance_after: number;
  type: string;
  created_at: string;
}

export default function ProfilePage() {
  const supabase = createClient();
  const router = useRouter();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [coins, setCoins] = useState(0);
  const [sp, setSp] = useState(0);
  const [txs, setTxs] = useState<Tx[]>([]);

  useEffect(() => {
    const load = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return router.push('/login');

      const [{ data: p }, { data: w }, { data: t }] = await Promise.all([
        supabase.from('user_profiles').select('username, level, rating, wins, losses').eq('id', user.id).single(),
        supabase.from('wallets').select('coins, style_points').eq('user_id', user.id).single(),
        supabase.from('transactions').select('*').eq('user_id', user.id).order('created_at', { ascending: false }).limit(15),
      ]);

      if (p) setProfile(p);
      if (w) {
        setCoins(w.coins);
        setSp(w.style_points);
      }
      if (t) setTxs(t as Tx[]);
    };
    load();
  }, []);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.push('/login');
    router.refresh();
  };

  return (
    <div className="min-h-screen bg-[#FFFFFF] text-[#111111] p-6 max-w-6xl mx-auto">
      <header className="flex flex-wrap justify-between items-center border-b border-[#E5E5E5] pb-4 mb-6 gap-4">
        <div className="flex flex-wrap gap-5 items-center">
          <span className="font-bold text-lg">STYLE RIVALS</span>
          <Link href="/shop" className="text-sm text-[#777777] hover:text-[#111111]">Магазин</Link>
          <Link href="/wardrobe" className="text-sm text-[#777777] hover:text-[#111111]">Гардероб</Link>
          <Link href="/outfit-builder" className="text-sm text-[#777777] hover:text-[#111111]">Конструктор</Link>
          <Link href="/battles" className="text-sm text-[#777777] hover:text-[#111111]">Батлы</Link>
          <Link href="/repair" className="text-sm text-[#777777] hover:text-[#111111]">Ремонт</Link>
          <Link href="/upgrade" className="text-sm text-[#777777] hover:text-[#111111]">Апгрейд</Link>
          <Link href="/marketplace" className="text-sm text-[#777777] hover:text-[#111111]">Маркетплейс</Link>
          <Link href="/profile" className="text-sm font-semibold underline">Профиль</Link>
        </div>
        <button onClick={handleLogout} className="px-3 py-1 border border-[#E5E5E5] rounded text-xs hover:bg-[#F5F5F5]">
          Выйти
        </button>
      </header>

      {profile && (
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-4 mb-8">
          <div className="border border-[#E5E5E5] rounded-lg p-4">
            <div className="text-xs text-[#777777]">Игрок</div>
            <div className="font-bold text-base mt-1">@{profile.username}</div>
          </div>
          <div className="border border-[#E5E5E5] rounded-lg p-4">
            <div className="text-xs text-[#777777]">Баланс</div>
            <div className="font-bold text-base mt-1">{coins} COINS / {sp} SP</div>
          </div>
          <div className="border border-[#E5E5E5] rounded-lg p-4">
            <div className="text-xs text-[#777777]">Рейтинг</div>
            <div className="font-bold text-base mt-1">{profile.rating}</div>
          </div>
          <div className="border border-[#E5E5E5] rounded-lg p-4">
            <div className="text-xs text-[#777777]">Победы</div>
            <div className="font-bold text-base mt-1 text-green-700">{profile.wins}</div>
          </div>
          <div className="border border-[#E5E5E5] rounded-lg p-4">
            <div className="text-xs text-[#777777]">Поражения</div>
            <div className="font-bold text-base mt-1 text-red-700">{profile.losses}</div>
          </div>
        </div>
      )}

      <h2 className="font-bold text-base mb-4">История операций (последние 15)</h2>
      <div className="border border-[#E5E5E5] rounded-lg overflow-hidden">
        <table className="w-full text-left text-xs">
          <thead className="bg-[#F5F5F5] border-b border-[#E5E5E5] text-[#777777]">
            <tr>
              <th className="p-3">Операция</th>
              <th className="p-3">Сумма</th>
              <th className="p-3">Баланс после</th>
              <th className="p-3">Дата</th>
            </tr>
          </thead>
          <tbody>
            {txs.map((tx) => (
              <tr key={tx.id} className="border-b border-[#E5E5E5] last:border-0">
                <td className="p-3 font-medium">{tx.type}</td>
                <td className={`p-3 font-bold ${tx.amount >= 0 ? 'text-green-700' : 'text-red-700'}`}>
                  {tx.amount >= 0 ? `+${tx.amount}` : tx.amount} {tx.currency.toUpperCase()}
                </td>
                <td className="p-3">{tx.balance_after}</td>
                <td className="p-3 text-[#777777]">{new Date(tx.created_at).toLocaleString('ru-RU')}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
