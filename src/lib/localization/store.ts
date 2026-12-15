'use client';

import { create } from 'zustand';
import ru from '@/locales/ru/common.json';
import en from '@/locales/en/common.json';

export type Lang = 'ru' | 'en';
const dict = { ru, en };

interface LocaleStore {
  lang: Lang;
  t: typeof ru;
  setLang: (lang: Lang) => void;
}

export const useLocale = create<LocaleStore>((set) => ({
  lang: 'ru',
  t: dict.ru,
  setLang: (lang) => set({ lang, t: dict[lang] }),
}));
