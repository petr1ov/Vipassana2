import { useEffect, useRef, useState } from 'react';
import { Check, Copy, Download, Globe, RotateCcw, Send } from 'lucide-react';
import { fetchBotSourceApi } from '../api';
import { UI } from '../i18n/translations';
import type { BilingualQuestion, Lang } from '../types';
import { DharmaWheelIcon } from './DharmaWheelIcon';

interface BotPreviewViewProps {
  lang: Lang;
  onSyncMiniAppLang: (lang: Lang) => void;
  questions: BilingualQuestion[];
}

interface ChatMsg {
  id: string;
  sender: 'bot' | 'user';
  text: string;
  time: string;
}

const BTN_RU = '🇷🇺 Русский';
const BTN_EN = '🇬🇧 English';
const BTN_LANG = '🌐 Язык / Language';

const BOT_TEXTS = {
  ru: {
    langSaved: 'Язык установлен: Русский.',
    greeting:
      'Здравствуйте!\n\nРады приветствовать вас в спокойном пространстве практики.\n\nМедитация Випассана — традиционная техника очищения ума и развития осознанности, как ей обучает С. Н. Гоенка в традиции Саяджи У Ба Кхина.\n\nВы уже проходили 10-дневный курс или знакомитесь впервые?',
    btnOld: 'Были на курсах',
    btnNew: 'Новичок',
    btnBack: 'Назад в меню',
    oldWelcome: 'Рады, что практика остаётся с вами. Что сейчас актуально?',
    newWelcome: 'Добро пожаловать. С чего начнём знакомство?',
    chooseSection: 'Выберите раздел:',
    menuOld: [
      'Поддержать практику',
      'Расписание курсов',
      'Служение на курсе',
      'Пожертвование',
      'Курсы для детей',
      'Задать вопрос',
      'Связаться с организаторами',
      BTN_LANG,
    ],
    menuNew: [
      'Что такое Випассана',
      'Расписание курсов',
      'Как зарегистрироваться',
      'Стоимость участия',
      'Что взять с собой',
      'Курсы для детей',
      'Задать вопрос',
      'Связаться с организаторами',
      BTN_LANG,
    ],
    menuSchedule: ['Екатеринбург', 'Другие города', 'Назад в меню'],
    menuServe: ['Зачем служить', 'Регистрация на служение', 'Организаторы служения', 'Назад в меню'],
    schedulePrompt: 'Какой регион вас интересует?',
    servingPrompt: 'Служение — это продолжение практики в действии.\nЧто вас интересует?',
    askPrompt: 'Напишите вопрос одним сообщением — поищу ответ в базе знаний.',
    supportText:
      'Совместные регулярные занятия (Екатеринбург)\n\nЧетверг, 19:00–20:05, ул. Советская 62Б, кв. 1 (ЖК «Цветной бульвар»), контакт — Таня.\n\nТолько для полностью прошедших 10-дневный курс.',
    ekbText:
      'Екатеринбург\n\nБлижайший 10-дневный курс: 30 января — 10 февраля 2027 (новые и старые студенты).\nПлощадка: лесной лагерь ~100 км от Екатеринбурга.\nРасписание и регистрация: yekaterinburg.ru.dhamma.org',
    otherText:
      'Другие города\n\nКурсы проходят в постоянном центре Дхамма Дуллабха (круглый год) и в городах России и мира.\nРасписание: dhamma.org/ru/schedules',
    serveBenefits:
      'Служение на курсе — продолжение практики в тишине рядом с учителем и другими служащими. Помощь другим углубляет понимание техники и укрепляет равностность.',
    serveRegister:
      'Регистрация на служение\n\nСлужить могут старые студенты, полностью прошедшие 10-дневный курс. Заявка подаётся через расписание на yekaterinburg.ru.dhamma.org.',
    donations:
      'Пожертвование (Дана)\n\nКурсы существуют исключительно на добровольные пожертвования тех, кто уже прошёл 10-дневный курс. Передать дану можно лично организаторам или по актуальным реквизитам.',
    children:
      'Курсы для детей и подростков\n\nПроводятся мягкие курсы Анапаны (8–18 лет). Ближайший курс в Екатеринбурге: 5 декабря 2026.',
    organizers:
      'Организаторы (Екатеринбург)\n\n• Сурен — +7 912 620-00-07\n• Алина — +7 922 03-000-84\nПочта регистрации: reg.ru.dhamma.org@gmail.com',
    notFound: (q: string) => `В базе пока нет точного ответа на вопрос «${q}». Передадим его организаторам.`,
  },
  en: {
    langSaved: 'Language set to: English.',
    greeting:
      'Hello!\n\nWelcome to a calm companion for Vipassana Meditation, as taught by S. N. Goenka in the tradition of Sayagyi U Ba Khin.\n\nHave you already completed a 10-day course, or are you new to Vipassana?',
    btnOld: 'Old Student',
    btnNew: 'New Student',
    btnBack: 'Back to Menu',
    oldWelcome: 'Glad your practice continues. How can we assist you today?',
    newWelcome: 'Welcome. Where would you like to begin?',
    chooseSection: 'Please choose a section:',
    menuOld: [
      'Support Practice',
      'Course Schedule',
      'Dhamma Service',
      'Donation (Dana)',
      "Children's Courses",
      'Ask a Question',
      'Contact Organizers',
      BTN_LANG,
    ],
    menuNew: [
      'What is Vipassana',
      'Course Schedule',
      'How to Register',
      'Course Cost',
      'What to Bring',
      "Children's Courses",
      'Ask a Question',
      'Contact Organizers',
      BTN_LANG,
    ],
    menuSchedule: ['Yekaterinburg', 'Other Cities', 'Back to Menu'],
    menuServe: ['Why Serve', 'Register to Serve', 'Service Organizers', 'Back to Menu'],
    schedulePrompt: 'Which region would you like to check?',
    servingPrompt: 'Dhamma service is meditation in action.\nWhat would you like to know?',
    askPrompt: 'Send your question in one message — I will search the bilingual knowledge base.',
    supportText:
      'Weekly Group Sittings (Yekaterinburg)\n\nThursday, 19:00–20:05, 62B Sovetskaya St., Apt. 1 (Tsvetnoy Bulvar), contact — Tanya.\n\nOpen exclusively to Old Students who completed a 10-day course.',
    ekbText:
      'Yekaterinburg\n\nNext 10-day course: Jan 30 – Feb 10, 2027 (new & old students).\nVenue: Forest retreat site ~100 km from Yekaterinburg.\nSchedule & registration: yekaterinburg.ru.dhamma.org',
    otherText:
      'Other Cities & Worldwide\n\nCourses run year-round at Dhamma Dullabha in Russia as well as regional and global centers.\nSchedule: dhamma.org/en/schedules',
    serveBenefits:
      'Dhamma service is meditation in action: working quietly alongside teachers and fellow servers to support students deepens equanimity and clarity.',
    serveRegister:
      'Register to Serve\n\nOld Students who have completed a 10-day course may apply via the course schedule at yekaterinburg.ru.dhamma.org.',
    donations:
      'Donations (Dana)\n\nCourses are funded purely by voluntary donations from Old Students who have completed a 10-day course. Dana may be offered via regional organizers.',
    children:
      "Children & Teen Courses\n\nAge-appropriate Anapana courses (ages 8–18) introduce breath awareness gently. Next Yekaterinburg date: Dec 5, 2026.",
    organizers:
      'Regional Organizers (Yekaterinburg)\n\n• Suren — +7 912 620-00-07\n• Alina — +7 922 03-000-84\nRegistration email: reg.ru.dhamma.org@gmail.com',
    notFound: (q: string) => `No exact match found for "${q}". We will forward your inquiry to the organizers.`,
  },
};

function nowLabel() {
  return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export function BotPreviewView({ lang, onSyncMiniAppLang, questions }: BotPreviewViewProps) {
  const t = UI[lang];
  const [botLang, setBotLang] = useState<Lang>(lang);
  const [role, setRole] = useState<'old' | 'new'>('old');
  const [keyboard, setKeyboard] = useState<string[]>([BTN_RU, BTN_EN]);
  const [messages, setMessages] = useState<ChatMsg[]>([
    {
      id: 'init-1',
      sender: 'bot',
      text: 'Выберите язык / Choose your language:',
      time: nowLabel(),
    },
  ]);
  const [input, setInput] = useState('');
  const [botCode, setBotCode] = useState<string>('');
  const [copied, setCopied] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetchBotSourceApi()
      .then((res) => setBotCode(res.code))
      .catch(() => setBotCode('# bot/bot.py is available in the repository /bot/bot.py'));
  }, []);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const appendPair = (userText: string, botText: string, nextKb: string[]) => {
    const ts = nowLabel();
    setMessages((prev) => [
      ...prev,
      { id: `u-${Date.now()}-${Math.random()}`, sender: 'user', text: userText, time: ts },
      { id: `b-${Date.now()}-${Math.random()}`, sender: 'bot', text: botText, time: ts },
    ]);
    setKeyboard(nextKb);
  };

  const searchKb = (query: string, activeLang: Lang): string => {
    const words = query
      .toLowerCase()
      .replace(/[^\p{L}\p{N}\s]/gu, ' ')
      .split(/\s+/)
      .filter((w) => w.length >= 3);
    let best: BilingualQuestion | null = null;
    let bestScore = 0;

    for (const q of questions) {
      const hay = `${q.question} ${q.answer} ${q.question_en} ${q.answer_en}`.toLowerCase();
      const score = words.reduce((acc, w) => acc + (hay.includes(w) ? 1 : 0), 0);
      if (score > bestScore) {
        bestScore = score;
        best = q;
      }
    }
    if (!best) return BOT_TEXTS[activeLang].notFound(query);
    const title = activeLang === 'en' ? best.question_en : best.question;
    const ans = activeLang === 'en' ? best.answer_en : best.answer;
    return `${title}\n\n${ans}`;
  };

  const handleBotInput = (raw: string) => {
    const text = raw.trim();
    if (!text) return;

    if (text === '/start' || text === '/lang' || text === BTN_LANG) {
      appendPair(text, 'Выберите язык / Choose your language:', [BTN_RU, BTN_EN]);
      return;
    }

    if (text === BTN_RU || text === BTN_EN) {
      const nextLang: Lang = text === BTN_EN ? 'en' : 'ru';
      setBotLang(nextLang);
      onSyncMiniAppLang(nextLang);
      const bt = BOT_TEXTS[nextLang];
      appendPair(text, `${bt.langSaved}\n\n${bt.greeting}`, [bt.btnOld, bt.btnNew, BTN_LANG]);
      return;
    }

    const bt = BOT_TEXTS[botLang];
    const backKb = [bt.btnBack, BTN_LANG];

    if (text === BOT_TEXTS.ru.btnOld || text === BOT_TEXTS.en.btnOld) {
      setRole('old');
      appendPair(text, bt.oldWelcome, bt.menuOld);
      return;
    }

    if (text === BOT_TEXTS.ru.btnNew || text === BOT_TEXTS.en.btnNew) {
      setRole('new');
      appendPair(text, bt.newWelcome, bt.menuNew);
      return;
    }

    if (text === BOT_TEXTS.ru.btnBack || text === BOT_TEXTS.en.btnBack) {
      appendPair(text, bt.chooseSection, role === 'new' ? bt.menuNew : bt.menuOld);
      return;
    }

    if (text === 'Поддержать практику' || text === 'Support Practice') {
      appendPair(text, bt.supportText, backKb);
      return;
    }
    if (text === 'Расписание курсов' || text === 'Course Schedule') {
      appendPair(text, bt.schedulePrompt, bt.menuSchedule);
      return;
    }
    if (text === 'Екатеринбург' || text === 'Yekaterinburg') {
      appendPair(text, bt.ekbText, bt.menuSchedule);
      return;
    }
    if (text === 'Другие города' || text === 'Other Cities') {
      appendPair(text, bt.otherText, bt.menuSchedule);
      return;
    }
    if (text === 'Служение на курсе' || text === 'Dhamma Service') {
      appendPair(text, bt.servingPrompt, bt.menuServe);
      return;
    }
    if (text === 'Зачем служить' || text === 'Why Serve') {
      appendPair(text, bt.serveBenefits, bt.menuServe);
      return;
    }
    if (text === 'Регистрация на служение' || text === 'Register to Serve') {
      appendPair(text, bt.serveRegister, bt.menuServe);
      return;
    }
    if (text === 'Организаторы служения' || text === 'Service Organizers' || text === 'Связаться с организаторами' || text === 'Contact Organizers') {
      appendPair(text, bt.organizers, backKb);
      return;
    }
    if (text === 'Пожертвование' || text === 'Donation (Dana)') {
      appendPair(text, bt.donations, backKb);
      return;
    }
    if (text === 'Курсы для детей' || text === "Children's Courses") {
      appendPair(text, bt.children, backKb);
      return;
    }
    if (text === 'Задать вопрос' || text === 'Ask a Question') {
      appendPair(text, bt.askPrompt, backKb);
      return;
    }

    const quickIds: Record<string, string> = {
      'Что такое Випассана': 'q050',
      'What is Vipassana': 'q050',
      'Как зарегистрироваться': 'q010',
      'How to Register': 'q010',
      'Стоимость участия': 'q007',
      'Course Cost': 'q007',
      'Что взять с собой': 'q047',
      'What to Bring': 'q047',
    };
    if (quickIds[text]) {
      const found = questions.find((q) => q.id === quickIds[text]);
      if (found) {
        const answer = botLang === 'en' ? found.answer_en : found.answer;
        appendPair(text, answer, [botLang === 'en' ? 'Ask a Question' : 'Задать вопрос', bt.btnBack]);
        return;
      }
    }

    const reply = searchKb(text, botLang);
    appendPair(text, reply, [botLang === 'en' ? 'Ask a Question' : 'Задать вопрос', bt.btnBack]);
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(botCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // clipboard blocked
    }
  };

  const handleDownload = () => {
    const blob = new Blob([botCode], { type: 'text/x-python;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'bot.py';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-8">
      <div className="max-w-2xl">
        <h1 className="font-serif text-3xl sm:text-4xl font-medium text-[#1F1D1A]">{t.bot.title}</h1>
        <p className="text-sm sm:text-base text-[#665F54] mt-2 leading-relaxed">
          {t.bot.subtitle}
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 items-start">
        {/* Left: Interactive Bilingual Telegram Bot Preview */}
        <section className="lg:col-span-6 rounded-2xl sm:rounded-3xl border border-[#EAE3D2] bg-white overflow-hidden flex flex-col">
          {/* Chat Header */}
          <div className="px-4 sm:px-5 py-3.5 sm:py-4 border-b border-[#EAE3D2] bg-[#FAF8F3] flex items-center justify-between gap-2.5">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-full bg-white border border-[#DFC994] flex items-center justify-center shrink-0">
                <DharmaWheelIcon className="w-5 h-5 text-[#B08938]" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-[#1F1D1A] truncate">
                  Vipassana Bot
                </p>
                <p className="text-xs text-[#8F877A]">
                  {botLang === 'ru' ? 'Русский · /lang' : 'English · /lang'}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => handleBotInput('/lang')}
                className="min-h-[38px] px-3 py-1.5 rounded-lg bg-white border border-[#EAE3D2] hover:border-[#DFC994] text-xs font-medium text-[#8A6820] inline-flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
              >
                <Globe className="w-3.5 h-3.5" />
                <span>/lang</span>
              </button>
              <button
                type="button"
                onClick={() => handleBotInput('/start')}
                aria-label={t.bot.resetBot}
                className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg bg-white border border-[#EAE3D2] hover:border-[#DFC994] text-[#665F54] hover:text-[#1F1D1A] transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Messages Feed */}
          <div className="p-5 space-y-3 h-[370px] overflow-y-auto bg-white">
            {messages.map((m) => (
              <div
                key={m.id}
                className={`flex ${m.sender === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-line ${
                    m.sender === 'user'
                      ? 'bg-[#8A6820] text-white'
                      : 'bg-[#FAF8F3] border border-[#EAE3D2] text-[#1F1D1A]'
                  }`}
                >
                  <p>{m.text}</p>
                  <p
                    className={`text-[10px] mt-1.5 text-right tabular-nums ${
                      m.sender === 'user' ? 'text-white/75' : 'text-[#8F877A]'
                    }`}
                  >
                    {m.time}
                  </p>
                </div>
              </div>
            ))}
            <div ref={chatEndRef} />
          </div>

          {/* Reply Keyboard Buttons */}
          <div className="px-3 sm:px-4 py-3 bg-[#FAF8F3] border-t border-[#EAE3D2]">
            <div className="grid grid-cols-2 gap-2">
              {keyboard.map((btn) => (
                <button
                  key={btn}
                  type="button"
                  onClick={() => handleBotInput(btn)}
                  className="min-h-[44px] px-2.5 sm:px-3 py-2 rounded-xl bg-white hover:bg-[#FBF6EA] border border-[#EAE3D2] hover:border-[#DFC994] text-xs font-medium text-[#1F1D1A] leading-tight transition-colors text-center break-words cursor-pointer"
                >
                  {btn}
                </button>
              ))}
            </div>
          </div>

          {/* Free Text Composer */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleBotInput(input);
              setInput('');
            }}
            className="p-3 bg-white border-t border-[#EAE3D2] flex items-center gap-2"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={t.bot.inputPlaceholder}
              className="flex-1 min-w-0 min-h-[44px] px-3.5 py-2 rounded-xl bg-[#FAF8F3] border border-[#EAE3D2] text-sm text-[#1F1D1A] placeholder:text-[#8F877A] focus:outline-none focus:border-[#B08938]"
            />
            <button
              type="submit"
              disabled={!input.trim()}
              aria-label={t.bot.send}
              className="min-h-[44px] min-w-[44px] shrink-0 rounded-xl bg-[#8A6820] hover:bg-[#745518] disabled:opacity-40 text-white flex items-center justify-center transition-colors cursor-pointer"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </section>

        {/* Right: Highlights & Ready-to-Deploy bot/bot.py */}
        <section className="lg:col-span-6 space-y-6">
          <div className="rounded-2xl border border-[#EAE3D2] bg-[#FAF8F3]/60 p-6">
            <h2 className="font-serif text-2xl font-medium text-[#1F1D1A] mb-4">
              {t.bot.highlightsTitle}
            </h2>
            <ul className="space-y-3 text-sm text-[#4A443C]">
              {t.bot.highlights.map((item, idx) => (
                <li key={idx} className="flex items-start gap-3">
                  <span className="font-serif text-base font-semibold text-[#8A6820] tabular-nums shrink-0 w-5">
                    0{idx + 1}.
                  </span>
                  <span className="leading-relaxed">{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-2xl border border-[#EAE3D2] bg-white overflow-hidden">
            <div className="p-5 border-b border-[#EAE3D2] flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-serif text-2xl font-medium text-[#1F1D1A]">
                  {t.bot.codeTitle}
                </h2>
                <p className="text-xs text-[#665F54] mt-1">{t.bot.codeDesc}</p>
              </div>
              <div className="w-full sm:w-auto grid grid-cols-2 sm:flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={handleCopy}
                  className="min-h-[44px] px-3.5 py-2 rounded-xl bg-[#FAF8F3] hover:bg-[#FBF6EA] border border-[#EAE3D2] text-xs font-medium text-[#1F1D1A] inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-[#4A6B41]" /> : <Copy className="w-3.5 h-3.5 text-[#8A6820]" />}
                  <span>{copied ? t.bot.copied : t.bot.copyCode}</span>
                </button>
                <button
                  type="button"
                  onClick={handleDownload}
                  className="min-h-[44px] px-3.5 py-2 rounded-xl bg-[#8A6820] hover:bg-[#745518] text-white text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>{t.bot.downloadCode}</span>
                </button>
              </div>
            </div>
            <pre className="p-4 text-[11px] leading-relaxed font-mono text-[#2E2A25] bg-[#FAF8F3]/50 overflow-x-auto max-h-[340px] overflow-y-auto">
              <code>{botCode}</code>
            </pre>
          </div>
        </section>
      </div>
    </div>
  );
}
