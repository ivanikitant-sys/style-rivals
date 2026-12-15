'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useLocale } from '@/lib/localization/store';

interface NavbarProps {
  coins: number;
  sp?: number;
  isAdmin?: boolean;
}

export function Navbar({ coins, sp, isAdmin }: NavbarProps) {
  const pathname = usePathname();
  const { t, lang, setLang } = useLocale();

  const links = [
    { href: '/dashboard', label: t.nav.dashboard },
    { href: '/wardrobe', label: t.nav.wardrobe },
    { href: '/scanner', label: t.nav.scanner },
    { href: '/outfit-builder', label: t.nav.outfitBuilder },
    { href: '/battles', label: t.nav.battles },
    { href: '/upgrade', label: t.nav.upgrade },
    { href: '/repair', label: t.nav.repair },
    { href: '/marketplace', label: t.nav.marketplace },
    { href: '/shop', label: t.nav.shop },
    { href: '/tasks', label: t.nav.tasks },
    { href: '/profile', label: t.nav.profile },
    { href: '/settings', label: t.nav.settings },
  ];

  if (isAdmin) {
    links.push({ href: '/admin', label: t.nav.admin });
  }

  return (
    <header className="flex flex-wrap justify-between items-center border-b border-[#E5E5E5] pb-4 mb-6 gap-4">
      <div className="flex flex-wrap gap-4 items-center">
        <Link href="/dashboard" className="font-bold text-lg tracking-tight">
          STYLE RIVALS
        </Link>
        <nav className="flex flex-wrap gap-4 items-center">
          {links.map((link) => {
            const active = pathname === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`text-xs ${
                  active ? 'font-semibold underline text-[#111111]' : 'text-[#777777] hover:text-[#111111]'
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="flex gap-2 items-center text-xs font-medium">
        <span className="px-2.5 py-1 bg-[#F5F5F5] border border-[#E5E5E5] rounded">{coins} COINS</span>
        {typeof sp === 'number' && (
          <span className="px-2.5 py-1 bg-[#F5F5F5] border border-[#E5E5E5] rounded">{sp} SP</span>
        )}
        <button
          onClick={() => setLang(lang === 'ru' ? 'en' : 'ru')}
          className="px-2 py-1 border border-[#E5E5E5] rounded hover:bg-[#F5F5F5]"
        >
          {lang.toUpperCase()}
        </button>
      </div>
    </header>
  );
}
