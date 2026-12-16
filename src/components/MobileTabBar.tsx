import { BookOpen, Home, MessageSquare, SlidersHorizontal } from 'lucide-react';
import { UI } from '../i18n/translations';
import type { Lang } from '../types';
import type { AppView } from './TopBar';

interface MobileTabBarProps {
  view: AppView;
  onChangeView: (view: AppView) => void;
  lang: Lang;
}

export function MobileTabBar({ view, onChangeView, lang }: MobileTabBarProps) {
  const t = UI[lang];
  const items: Array<{ id: AppView; label: string; icon: typeof Home }> = [
    { id: 'student', label: t.nav.student, icon: Home },
    { id: 'knowledge', label: t.nav.knowledge, icon: BookOpen },
    { id: 'bot', label: t.nav.bot, icon: MessageSquare },
    { id: 'admin', label: t.nav.admin, icon: SlidersHorizontal },
  ];

  return (
    <nav
      className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-[#EAE3D2] pb-safe"
      aria-label="Mobile navigation"
    >
      <div className="grid grid-cols-4 h-[52px]">
        {items.map((item) => {
          const Icon = item.icon;
          const active = view === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onChangeView(item.id)}
              className={`min-h-[44px] px-1 flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer ${
                active ? 'text-[#8A6820]' : 'text-[#8F877A] hover:text-[#1F1D1A]'
              }`}
            >
              <Icon className="w-5 h-5 shrink-0" strokeWidth={active ? 2 : 1.6} />
              <span className="text-[10px] font-medium tracking-tight whitespace-nowrap max-w-full truncate">
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
