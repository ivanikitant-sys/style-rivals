'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

interface NavbarProps {
  coins: number;
  sp?: number;
}

export function Navbar({ coins, sp }: NavbarProps) {
  const pathname = usePathname();

  const links = [
    { href: '/shop', label: 'Магазин' },
    { href: '/wardrobe', label: 'Гардероб' },
    { href: '/scanner', label: 'AI Сканер' },
    { href: '/outfit-builder', label: 'Конструктор' },
    { href: '/battles', label: 'Батлы' },
    { href: '/repair', label: 'Ремонт' },
    { href: '/upgrade', label: 'Апгрейд' },
    { href: '/marketplace', label: 'Маркетплейс' },
    { href: '/profile', label: 'Профиль' },
  ];

  return (
    <header className="flex flex-wrap justify-between items-center border-b border-[#E5E5E5] pb-4 mb-6 gap-4">
      <div className="flex flex-wrap gap-5 items-center">
        <span className="font-bold text-lg tracking-tight">STYLE RIVALS</span>
        {links.map((link) => {
          const isActive = pathname === link.href;
          return (
            <Link
              key={link.href}
              href={link.href}
              className={`text-sm ${
                isActive
                  ? 'font-semibold underline text-[#111111]'
                  : 'text-[#777777] hover:text-[#111111]'
              }`}
            >
              {link.label}
            </Link>
          );
        })}
      </div>

      <div className="flex gap-2 text-sm font-medium">
        <span className="px-3 py-1 bg-[#F5F5F5] border border-[#E5E5E5] rounded">
          {coins} COINS
        </span>
        {typeof sp === 'number' && (
          <span className="px-3 py-1 bg-[#F5F5F5] border border-[#E5E5E5] rounded">
            {sp} SP
          </span>
        )}
      </div>
    </header>
  );
}
