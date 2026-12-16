import { useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, CheckCircle2, Clock, ExternalLink, HelpCircle, Search } from 'lucide-react';
import { getApprovalLabel, getCategoryLabel, UI } from '../i18n/translations';
import type { BilingualQuestion, Lang, RegionsPayload } from '../types';

interface KnowledgeViewProps {
  lang: Lang;
  questions: BilingualQuestion[];
  regions: RegionsPayload;
  selectedQuestion: BilingualQuestion | null;
  onSelectQuestion: (q: BilingualQuestion | null) => void;
  initialSearch?: string;
}

export function KnowledgeView({
  lang,
  questions,
  regions,
  selectedQuestion,
  onSelectQuestion,
  initialSearch = '',
}: KnowledgeViewProps) {
  const t = UI[lang];
  const [search, setSearch] = useState(initialSearch);
  const [region, setRegion] = useState('all');
  const [category, setCategory] = useState('all');

  const categories = useMemo(
    () => [...new Set(questions.map((q) => q.category))].sort(),
    [questions]
  );

  const filteredQuestions = useMemo(() => {
    const qLower = search.trim().toLowerCase();
    return questions.filter((q) => {
      const matchRegion = region === 'all' || q.region === region || q.region === 'all';
      const matchCategory = category === 'all' || q.category === category;
      if (!matchRegion || !matchCategory) return false;
      if (!qLower) return true;
      return (
        q.question.toLowerCase().includes(qLower) ||
        q.answer.toLowerCase().includes(qLower) ||
        q.question_en.toLowerCase().includes(qLower) ||
        q.answer_en.toLowerCase().includes(qLower)
      );
    });
  }, [questions, region, category, search]);

  const relatedQuestions = useMemo(() => {
    if (!selectedQuestion) return [];
    return questions
      .filter((q) => q.id !== selectedQuestion.id && q.category === selectedQuestion.category)
      .slice(0, 3);
  }, [questions, selectedQuestion]);

  const renderStatusIcon = (approval: string) => {
    if (approval === 'official') return <CheckCircle2 className="w-3.5 h-3.5 text-[#4A6B41]" />;
    if (approval === 'needs_approval') return <Clock className="w-3.5 h-3.5 text-[#8A6820]" />;
    return <HelpCircle className="w-3.5 h-3.5 text-[#8F877A]" />;
  };

  if (selectedQuestion) {
    const regionObj = regions.regions.find((r) => r.slug === selectedQuestion.region);
    const regionLabel = regionObj
      ? lang === 'ru'
        ? regionObj.name
        : regionObj.name_en
      : t.knowledge.allRegions;

    return (
      <div className="max-w-3xl mx-auto space-y-8">
        <button
          type="button"
          onClick={() => onSelectQuestion(null)}
          className="min-h-[44px] inline-flex items-center gap-2 text-sm font-medium text-[#8A6820] hover:text-[#745518] transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{t.knowledge.backToList}</span>
        </button>

        <article className="rounded-3xl border border-[#EAE3D2] bg-white p-6 sm:p-10">
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#665F54] mb-4">
            <span className="inline-flex items-center gap-1.5 font-medium text-[#1F1D1A]">
              {renderStatusIcon(selectedQuestion.approval)}
              <span>{getApprovalLabel(selectedQuestion.approval, lang)}</span>
            </span>
            <span aria-hidden="true">·</span>
            <span>{getCategoryLabel(selectedQuestion.category, lang)}</span>
            <span aria-hidden="true">·</span>
            <span>{regionLabel}</span>
          </div>

          <h1 className="font-serif text-3xl sm:text-4xl font-medium text-[#1F1D1A] leading-tight mb-6">
            {lang === 'ru' ? selectedQuestion.question : selectedQuestion.question_en}
          </h1>

          <div className="text-base text-[#2E2A25] leading-[1.78] whitespace-pre-line max-w-[68ch]">
            {lang === 'ru' ? selectedQuestion.answer : selectedQuestion.answer_en}
          </div>

          {selectedQuestion.needs_organizer && (
            <div className="mt-8 p-4 rounded-2xl bg-[#FBF6EA] border border-[#DFC994] text-sm text-[#6E5218]">
              {t.knowledge.organizerNotice}
            </div>
          )}

          <div className="mt-8 pt-6 border-t border-[#EAE3D2] flex flex-wrap items-center justify-between gap-4 text-xs text-[#8F877A]">
            {selectedQuestion.source ? (
              <div className="flex items-center gap-1.5 min-w-0">
                <span>{t.knowledge.sourceLabel}:</span>
                {selectedQuestion.source.startsWith('http') ? (
                  <a
                    href={selectedQuestion.source}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[#8A6820] hover:underline inline-flex items-center gap-1 truncate"
                  >
                    <span className="truncate">{selectedQuestion.source}</span>
                    <ExternalLink className="w-3 h-3 shrink-0" />
                  </a>
                ) : (
                  <span className="text-[#665F54]">{selectedQuestion.source}</span>
                )}
              </div>
            ) : (
              <span />
            )}
            <span className="tabular-nums">
              {t.knowledge.updatedLabel}: {selectedQuestion.updated}
            </span>
          </div>
        </article>

        {relatedQuestions.length > 0 && (
          <section>
            <h2 className="font-serif text-2xl font-medium text-[#1F1D1A] mb-4">
              {t.knowledge.relatedTitle}
            </h2>
            <div className="grid grid-cols-1 gap-3">
              {relatedQuestions.map((rq) => (
                <button
                  key={rq.id}
                  type="button"
                  onClick={() => onSelectQuestion(rq)}
                  className="w-full text-left p-5 rounded-2xl border border-[#EAE3D2] bg-white hover:border-[#DFC994] hover:bg-[#FAF8F3]/60 transition-colors flex items-center justify-between gap-4 cursor-pointer"
                >
                  <span className="text-sm font-medium text-[#1F1D1A]">
                    {lang === 'ru' ? rq.question : rq.question_en}
                  </span>
                  <ArrowRight className="w-4 h-4 text-[#B08938] shrink-0" />
                </button>
              ))}
            </div>
          </section>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="max-w-2xl">
        <h1 className="font-serif text-4xl font-medium text-[#1F1D1A]">
          {t.knowledge.title}
        </h1>
        <p className="text-sm sm:text-base text-[#665F54] mt-2 leading-relaxed">
          {t.knowledge.subtitle}
        </p>
      </div>

      {/* Search & Region Filter Bar */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#8F877A] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t.knowledge.searchPlaceholder}
            className="w-full min-h-[44px] pl-10 pr-4 py-2.5 rounded-xl bg-white border border-[#EAE3D2] text-sm text-[#1F1D1A] placeholder:text-[#8F877A] focus:outline-none focus:border-[#B08938] transition-colors"
          />
        </div>
        <select
          value={region}
          onChange={(e) => setRegion(e.target.value)}
          aria-label={t.knowledge.allRegions}
          className="min-h-[44px] px-4 py-2.5 rounded-xl bg-white border border-[#EAE3D2] text-sm text-[#1F1D1A] focus:outline-none focus:border-[#B08938] transition-colors sm:w-56"
        >
          <option value="all">{t.knowledge.allRegions}</option>
          {regions.regions.map((r) => (
            <option key={r.slug} value={r.slug}>
              {lang === 'ru' ? r.name : r.name_en}
            </option>
          ))}
        </select>
      </div>

      {/* Interactive Category Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 -mx-4 px-4 sm:mx-0 sm:px-0 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <button
          type="button"
          onClick={() => setCategory('all')}
          className={`min-h-[44px] px-4 py-2 rounded-xl text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            category === 'all'
              ? 'bg-[#8A6820] text-white'
              : 'bg-[#FAF8F3] text-[#665F54] hover:text-[#1F1D1A] border border-[#EAE3D2]'
          }`}
        >
          {t.knowledge.allCategories}
        </button>
        {categories.map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => setCategory(c)}
            className={`min-h-[44px] px-4 py-2 rounded-xl text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              category === c
                ? 'bg-[#8A6820] text-white'
                : 'bg-[#FAF8F3] text-[#665F54] hover:text-[#1F1D1A] border border-[#EAE3D2]'
            }`}
          >
            {getCategoryLabel(c, lang)}
          </button>
        ))}
      </div>

      <p className="text-xs text-[#8F877A] tabular-nums">
        {t.knowledge.resultsCount(filteredQuestions.length)}
      </p>

      {/* Questions Grid */}
      {filteredQuestions.length === 0 ? (
        <div className="rounded-2xl border border-[#EAE3D2] bg-[#FAF8F3]/60 p-10 text-center">
          <p className="text-sm text-[#665F54] mb-4">{t.knowledge.empty}</p>
          <button
            type="button"
            onClick={() => {
              setSearch('');
              setRegion('all');
              setCategory('all');
            }}
            className="min-h-[44px] px-5 py-2 rounded-xl bg-white border border-[#DFC994] text-sm font-medium text-[#8A6820] hover:bg-[#FBF6EA] transition-colors cursor-pointer"
          >
            {t.knowledge.resetFilters}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredQuestions.map((q) => (
            <button
              key={q.id}
              type="button"
              onClick={() => onSelectQuestion(q)}
              className="text-left rounded-2xl border border-[#EAE3D2] bg-white hover:border-[#DFC994] p-6 flex flex-col justify-between gap-4 transition-colors group cursor-pointer"
            >
              <div>
                <div className="flex flex-wrap items-center gap-1.5 text-xs text-[#8F877A] mb-2">
                  <span className="inline-flex items-center gap-1 font-medium text-[#665F54]">
                    {renderStatusIcon(q.approval)}
                    <span>{getApprovalLabel(q.approval, lang)}</span>
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{getCategoryLabel(q.category, lang)}</span>
                </div>
                <h2 className="font-serif text-xl font-medium text-[#1F1D1A] group-hover:text-[#8A6820] transition-colors leading-snug">
                  {lang === 'ru' ? q.question : q.question_en}
                </h2>
                <p className="text-sm text-[#665F54] mt-2 line-clamp-3 leading-relaxed">
                  {lang === 'ru' ? q.answer : q.answer_en}
                </p>
              </div>
              <span className="text-xs font-medium text-[#8A6820] inline-flex items-center gap-1">
                <span>{t.student.readFull}</span>
                <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
