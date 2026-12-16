import { UI } from '../i18n/translations';
import type { Lang } from '../types';
import { DharmaWheelIcon } from './DharmaWheelIcon';

export type AppView = 'student' | 'knowledge' | 'bot' | 'admin';

interface TopBarProps {
  view: AppView;
  onChangeView: (view: AppView) => void;
  lang: Lang;
  onChangeLang: (lang: Lang) => void;
}

export function TopBar({ view, onChangeView, lang, onChangeLang }: TopBarProps) {
  const t = UI[lang];
  const navItems: Array<{ id: AppView; label: string }> = [
    { id: 'student', label: t.nav.student },
    { id: 'knowledge', label: t.nav.knowledge },
    { id: 'bot', label: t.nav.bot },
    { id: 'admin', label: t.nav.admin },
  ];

  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-[#EAE3D2]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-12 sm:h-16 flex items-center justify-between gap-4 sm:gap-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <button
          type="button"
          onClick={() => onChangeView('student')}
          className="flex items-center gap-2 text-[#1F1D1A] hover:text-[#8A6820] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#B08938] rounded-md cursor-pointer"
        >
          <DharmaWheelIcon className="w-5 h-5 sm:w-6 sm:h-6 text-[#B08938] shrink-0" />
          <span className="font-serif text-xl sm:text-2xl font-semibold tracking-tight whitespace-nowrap shrink-0">
            {t.brand}
          </span>
        </button>

        {/* Zone 2: 4 Clean Single-Line Text Navigation Links */}
        <nav className="hidden md:flex items-center gap-8" aria-label="Primary navigation">
          {navItems.map((item) => {
            const active = view === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onChangeView(item.id)}
                className={`relative py-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#B08938] rounded-sm ${
                  active ? 'text-[#8A6820]' : 'text-[#665F54] hover:text-[#1F1D1A]'
                }`}
              >
                {item.label}
                {active && (
                  <span
                    className="absolute left-0 right-0 -bottom-[17px] h-[2px] bg-[#B08938]"
                    aria-hidden="true"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single Primary Action — Language Switcher (RU / EN) */}
        <div
          className="inline-flex items-center p-1 bg-[#FAF8F3] border border-[#EAE3D2] rounded-xl shrink-0"
          role="group"
          aria-label="Language selection"
        >
          <button
            type="button"
            onClick={() => onChangeLang('ru')}
            aria-pressed={lang === 'ru'}
            className={`min-h-[34px] px-3 text-xs font-semibold rounded-lg transition-all whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#B08938] ${
              lang === 'ru'
                ? 'bg-[#8A6820] text-white shadow-xs'
                : 'text-[#665F54] hover:text-[#1F1D1A]'
            }`}
          >
            RU
          </button>
          <button
            type="button"
            onClick={() => onChangeLang('en')}
            aria-pressed={lang === 'en'}
            className={`min-h-[34px] px-3 text-xs font-semibold rounded-lg transition-all whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#B08938] ${
              lang === 'en'
                ? 'bg-[#8A6820] text-white shadow-xs'
                : 'text-[#665F54] hover:text-[#1F1D1A]'
            }`}
          >
            EN
          </button>
        </div>
      </div>
    </header>
  );
}
