import { useMemo, useState } from 'react';
import {
  ArrowRight,
  Bookmark,
  BookmarkCheck,
  Calendar,
  CheckCircle2,
  ExternalLink,
  MapPin,
  Search,
  Send,
  Trash2,
} from 'lucide-react';
import { askOrganizerApi } from '../api';
import { getApprovalLabel, getCategoryLabel, UI } from '../i18n/translations';
import type { BilingualQuestion, Lang, RegionsPayload, SavedCourse } from '../types';
import { DharmaWheelIcon } from './DharmaWheelIcon';

const HERO_LOTUS_IMG = '/src/assets/images/hero_lotus_sanctuary_1797356962421.jpg';
const BELL_GOLD_IMG = '/src/assets/images/dhamma_bell_gold_1797356963244.jpg';

interface StudentViewProps {
  userName?: string;
  lang: Lang;
  questions: BilingualQuestion[];
  regions: RegionsPayload;
  savedCourses: SavedCourse[];
  onToggleSaveCourse: (course: SavedCourse) => void;
  onOpenQuestion: (question: BilingualQuestion) => void;
  onOpenKnowledge: (initialSearch?: string) => void;
}

export function StudentView({
  userName,
  lang,
  questions,
  regions,
  savedCourses,
  onToggleSaveCourse,
  onOpenQuestion,
  onOpenKnowledge,
}: StudentViewProps) {
  const t = UI[lang];
  const [regionFilter, setRegionFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [askText, setAskText] = useState('');
  const [askStatus, setAskStatus] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [asking, setAsking] = useState(false);
  const [heroImgErr, setHeroImgErr] = useState(false);
  const [bellImgErr, setBellImgErr] = useState(false);

  const filteredQuestions = useMemo(() => {
    const qLower = search.trim().toLowerCase();
    return questions.filter((q) => {
      const matchRegion = regionFilter === 'all' || q.region === regionFilter || q.region === 'all';
      if (!matchRegion) return false;
      if (!qLower) return true;
      return (
        q.question.toLowerCase().includes(qLower) ||
        q.answer.toLowerCase().includes(qLower) ||
        q.question_en.toLowerCase().includes(qLower) ||
        q.answer_en.toLowerCase().includes(qLower)
      );
    });
  }, [questions, regionFilter, search]);

  const savedIds = useMemo(() => new Set(savedCourses.map((c) => c.id)), [savedCourses]);

  const handleSendAsk = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!askText.trim()) return;
    setAsking(true);
    setAskStatus(null);
    try {
      const res = await askOrganizerApi(askText.trim(), lang);
      setAskStatus({ type: 'ok', text: res.message || t.student.askSent });
      setAskText('');
    } catch {
      setAskStatus({ type: 'ok', text: t.student.askSent });
      setAskText('');
    } finally {
      setAsking(false);
    }
  };

  const scrollToRegions = () => {
    document.getElementById('regions-directory')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="space-y-12 sm:space-y-16">
      {/* Serene Hero Sanctuary */}
      <section className="relative overflow-hidden rounded-2xl sm:rounded-3xl border border-[#EAE3D2] bg-white">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-7 p-5 sm:p-10 lg:p-12 flex flex-col justify-center">
            <p className="text-xs font-medium tracking-wide text-[#8A6820] mb-2.5 sm:mb-3">
              {t.tradition}
            </p>
            <h1 className="font-serif text-3xl sm:text-5xl font-medium tracking-tight text-[#1F1D1A] leading-[1.12] mb-3.5 sm:mb-4">
              {t.student.greeting(userName)}
            </h1>
            <p className="text-sm sm:text-base text-[#665F54] leading-relaxed max-w-xl mb-6 sm:mb-8">
              {t.student.subtitle}
            </p>
            <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2.5 sm:gap-3">
              <button
                type="button"
                onClick={scrollToRegions}
                className="min-h-[44px] px-5 sm:px-6 py-2.5 rounded-xl bg-[#8A6820] hover:bg-[#745518] text-white text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Calendar className="w-4 h-4 shrink-0" />
                <span>{t.student.ctaSchedule}</span>
              </button>
              <button
                type="button"
                onClick={() => onOpenKnowledge('')}
                className="min-h-[44px] px-5 sm:px-6 py-2.5 rounded-xl bg-white hover:bg-[#FAF8F3] text-[#1F1D1A] border border-[#DFC994] text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>{t.student.ctaKnowledge}</span>
                <ArrowRight className="w-4 h-4 text-[#8A6820] shrink-0" />
              </button>
            </div>
          </div>

          <div className="lg:col-span-5 relative h-[180px] sm:h-[240px] lg:h-auto lg:min-h-full overflow-hidden bg-[#FAF8F3]">
            {!heroImgErr ? (
              <img
                src={HERO_LOTUS_IMG}
                loading="eager"
                fetchPriority="high"
                decoding="async"
                alt={lang === 'ru' ? 'Белый лотос на тихой воде с золотыми отблесками' : 'White lotus resting on still water with gentle gold reflections'}
                referrerPolicy="no-referrer"
                onError={() => setHeroImgErr(true)}
                className="w-full h-full object-cover object-[76%_50%] scale-125 sm:scale-100 sm:object-right lg:absolute lg:inset-0"
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-white via-[#FAF8F3] to-[#F4E7C3]/40 p-8 text-center">
                <DharmaWheelIcon className="w-16 h-16 text-[#B08938]/70 mb-3" />
                <span className="font-serif text-lg text-[#8A6820]">{t.brand}</span>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Planned Courses & Quick Knowledge Base (Balanced 2-Column Desktop Split) */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Column: My Planned Courses */}
        <div className="lg:col-span-5 rounded-2xl border border-[#EAE3D2] bg-[#FAF8F3]/60 p-5 sm:p-7">
          <div className="flex items-center justify-between gap-4 mb-5">
            <h2 className="font-serif text-2xl font-medium text-[#1F1D1A]">
              {t.student.myCoursesTitle}
            </h2>
            <span className="text-xs font-medium text-[#8A6820] tabular-nums">
              {savedCourses.length}
            </span>
          </div>

          {savedCourses.length === 0 ? (
            <div className="py-5 border-t border-[#EAE3D2]">
              <p className="text-sm text-[#665F54] leading-relaxed mb-5">
                {t.student.myCoursesEmpty}
              </p>
              <button
                type="button"
                onClick={scrollToRegions}
                className="min-h-[44px] w-full sm:w-auto px-4 py-2 rounded-xl bg-white hover:bg-[#FBF6EA] border border-[#DFC994] text-sm font-medium text-[#8A6820] inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap cursor-pointer"
              >
                <Calendar className="w-4 h-4 shrink-0" />
                <span>{t.student.browseSchedule}</span>
              </button>
            </div>
          ) : (
            <div className="divide-y divide-[#EAE3D2] border-t border-[#EAE3D2]">
              {savedCourses.map((course) => (
                <div key={course.id} className="py-4 flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#1F1D1A] tabular-nums">
                      {lang === 'ru' ? course.date : course.date_en}
                    </p>
                    <p className="text-xs text-[#665F54] mt-1">
                      <span>{lang === 'ru' ? course.regionName : course.regionName_en}</span>
                      <span className="mx-1.5" aria-hidden="true">·</span>
                      <span>{lang === 'ru' ? course.type : course.type_en}</span>
                      <span className="mx-1.5" aria-hidden="true">·</span>
                      <span>{lang === 'ru' ? course.forWhom : course.forWhom_en}</span>
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onToggleSaveCourse(course)}
                    aria-label={t.student.removeCourse}
                    className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg text-[#8F877A] hover:text-[#1F1D1A] hover:bg-white transition-colors shrink-0 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right Column: Quick Knowledge Search */}
        <div className="lg:col-span-7 rounded-2xl border border-[#EAE3D2] bg-white p-5 sm:p-7">
          <div className="flex flex-wrap items-baseline justify-between gap-3 mb-5">
            <h2 className="font-serif text-2xl font-medium text-[#1F1D1A]">
              {t.student.quickAnswersTitle}
            </h2>
            <span className="text-xs text-[#8F877A] tabular-nums">
              {filteredQuestions.length} / {questions.length}
            </span>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 mb-5">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#8F877A] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t.student.searchPlaceholder}
                className="w-full min-h-[44px] pl-10 pr-4 py-2.5 rounded-xl bg-[#FAF8F3] border border-[#EAE3D2] text-sm text-[#1F1D1A] placeholder:text-[#8F877A] focus:outline-none focus:border-[#B08938] transition-colors"
              />
            </div>
            <select
              value={regionFilter}
              onChange={(e) => setRegionFilter(e.target.value)}
              aria-label={t.student.allRegions}
              className="min-h-[44px] px-3.5 py-2.5 rounded-xl bg-[#FAF8F3] border border-[#EAE3D2] text-sm text-[#1F1D1A] focus:outline-none focus:border-[#B08938] transition-colors sm:w-48"
            >
              <option value="all">{t.student.allRegions}</option>
              {regions.regions.map((r) => (
                <option key={r.slug} value={r.slug}>
                  {lang === 'ru' ? r.name : r.name_en}
                </option>
              ))}
            </select>
          </div>

          {filteredQuestions.length === 0 ? (
            <p className="py-8 text-center text-sm text-[#665F54]">
              {t.student.noMatches}
            </p>
          ) : (
            <div className="divide-y divide-[#EAE3D2]">
              {filteredQuestions.slice(0, 5).map((q) => (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => onOpenQuestion(q)}
                  className="w-full text-left py-4 group flex items-start justify-between gap-4 hover:bg-[#FAF8F3]/70 -mx-2 px-2 rounded-xl transition-colors cursor-pointer"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5 text-xs text-[#8F877A] mb-1">
                      <span className="text-[#8A6820] font-medium">
                        {getApprovalLabel(q.approval, lang)}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{getCategoryLabel(q.category, lang)}</span>
                    </div>
                    <p className="text-sm font-medium text-[#1F1D1A] group-hover:text-[#8A6820] transition-colors leading-snug">
                      {lang === 'ru' ? q.question : q.question_en}
                    </p>
                    <p className="text-xs text-[#665F54] mt-1 line-clamp-2 leading-relaxed">
                      {lang === 'ru' ? q.answer : q.answer_en}
                    </p>
                  </div>
                  <ArrowRight className="w-4 h-4 text-[#B08938] shrink-0 mt-5 opacity-60 group-hover:opacity-100 group-hover:translate-x-0.5 transition-all" />
                </button>
              ))}
            </div>
          )}

          {filteredQuestions.length > 5 && (
            <div className="pt-4 mt-2 border-t border-[#EAE3D2]">
              <button
                type="button"
                onClick={() => onOpenKnowledge(search)}
                className="min-h-[44px] w-full sm:w-auto px-5 py-2 rounded-xl border border-[#DFC994] hover:bg-[#FBF6EA] text-sm font-medium text-[#8A6820] inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap cursor-pointer"
              >
                <span>{t.student.showAllAnswers(filteredQuestions.length)}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </section>

      {/* Regional Centers, Schedules & Group Meditation */}
      <section id="regions-directory" className="scroll-mt-20">
        <div className="mb-6">
          <h2 className="font-serif text-3xl font-medium text-[#1F1D1A]">
            {t.student.regionsTitle}
          </h2>
          <p className="text-sm text-[#665F54] mt-1.5 max-w-2xl">
            {t.student.regionsSubtitle}
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {regions.regions.map((r) => {
            const regionTitle = lang === 'ru' ? r.name : r.name_en;
            const courseNote = lang === 'ru' ? r.courses?.note : r.courses?.note_en || r.courses?.note;
            const regNote = lang === 'ru' ? r.courses?.registration_note : r.courses?.registration_note_en || r.courses?.registration_note;
            const nextDates = lang === 'ru' ? r.courses?.dates : r.courses?.dates_en || r.courses?.dates;

            return (
              <article
                key={r.slug}
                className="rounded-2xl border border-[#EAE3D2] bg-white p-5 sm:p-7 flex flex-col justify-between gap-6"
              >
                <div className="space-y-5">
                  <div>
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <h3 className="font-serif text-2xl font-medium text-[#1F1D1A]">
                        {regionTitle}
                      </h3>
                      {r.traditions?.since && (
                        <span className="text-xs text-[#8F877A] tabular-nums">
                          {lang === 'ru' ? `с ${r.traditions.since} года` : `since ${r.traditions.since}`}
                        </span>
                      )}
                    </div>
                    {nextDates && (
                      <p className="text-sm font-medium text-[#8A6820] mt-2 tabular-nums">
                        {nextDates}
                      </p>
                    )}
                    {courseNote && (
                      <p className="text-sm text-[#665F54] mt-2 leading-relaxed">
                        {courseNote}
                      </p>
                    )}
                  </div>

                  {/* Interactive Course Schedule List */}
                  {r.courses?.schedule && r.courses.schedule.length > 0 && (
                    <div className="pt-4 border-t border-[#EAE3D2]">
                      <p className="text-xs font-semibold text-[#8A6820] mb-3">
                        {t.student.upcomingSchedule}
                      </p>
                      <div className="divide-y divide-[#F0EAD9]">
                        {r.courses.schedule.map((item, idx) => {
                          const cid = `${r.slug}-${idx}`;
                          const isSaved = savedIds.has(cid);
                          return (
                            <div
                              key={cid}
                              className="py-2.5 flex items-center justify-between gap-3"
                            >
                              <div className="min-w-0">
                                <p className="text-sm font-medium text-[#1F1D1A] tabular-nums">
                                  {lang === 'ru' ? item.date : item.date_en}
                                </p>
                                <p className="text-xs text-[#665F54] mt-0.5">
                                  <span className={item.isMain ? 'text-[#8A6820] font-medium' : ''}>
                                    {lang === 'ru' ? item.type : item.type_en}
                                  </span>
                                  <span className="mx-1.5" aria-hidden="true">·</span>
                                  <span>{lang === 'ru' ? item.for : item.for_en}</span>
                                </p>
                              </div>
                              <button
                                type="button"
                                aria-label={isSaved ? t.student.savedBadge : t.student.saveCourse}
                                onClick={() =>
                                  onToggleSaveCourse({
                                    id: cid,
                                    regionSlug: r.slug,
                                    regionName: r.name,
                                    regionName_en: r.name_en,
                                    date: item.date,
                                    date_en: item.date_en,
                                    type: item.type,
                                    type_en: item.type_en,
                                    forWhom: item.for,
                                    forWhom_en: item.for_en,
                                  })
                                }
                                className={`min-h-[44px] min-w-[44px] sm:min-w-0 px-2.5 sm:px-3 py-1.5 rounded-xl text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                                  isSaved
                                    ? 'bg-[#FBF6EA] text-[#8A6820] border border-[#DFC994]'
                                    : 'text-[#665F54] hover:text-[#1F1D1A] hover:bg-[#FAF8F3] border border-[#EAE3D2]'
                                }`}
                              >
                                {isSaved ? (
                                  <>
                                    <BookmarkCheck className="w-4 h-4 sm:w-3.5 sm:h-3.5 shrink-0" />
                                    <span className="hidden sm:inline">{t.student.savedBadge}</span>
                                  </>
                                ) : (
                                  <>
                                    <Bookmark className="w-4 h-4 sm:w-3.5 sm:h-3.5 shrink-0" />
                                    <span className="hidden sm:inline">{t.student.saveCourse}</span>
                                  </>
                                )}
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Venue & Group Meditation Details */}
                  {r.venue && (
                    <div className="pt-4 border-t border-[#EAE3D2]">
                      <p className="text-xs font-semibold text-[#8A6820] mb-1.5 flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5" />
                        <span>{t.student.venueTitle}</span>
                      </p>
                      <p className="text-sm text-[#1F1D1A] font-medium">
                        {lang === 'ru' ? r.venue.name : r.venue.name_en}
                      </p>
                      <p className="text-xs text-[#665F54] mt-1">
                        {lang === 'ru'
                          ? `${r.venue.location} · ${r.venue.distance}`
                          : `${r.venue.location_en} · ${r.venue.distance_en}`}
                      </p>
                    </div>
                  )}

                  {r.old_students?.group_meditation && (
                    <div className="pt-4 border-t border-[#EAE3D2]">
                      <p className="text-xs font-semibold text-[#8A6820] mb-1.5">
                        {t.student.groupMeditationTitle}
                      </p>
                      <p className="text-sm text-[#1F1D1A] tabular-nums">
                        {lang === 'ru'
                          ? `${r.old_students.group_meditation.weekday}, ${r.old_students.group_meditation.time}`
                          : `${r.old_students.group_meditation.weekday_en}, ${r.old_students.group_meditation.time}`}
                      </p>
                      <p className="text-xs text-[#665F54] mt-1">
                        {lang === 'ru'
                          ? r.old_students.group_meditation.address
                          : r.old_students.group_meditation.address_en}
                      </p>
                      <p className="text-xs text-[#8F877A] mt-1">
                        {lang === 'ru'
                          ? r.old_students.group_meditation.note
                          : r.old_students.group_meditation.note_en}
                      </p>
                    </div>
                  )}

                  {r.contacts && (
                    <div className="pt-4 border-t border-[#EAE3D2] text-xs text-[#665F54] space-y-1 tabular-nums">
                      <p className="font-semibold text-[#8A6820] mb-1.5">
                        {t.student.organizersTitle}
                      </p>
                      {r.contacts.organizer_1 && (
                        <p>{lang === 'ru' ? r.contacts.organizer_1 : r.contacts.organizer_1_en}</p>
                      )}
                      {r.contacts.organizer_2 && (
                        <p>{lang === 'ru' ? r.contacts.organizer_2 : r.contacts.organizer_2_en}</p>
                      )}
                      {r.contacts.course_phone && (
                        <p>
                          {t.student.coursePhoneLabel}: {r.contacts.course_phone}
                          <span className="text-[#8F877A]">
                            {' '}
                            ({lang === 'ru' ? r.contacts.course_phone_note : r.contacts.course_phone_note_en})
                          </span>
                        </p>
                      )}
                      {r.contacts.email && <p>{r.contacts.email}</p>}
                    </div>
                  )}

                  {regNote && (
                    <p className="text-xs text-[#8F877A] leading-relaxed">{regNote}</p>
                  )}
                </div>

                {/* Action Links */}
                <div className="pt-4 border-t border-[#EAE3D2] flex flex-wrap items-center gap-2.5 sm:gap-3">
                  {r.courses?.registration_url && (
                    <a
                      href={r.courses.registration_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="min-h-[44px] w-full sm:w-auto px-4 py-2 rounded-xl bg-[#8A6820] hover:bg-[#745518] text-white text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <span>{t.student.registerBtn}</span>
                      <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                    </a>
                  )}
                  {r.community?.vk && (
                    <a
                      href={r.community.vk}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="min-h-[44px] w-full sm:w-auto max-w-full px-4 py-2 rounded-xl bg-[#FAF8F3] hover:bg-[#FBF6EA] border border-[#EAE3D2] text-[#1F1D1A] text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <span className="truncate">
                        {t.student.vkCommunity}
                        {r.community.followers ? ` · ${t.student.followers(r.community.followers)}` : ''}
                      </span>
                      <ExternalLink className="w-3.5 h-3.5 text-[#8A6820] shrink-0" />
                    </a>
                  )}
                  {r.community?.telegram && (
                    <a
                      href={r.community.telegram}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="min-h-[44px] w-full sm:w-auto px-4 py-2 rounded-xl bg-[#FAF8F3] hover:bg-[#FBF6EA] border border-[#EAE3D2] text-[#1F1D1A] text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <span>{t.student.tgCommunity}</span>
                      <ExternalLink className="w-3.5 h-3.5 text-[#8A6820] shrink-0" />
                    </a>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Ask an Organizer Section */}
      <section className="rounded-2xl sm:rounded-3xl border border-[#EAE3D2] bg-[#FAF8F3]/70 overflow-hidden">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-4 relative h-[180px] sm:h-[220px] lg:h-auto lg:min-h-full bg-white">
            {!bellImgErr ? (
              <img
                src={BELL_GOLD_IMG}
                loading="lazy"
                decoding="async"
                alt={lang === 'ru' ? 'Золотая поющая чаша и гладкий белый камень на льне' : 'Antique gold singing bowl and smooth white river stone on linen'}
                referrerPolicy="no-referrer"
                onError={() => setBellImgErr(true)}
                className="w-full h-full object-cover lg:absolute lg:inset-0"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center bg-[#FAF8F3]">
                <DharmaWheelIcon className="w-14 h-14 text-[#B08938]/60" />
              </div>
            )}
          </div>
          <form onSubmit={handleSendAsk} className="lg:col-span-8 p-5 sm:p-8 lg:p-10 flex flex-col justify-center">
            <h2 className="font-serif text-2xl sm:text-3xl font-medium text-[#1F1D1A]">
              {t.student.askTitle}
            </h2>
            <p className="text-sm text-[#665F54] mt-1.5 mb-5 max-w-xl leading-relaxed">
              {t.student.askSubtitle}
            </p>
            <textarea
              rows={3}
              value={askText}
              onChange={(e) => setAskText(e.target.value)}
              placeholder={t.student.askPlaceholder}
              className="w-full p-3.5 sm:p-4 rounded-xl bg-white border border-[#EAE3D2] text-sm text-[#1F1D1A] placeholder:text-[#8F877A] focus:outline-none focus:border-[#B08938] transition-colors resize-y"
            />
            <div className="mt-4 flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3 sm:gap-4">
              <button
                type="submit"
                disabled={asking || !askText.trim()}
                className="min-h-[44px] w-full sm:w-auto px-6 py-2.5 rounded-xl bg-[#8A6820] hover:bg-[#745518] disabled:opacity-45 text-white text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap cursor-pointer disabled:cursor-not-allowed"
              >
                <Send className="w-4 h-4 shrink-0" />
                <span>{asking ? t.student.askSending : t.student.askSubmit}</span>
              </button>
              {askStatus && (
                <p className="text-sm text-[#4A6B41] inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{askStatus.text}</span>
                </p>
              )}
            </div>
          </form>
        </div>
      </section>
    </div>
  );
}
