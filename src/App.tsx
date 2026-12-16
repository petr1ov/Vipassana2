import { useCallback, useEffect, useState } from 'react';
import { getFallbackData, loadAllData } from './api';
import { AdminView } from './components/AdminView';
import { BotPreviewView } from './components/BotPreviewView';
import { DharmaWheelIcon } from './components/DharmaWheelIcon';
import { KnowledgeView } from './components/KnowledgeView';
import { MobileTabBar } from './components/MobileTabBar';
import { type AppView, TopBar } from './components/TopBar';
import { StudentView } from './components/StudentView';
import { UI } from './i18n/translations';
import type { BilingualQuestion, Lang, RegionsPayload, SavedCourse, StatsPayload } from './types';

const LANG_STORAGE_KEY = 'vipassana_lang';
const COURSES_STORAGE_KEY = 'vipassana_saved_courses';

function detectInitialLang(): Lang {
  try {
    const params = new URLSearchParams(window.location.search);
    const paramLang = params.get('lang');
    if (paramLang === 'en' || paramLang === 'ru') return paramLang;

    const stored = localStorage.getItem(LANG_STORAGE_KEY);
    if (stored === 'en' || stored === 'ru') return stored;

    const tgLang = window.Telegram?.WebApp?.initDataUnsafe?.user?.language_code;
    if (tgLang && tgLang.toLowerCase().startsWith('en')) return 'en';
  } catch {
    // ignore storage errors
  }
  return 'ru';
}

function loadSavedCourses(): SavedCourse[] {
  try {
    const raw = localStorage.getItem(COURSES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default function App() {
  const [lang, setLang] = useState<Lang>(detectInitialLang);
  const [view, setView] = useState<AppView>('student');
  const [data, setData] = useState<{
    questions: BilingualQuestion[];
    regions: RegionsPayload;
    stats: StatsPayload;
    live: boolean;
  }>(getFallbackData);
  const [selectedQuestion, setSelectedQuestion] = useState<BilingualQuestion | null>(null);
  const [knowledgeSearch, setKnowledgeSearch] = useState('');
  const [savedCourses, setSavedCourses] = useState<SavedCourse[]>(loadSavedCourses);

  const tgUser = window.Telegram?.WebApp?.initDataUnsafe?.user;
  const userName = tgUser?.first_name;

  const refreshData = useCallback(async () => {
    const next = await loadAllData();
    setData(next);
  }, []);

  useEffect(() => {
    const tg = window.Telegram?.WebApp;
    if (tg) {
      tg.ready?.();
      tg.expand?.();
      tg.setHeaderColor?.('#FFFFFF');
      tg.setBackgroundColor?.('#FFFFFF');
    }
    refreshData();
  }, [refreshData]);

  useEffect(() => {
    document.documentElement.lang = lang;
    try {
      localStorage.setItem(LANG_STORAGE_KEY, lang);
    } catch {
      // ignore
    }
  }, [lang]);

  const handleToggleSaveCourse = (course: SavedCourse) => {
    setSavedCourses((prev) => {
      const exists = prev.some((c) => c.id === course.id);
      const next = exists ? prev.filter((c) => c.id !== course.id) : [course, ...prev];
      try {
        localStorage.setItem(COURSES_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const handleOpenQuestion = (q: BilingualQuestion) => {
    setSelectedQuestion(q);
    setView('knowledge');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenKnowledge = (initialSearch = '') => {
    setSelectedQuestion(null);
    setKnowledgeSearch(initialSearch);
    setView('knowledge');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleChangeView = (nextView: AppView) => {
    if (nextView !== 'knowledge') {
      setSelectedQuestion(null);
    }
    setView(nextView);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const t = UI[lang];

  return (
    <div className="min-h-screen flex flex-col bg-white text-[#1F1D1A] overflow-x-clip">
      <TopBar view={view} onChangeView={handleChangeView} lang={lang} onChangeLang={setLang} />

      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 pt-5 sm:pt-10 pb-24 md:pb-16">
        {view === 'student' && (
          <StudentView
            userName={userName}
            lang={lang}
            questions={data.questions}
            regions={data.regions}
            savedCourses={savedCourses}
            onToggleSaveCourse={handleToggleSaveCourse}
            onOpenQuestion={handleOpenQuestion}
            onOpenKnowledge={handleOpenKnowledge}
          />
        )}

        {view === 'knowledge' && (
          <KnowledgeView
            key={knowledgeSearch}
            lang={lang}
            questions={data.questions}
            regions={data.regions}
            selectedQuestion={selectedQuestion}
            onSelectQuestion={setSelectedQuestion}
            initialSearch={knowledgeSearch}
          />
        )}

        {view === 'bot' && (
          <BotPreviewView
            lang={lang}
            onSyncMiniAppLang={setLang}
            questions={data.questions}
          />
        )}

        {view === 'admin' && (
          <AdminView
            lang={lang}
            questions={data.questions}
            regions={data.regions}
            stats={data.stats}
            onReload={refreshData}
          />
        )}
      </main>

      <footer className="hidden md:block border-t border-[#EAE3D2] bg-[#FAF8F3]/50">
        <div className="max-w-6xl mx-auto px-6 py-6 flex items-center justify-between gap-4 text-xs text-[#8F877A]">
          <div className="flex items-center gap-2">
            <DharmaWheelIcon className="w-4 h-4 text-[#B08938]" />
            <span>{t.footer.lineage}</span>
          </div>
          <a
            href={lang === 'en' ? 'https://www.dhamma.org/en/' : 'https://www.dhamma.org/ru/'}
            target="_blank"
            rel="noopener noreferrer"
            className="text-[#8A6820] hover:underline"
          >
            {t.footer.dhammaLink}
          </a>
        </div>
      </footer>

      <MobileTabBar view={view} onChangeView={handleChangeView} lang={lang} />
    </div>
  );
}
