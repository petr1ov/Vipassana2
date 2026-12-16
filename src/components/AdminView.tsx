import { useMemo, useState } from 'react';
import { CheckCircle2, Clock, HelpCircle, Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import { deleteQuestionApi, saveQuestionApi } from '../api';
import { getApprovalLabel, getCategoryLabel, UI } from '../i18n/translations';
import type { BilingualQuestion, Lang, RegionsPayload, StatsPayload } from '../types';

interface AdminViewProps {
  lang: Lang;
  questions: BilingualQuestion[];
  regions: RegionsPayload;
  stats: StatsPayload;
  onReload: () => Promise<void>;
}

type AdminTab = 'questions' | 'regions' | 'stats';

interface QuestionDraft extends BilingualQuestion {
  _isNew?: boolean;
}

export function AdminView({ lang, questions, regions, stats, onReload }: AdminViewProps) {
  const t = UI[lang];
  const [tab, setTab] = useState<AdminTab>('questions');
  const [search, setSearch] = useState('');
  const [draft, setDraft] = useState<QuestionDraft | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [flashMsg, setFlashMsg] = useState('');

  const categories = useMemo(
    () => [...new Set(questions.map((q) => q.category))].sort(),
    [questions]
  );

  const filtered = useMemo(() => {
    const s = search.trim().toLowerCase();
    if (!s) return questions;
    return questions.filter(
      (q) =>
        q.id.toLowerCase().includes(s) ||
        q.question.toLowerCase().includes(s) ||
        q.question_en.toLowerCase().includes(s)
    );
  }, [questions, search]);

  const showFlash = (text: string) => {
    setFlashMsg(text);
    setTimeout(() => setFlashMsg(''), 3000);
  };

  const openNew = () => {
    setDraft({
      _isNew: true,
      id: '',
      region: 'all',
      category: categories[0] || 'А_основы',
      question: '',
      answer: '',
      question_en: '',
      answer_en: '',
      source: '',
      approval: 'official',
      needs_organizer: false,
      updated: new Date().toISOString().slice(0, 10),
    });
  };

  const openEdit = (q: BilingualQuestion) => {
    setDraft({ ...q, _isNew: false });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft) return;
    if (!draft.question.trim()) {
      showFlash(t.admin.validationQuestion);
      return;
    }
    setBusy(true);
    try {
      await saveQuestionApi(draft);
      showFlash(draft._isNew ? t.admin.addedFlash : t.admin.savedFlash);
      setDraft(null);
      await onReload();
    } catch (err) {
      showFlash(err instanceof Error ? err.message : 'Error');
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!confirmDeleteId) return;
    setBusy(true);
    try {
      await deleteQuestionApi(confirmDeleteId);
      showFlash(t.admin.deletedFlash);
      setConfirmDeleteId(null);
      await onReload();
    } catch (err) {
      showFlash(err instanceof Error ? err.message : 'Error');
    } finally {
      setBusy(false);
    }
  };

  const renderStatusIcon = (approval: string) => {
    if (approval === 'official') return <CheckCircle2 className="w-3.5 h-3.5 text-[#4A6B41]" />;
    if (approval === 'needs_approval') return <Clock className="w-3.5 h-3.5 text-[#8A6820]" />;
    return <HelpCircle className="w-3.5 h-3.5 text-[#8F877A]" />;
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="max-w-2xl">
          <h1 className="font-serif text-3xl sm:text-4xl font-medium text-[#1F1D1A]">{t.admin.title}</h1>
          <p className="text-sm sm:text-base text-[#665F54] mt-2">{t.admin.subtitle}</p>
        </div>

        {/* Segmented Admin Sub-tabs */}
        <div className="w-full sm:w-auto grid grid-cols-3 sm:inline-flex items-center p-1 rounded-xl bg-[#FAF8F3] border border-[#EAE3D2]">
          {(['questions', 'regions', 'stats'] as AdminTab[]).map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setTab(item)}
              className={`min-h-[40px] px-2.5 sm:px-4 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap text-center cursor-pointer ${
                tab === item
                  ? 'bg-white text-[#8A6820] shadow-xs border border-[#EAE3D2]'
                  : 'text-[#665F54] hover:text-[#1F1D1A]'
              }`}
            >
              {t.admin.tabs[item]}
            </button>
          ))}
        </div>
      </div>

      {flashMsg && (
        <div className="p-3.5 rounded-xl bg-[#FBF6EA] border border-[#DFC994] text-sm text-[#6E5218] font-medium">
          {flashMsg}
        </div>
      )}

      {/* QUESTIONS TAB */}
      {tab === 'questions' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-[#8F877A] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t.admin.searchPlaceholder}
                className="w-full min-h-[44px] pl-10 pr-4 py-2 rounded-xl bg-white border border-[#EAE3D2] text-sm text-[#1F1D1A] placeholder:text-[#8F877A] focus:outline-none focus:border-[#B08938]"
              />
            </div>
            <button
              type="button"
              onClick={openNew}
              className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#8A6820] hover:bg-[#745518] text-white text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{t.admin.addQuestion}</span>
            </button>
          </div>

          <div className="rounded-2xl border border-[#EAE3D2] bg-white overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#EAE3D2] bg-[#FAF8F3]/80 text-xs font-semibold text-[#665F54]">
                    <th className="py-3.5 px-4 w-20 hidden sm:table-cell">{t.admin.colId}</th>
                    <th className="py-3.5 px-3 sm:px-4">{t.admin.colQuestion}</th>
                    <th className="py-3.5 px-4 hidden md:table-cell">{t.admin.colCategory}</th>
                    <th className="py-3.5 px-4 hidden sm:table-cell">{t.admin.colStatus}</th>
                    <th className="py-3.5 px-3 sm:px-4 text-right w-24 sm:w-28">{t.admin.colActions}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F0EAD9] text-sm">
                  {filtered.map((q) => (
                    <tr key={q.id} className="hover:bg-[#FAF8F3]/60 transition-colors">
                      <td className="py-3.5 px-4 font-mono text-xs text-[#8F877A] tabular-nums hidden sm:table-cell">
                        {q.id}
                      </td>
                      <td className="py-3.5 px-3 sm:px-4 max-w-0 sm:max-w-none w-full">
                        <p className="font-medium text-[#1F1D1A] line-clamp-2 sm:line-clamp-1 leading-snug">
                          {lang === 'ru' ? q.question : q.question_en}
                        </p>
                        <p className="text-xs text-[#8F877A] line-clamp-1 mt-0.5">
                          <span className="sm:hidden font-mono mr-1.5">{q.id} ·</span>
                          {lang === 'ru' ? q.question_en : q.question}
                        </p>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-[#665F54] hidden md:table-cell whitespace-nowrap">
                        {getCategoryLabel(q.category, lang)}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-[#665F54] hidden sm:table-cell whitespace-nowrap">
                        <span className="inline-flex items-center gap-1.5">
                          {renderStatusIcon(q.approval)}
                          <span>{getApprovalLabel(q.approval, lang)}</span>
                        </span>
                      </td>
                      <td className="py-3.5 px-2 sm:px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-0.5 sm:gap-1">
                          <button
                            type="button"
                            onClick={() => openEdit(q)}
                            disabled={busy}
                            aria-label={t.admin.edit}
                            className="min-h-[44px] min-w-[44px] sm:min-h-[38px] sm:min-w-[38px] inline-flex items-center justify-center rounded-lg text-[#665F54] hover:text-[#8A6820] hover:bg-[#FBF6EA] transition-colors cursor-pointer"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(q.id)}
                            disabled={busy}
                            aria-label={t.admin.delete}
                            className="min-h-[44px] min-w-[44px] sm:min-h-[38px] sm:min-w-[38px] inline-flex items-center justify-center rounded-lg text-[#8F877A] hover:text-[#A13A3A] hover:bg-[#FDF2F2] transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* REGIONS TAB */}
      {tab === 'regions' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {regions.regions.map((r) => (
            <div key={r.slug} className="rounded-2xl border border-[#EAE3D2] bg-white p-6 space-y-2.5">
              <div className="flex items-baseline justify-between gap-2">
                <h2 className="font-serif text-2xl font-medium text-[#1F1D1A]">
                  {lang === 'ru' ? r.name : r.name_en}
                </h2>
                <span className="font-mono text-xs text-[#8F877A]">{r.slug}</span>
              </div>
              <p className="text-sm text-[#8A6820] font-medium">
                {t.admin.regionCourseLabel}:{' '}
                {(lang === 'ru' ? r.courses?.dates : r.courses?.dates_en) || t.admin.regionNoDates}
              </p>
              <p className="text-sm text-[#665F54] leading-relaxed">
                {lang === 'ru' ? r.courses?.note : r.courses?.note_en || r.courses?.note}
              </p>
              {r.organizer_contact?.email && (
                <p className="text-xs text-[#8F877A] pt-2 border-t border-[#F0EAD9]">
                  {t.admin.regionOrgLabel}: {r.organizer_contact.email}
                </p>
              )}
            </div>
          ))}
        </div>
      )}

      {/* STATS TAB */}
      {tab === 'stats' && (
        <div className="space-y-8">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="rounded-2xl border border-[#EAE3D2] bg-white p-5">
              <p className="text-xs text-[#665F54]">{t.admin.statsTotal}</p>
              <p className="font-serif text-4xl font-semibold text-[#1F1D1A] mt-2 tabular-nums">
                {stats.totalQuestions}
              </p>
            </div>
            <div className="rounded-2xl border border-[#EAE3D2] bg-white p-5">
              <p className="text-xs text-[#665F54]">{t.admin.statsOfficial}</p>
              <p className="font-serif text-4xl font-semibold text-[#8A6820] mt-2 tabular-nums">
                {stats.byApproval.official}
              </p>
            </div>
            <div className="rounded-2xl border border-[#EAE3D2] bg-white p-5">
              <p className="text-xs text-[#665F54]">{t.admin.statsPending}</p>
              <p className="font-serif text-4xl font-semibold text-[#1F1D1A] mt-2 tabular-nums">
                {stats.byApproval.needs_approval}
              </p>
            </div>
            <div className="rounded-2xl border border-[#EAE3D2] bg-white p-5">
              <p className="text-xs text-[#665F54]">{t.admin.statsDraft}</p>
              <p className="font-serif text-4xl font-semibold text-[#665F54] mt-2 tabular-nums">
                {stats.byApproval.none}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="rounded-2xl border border-[#EAE3D2] bg-white p-6">
              <h2 className="font-serif text-2xl font-medium text-[#1F1D1A] mb-5">
                {t.admin.statsByCategory}
              </h2>
              <div className="space-y-4">
                {Object.entries(stats.byCategory)
                  .sort(([, a], [, b]) => b - a)
                  .map(([cat, count]) => {
                    const pct = Math.round((count / Math.max(1, stats.totalQuestions)) * 100);
                    return (
                      <div key={cat}>
                        <div className="flex items-center justify-between text-sm mb-1.5">
                          <span className="text-[#1F1D1A]">{getCategoryLabel(cat, lang)}</span>
                          <span className="font-medium text-[#8A6820] tabular-nums">{count}</span>
                        </div>
                        <div className="h-1.5 rounded-full bg-[#F5F1E7] overflow-hidden">
                          <div
                            className="h-full rounded-full bg-[#B08938]"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
              </div>
            </div>

            <div className="rounded-2xl border border-[#EAE3D2] bg-white p-6">
              <h2 className="font-serif text-2xl font-medium text-[#1F1D1A] mb-5">
                {t.admin.statsRecent}
              </h2>
              <div className="divide-y divide-[#F0EAD9]">
                {(stats.recentUpdates || []).map((u) => (
                  <div key={u.id} className="py-3 flex items-center justify-between gap-4">
                    <span className="text-sm text-[#1F1D1A] line-clamp-1">
                      {lang === 'en' && u.question_en ? u.question_en : u.question}
                    </span>
                    <span className="text-xs text-[#8F877A] tabular-nums shrink-0">{u.date}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* BILINGUAL EDIT / CREATE MODAL */}
      {draft && (
        <div
          className="fixed inset-0 z-50 bg-black/35 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleSave}
            className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-3xl bg-white border border-[#EAE3D2] p-6 sm:p-8 shadow-xl space-y-5"
          >
            <div className="flex items-center justify-between gap-4">
              <h3 className="font-serif text-2xl font-medium text-[#1F1D1A]">
                {draft._isNew ? t.admin.modalNew : t.admin.modalEdit(draft.id)}
              </h3>
              <button
                type="button"
                onClick={() => setDraft(null)}
                aria-label={t.admin.cancel}
                className="min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center text-[#665F54] hover:bg-[#FAF8F3] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#665F54] mb-1.5">
                  {t.admin.fieldQuestionRu}
                </label>
                <input
                  value={draft.question}
                  onChange={(e) => setDraft({ ...draft, question: e.target.value })}
                  className="w-full min-h-[42px] px-3.5 py-2 rounded-xl bg-[#FAF8F3] border border-[#EAE3D2] text-sm focus:outline-none focus:border-[#B08938]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#665F54] mb-1.5">
                  {t.admin.fieldQuestionEn}
                </label>
                <input
                  value={draft.question_en}
                  onChange={(e) => setDraft({ ...draft, question_en: e.target.value })}
                  className="w-full min-h-[42px] px-3.5 py-2 rounded-xl bg-[#FAF8F3] border border-[#EAE3D2] text-sm focus:outline-none focus:border-[#B08938]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#665F54] mb-1.5">
                  {t.admin.fieldAnswerRu}
                </label>
                <textarea
                  rows={5}
                  value={draft.answer}
                  onChange={(e) => setDraft({ ...draft, answer: e.target.value })}
                  className="w-full p-3.5 rounded-xl bg-[#FAF8F3] border border-[#EAE3D2] text-sm focus:outline-none focus:border-[#B08938]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#665F54] mb-1.5">
                  {t.admin.fieldAnswerEn}
                </label>
                <textarea
                  rows={5}
                  value={draft.answer_en}
                  onChange={(e) => setDraft({ ...draft, answer_en: e.target.value })}
                  className="w-full p-3.5 rounded-xl bg-[#FAF8F3] border border-[#EAE3D2] text-sm focus:outline-none focus:border-[#B08938]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#665F54] mb-1.5">
                  {t.admin.fieldCategory}
                </label>
                <select
                  value={draft.category}
                  onChange={(e) => setDraft({ ...draft, category: e.target.value })}
                  className="w-full min-h-[42px] px-3 rounded-xl bg-[#FAF8F3] border border-[#EAE3D2] text-sm focus:outline-none focus:border-[#B08938]"
                >
                  {categories.map((c) => (
                    <option key={c} value={c}>
                      {getCategoryLabel(c, lang)}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#665F54] mb-1.5">
                  {t.admin.fieldRegion}
                </label>
                <select
                  value={draft.region}
                  onChange={(e) => setDraft({ ...draft, region: e.target.value })}
                  className="w-full min-h-[42px] px-3 rounded-xl bg-[#FAF8F3] border border-[#EAE3D2] text-sm focus:outline-none focus:border-[#B08938]"
                >
                  <option value="all">{t.knowledge.allRegions}</option>
                  {regions.regions.map((r) => (
                    <option key={r.slug} value={r.slug}>
                      {lang === 'ru' ? r.name : r.name_en}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#665F54] mb-1.5">
                  {t.admin.fieldStatus}
                </label>
                <select
                  value={draft.approval}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      approval: e.target.value as BilingualQuestion['approval'],
                    })
                  }
                  className="w-full min-h-[42px] px-3 rounded-xl bg-[#FAF8F3] border border-[#EAE3D2] text-sm focus:outline-none focus:border-[#B08938]"
                >
                  <option value="official">{getApprovalLabel('official', lang)}</option>
                  <option value="needs_approval">{getApprovalLabel('needs_approval', lang)}</option>
                  <option value="none">{getApprovalLabel('none', lang)}</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
              <div>
                <label className="block text-xs font-medium text-[#665F54] mb-1.5">
                  {t.admin.fieldSource}
                </label>
                <input
                  value={draft.source}
                  onChange={(e) => setDraft({ ...draft, source: e.target.value })}
                  className="w-full min-h-[42px] px-3.5 py-2 rounded-xl bg-[#FAF8F3] border border-[#EAE3D2] text-sm focus:outline-none focus:border-[#B08938]"
                />
              </div>
              <label className="flex items-center gap-2.5 text-sm text-[#1F1D1A] pt-5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={draft.needs_organizer}
                  onChange={(e) => setDraft({ ...draft, needs_organizer: e.target.checked })}
                  className="w-4 h-4 accent-[#8A6820]"
                />
                <span>{t.admin.fieldNeedsOrg}</span>
              </label>
            </div>

            <div className="pt-4 border-t border-[#EAE3D2] flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setDraft(null)}
                className="min-h-[44px] px-5 py-2 rounded-xl border border-[#EAE3D2] text-sm font-medium text-[#665F54] hover:text-[#1F1D1A] transition-colors cursor-pointer"
              >
                {t.admin.cancel}
              </button>
              <button
                type="submit"
                disabled={busy}
                className="min-h-[44px] px-6 py-2 rounded-xl bg-[#8A6820] hover:bg-[#745518] disabled:opacity-50 text-white text-sm font-medium transition-colors cursor-pointer"
              >
                {busy ? t.admin.saving : t.admin.save}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* INLINE DELETE CONFIRMATION DIALOG */}
      {confirmDeleteId && (
        <div
          className="fixed inset-0 z-50 bg-black/35 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-sm rounded-3xl bg-white border border-[#EAE3D2] p-6 shadow-xl space-y-4">
            <h3 className="font-serif text-2xl font-medium text-[#1F1D1A]">
              {t.admin.confirmDeleteTitle}
            </h3>
            <p className="text-sm text-[#665F54]">
              {t.admin.confirmDeleteBody(confirmDeleteId)}
            </p>
            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setConfirmDeleteId(null)}
                className="min-h-[42px] px-4 py-2 rounded-xl border border-[#EAE3D2] text-sm font-medium text-[#665F54] cursor-pointer"
              >
                {t.admin.cancel}
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                disabled={busy}
                className="min-h-[42px] px-5 py-2 rounded-xl bg-[#A13A3A] hover:bg-[#872E2E] text-white text-sm font-medium cursor-pointer"
              >
                {t.admin.confirm}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
