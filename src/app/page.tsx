'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';
import { Navbar } from '@/components/Navbar';

export default function MainMenuPage() {
  const supabase = createClient();
  const [loading, setLoading] = useState(true);
  const [userProfile, setUserProfile] = useState<{
    username: string;
    rating: number;
    level: number;
    role: string;
  } | null>(null);
  const [coins, setCoins] = useState(0);
  const [sp, setSp] = useState(0);

  useEffect(() => {
    const checkUser = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        const [{ data: p }, { data: w }] = await Promise.all([
          supabase.from('user_profiles').select('username, rating, level, role').eq('id', user.id).single(),
          supabase.from('wallets').select('coins, style_points').eq('user_id', user.id).single(),
        ]);
        if (p) setUserProfile(p);
        if (w) {
          setCoins(w.coins);
          setSp(w.style_points);
        }
      }
      setLoading(false);
    };
    checkUser();
  }, [supabase]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FFFFFF] text-[#111111] flex items-center justify-center text-xs text-[#777777]">
        Загрузка STYLE RIVALS...
      </div>
    );
  }

  // Если игрок авторизован — показываем игровое Главное меню
  if (userProfile) {
    const isAdmin = userProfile.role === 'admin';
    const menuItems = [
      { href: '/dashboard', title: 'Дашборд', desc: 'Общая статистика и сводка профиля' },
      { href: '/shop', title: 'Магазин', desc: 'Покупка новой одежды и аксессуаров' },
      { href: '/wardrobe', title: 'Гардероб', desc: 'Ваша коллекция вещей и состояние износа' },
      { href: '/outfit-builder', title: 'Конструктор', desc: 'Сборка уникальных образов на холсте' },
      { href: '/battles', title: 'PvP Батлы', desc: 'Соревнования образов за рейтинг и монеты' },
      { href: '/upgrade', title: 'Апгрейд', desc: 'Контракт обмена вещей с колесом шанса' },
      { href: '/repair', title: 'Ремонт', desc: 'Восстановление изношенных предметов' },
      { href: '/marketplace', title: 'Маркетплейс', desc: 'Торговля вещами с другими игроками' },
      { href: '/scanner', title: 'AI Сканер', desc: 'Оцифровка вашей одежды по фотографии' },
      { href: '/profile', title: 'Профиль', desc: 'История транзакций и личная карточка' },
    ];

    if (isAdmin) {
      menuItems.push({ href: '/admin', title: 'Админ-панель', desc: 'Управление игроками, каталогом и наградами' });
    }

    return (
      <div className="min-h-screen bg-[#FFFFFF] text-[#111111] p-6 pb-20 max-w-6xl mx-auto">
        <Navbar coins={coins} sp={sp} isAdmin={isAdmin} />

        <div className="border border-[#E5E5E5] rounded-lg p-6 mb-8 flex flex-wrap justify-between items-center gap-4 bg-[#F5F5F5]">
          <div>
            <div className="text-xs text-[#777777] uppercase tracking-wider mb-1">Главное меню</div>
            <h1 className="text-2xl font-bold tracking-tight">Привет, @{userProfile.username}!</h1>
            <p className="text-xs text-[#777777] mt-1">
              Уровень {userProfile.level} • Рейтинг {userProfile.rating} • Баланс {coins} COINS
            </p>
          </div>
          <Link
            href="/battles"
            className="px-6 py-3 bg-[#222222] text-white text-xs font-semibold rounded hover:bg-[#111111]"
          >
            В бой (PvP Батлы) →
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {menuItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="border border-[#E5E5E5] rounded-lg p-5 hover:border-[#222222] transition bg-[#FFFFFF] block"
            >
              <div className="font-bold text-sm mb-1">{item.title}</div>
              <div className="text-xs text-[#777777]">{item.desc}</div>
            </Link>
          ))}
        </div>
      </div>
    );
  }

  // Если игрок ещё не вошёл — стартовый экран Главного меню
  return (
    <div className="min-h-screen bg-[#FFFFFF] text-[#111111] flex flex-col justify-between p-6 max-w-5xl mx-auto">
      <header className="flex justify-between items-center border-b border-[#E5E5E5] pb-4">
        <span className="font-bold text-lg tracking-tight">STYLE RIVALS</span>
        <div className="flex gap-3">
          <Link href="/login" className="px-4 py-2 border border-[#E5E5E5] rounded text-xs font-medium hover:bg-[#F5F5F5]">
            Войти
          </Link>
          <Link href="/register" className="px-4 py-2 bg-[#222222] text-white rounded text-xs font-medium hover:bg-[#111111]">
            Регистрация
          </Link>
        </div>
      </header>

      <main className="my-auto py-16 text-center max-w-2xl mx-auto">
        <div className="text-xs uppercase tracking-widest text-[#777777] mb-3">Fashion Battle & Trading Game</div>
        <h1 className="text-4xl font-bold tracking-tight mb-4">Собери свой идеальный гардероб и побеждай на подиуме</h1>
        <p className="text-sm text-[#777777] mb-8">
          Покупай редкие вещи, собирай образы в конструкторе, сражайся в PvP-батлах, улучшай предметы в контрактах Upgrade и торгуй на P2P-маркетплейсе.
        </p>
        <div className="flex flex-wrap justify-center gap-3">
          <Link
            href="/register"
            className="px-6 py-3 bg-[#222222] text-white text-xs font-semibold rounded hover:bg-[#111111]"
          >
            Начать игру
          </Link>
          <Link
            href="/login"
            className="px-6 py-3 border border-[#E5E5E5] text-xs font-semibold rounded hover:bg-[#F5F5F5]"
          >
            У меня уже есть аккаунт
          </Link>
        </div>
      </main>

      <footer className="border-t border-[#E5E5E5] pt-4 text-center text-xs text-[#777777]">
        STYLE RIVALS • Онлайн-игра о стиле и коллекционировании
      </footer>
    </div>
  );
}
