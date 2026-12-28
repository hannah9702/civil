import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Eye,
  Layers,
  Plus,
  RotateCcw,
  Sparkles,
  X,
} from 'lucide-react';
import { Flashcard, SubjectId, UserStudyState } from '../types/study';
import { SUBJECTS, SUBJECT_MAP } from '../data';
import { formatNextInterval, isDueForReview, ReviewQuality } from '../utils/sm2';

interface FlashcardsViewProps {
  state: UserStudyState;
  allFlashcards: Flashcard[];
  onReviewCard: (cardId: string, quality: ReviewQuality) => void;
  onAddFlashcard: (card: Omit<Flashcard, 'id'>) => void;
}

export const FlashcardsView: React.FC<FlashcardsViewProps> = ({
  state,
  allFlashcards,
  onReviewCard,
  onAddFlashcard,
}) => {
  const [subjectFilter, setSubjectFilter] = useState<SubjectId | 'all'>('all');
  const [onlyDue, setOnlyDue] = useState(true);
  const [flipped, setFlipped] = useState(false);
  const [cardIdx, setCardIdx] = useState(0);
  const [showAddModal, setShowAddModal] = useState(false);

  // Add form
  const [newSubject, setNewSubject] = useState<SubjectId>('economics');
  const [newChapter, setNewChapter] = useState('');
  const [newFront, setNewFront] = useState('');
  const [newBack, setNewBack] = useState('');

  const filteredCards = useMemo(() => {
    const now = Date.now();
    return allFlashcards.filter((c) => {
      if (subjectFilter !== 'all' && c.subjectId !== subjectFilter) return false;
      if (onlyDue && !isDueForReview(state.flashcardSM2[c.id], now)) return false;
      return true;
    });
  }, [allFlashcards, subjectFilter, onlyDue, state.flashcardSM2]);

  const safeIdx = Math.min(cardIdx, Math.max(0, filteredCards.length - 1));
  const currentCard = filteredCards[safeIdx] ?? null;

  const dueTotal = allFlashcards.filter((c) => isDueForReview(state.flashcardSM2[c.id])).length;

  const handleRate = (q: ReviewQuality) => {
    if (!currentCard) return;
    onReviewCard(currentCard.id, q);
    setFlipped(false);
    if (!onlyDue) {
      setCardIdx((i) => (i + 1 >= filteredCards.length ? 0 : i + 1));
    } else {
      setCardIdx(0);
    }
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFront.trim() || !newBack.trim()) return;
    onAddFlashcard({
      subjectId: newSubject,
      chapter: newChapter.trim() || '自定义速记',
      tag: '自定义闪卡',
      front: newFront.trim(),
      back: newBack.trim(),
      isCustom: true,
    });
    setNewChapter('');
    setNewFront('');
    setNewBack('');
    setShowAddModal(false);
  };

  return (
    <div className="space-y-5 pb-8">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={subjectFilter}
            onChange={(e) => {
              setSubjectFilter(e.target.value as SubjectId | 'all');
              setCardIdx(0);
              setFlipped(false);
            }}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <option value="all">全部学科闪卡 ({allFlashcards.length})</option>
            {SUBJECTS.map((s) => (
              <option key={s.id} value={s.id}>
                {s.shortName} ({allFlashcards.filter((c) => c.subjectId === s.id).length})
              </option>
            ))}
          </select>

          <button
            onClick={() => {
              setOnlyDue((v) => !v);
              setCardIdx(0);
              setFlipped(false);
            }}
            className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
              onlyDue
                ? 'bg-amber-500 text-white shadow-xs'
                : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
            }`}
          >
            {onlyDue ? `仅看今日待复习 (${dueTotal})` : '浏览全部闪卡'}
          </button>
        </div>

        <button
          onClick={() => setShowAddModal(true)}
          className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-blue-700"
        >
          <Plus className="h-3.5 w-3.5" /> 新建速记闪卡
        </button>
      </div>

      {/* Main Flashcard Stage */}
      {!currentCard ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-emerald-300 bg-white p-12 text-center dark:border-emerald-900 dark:bg-slate-900">
          <CheckCircle2 className="h-12 w-12 text-emerald-500" />
          <h3 className="mt-3 text-lg font-extrabold text-slate-900 dark:text-white">
            今日到期闪卡已全部清零！
          </h3>
          <p className="mt-1.5 max-w-md text-xs leading-relaxed text-slate-500 dark:text-slate-400">
            SM-2 艾宾浩斯算法已为您自动排期下次最佳巩固时间。您也可以切换到“浏览全部闪卡”进行考前全量速刷。
          </p>
          <button
            onClick={() => setOnlyDue(false)}
            className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white hover:bg-blue-600 dark:bg-blue-600"
          >
            <RotateCcw className="h-3.5 w-3.5" /> 浏览全部 {allFlashcards.length} 张闪卡
          </button>
        </div>
      ) : (
        <div className="mx-auto max-w-2xl space-y-4">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span className="inline-flex items-center gap-1.5 font-semibold">
              <Layers className="h-4 w-4 text-blue-600" />
              当前队列：第 {safeIdx + 1} / {filteredCards.length} 张
            </span>
            <span>下次复习：{formatNextInterval(state.flashcardSM2[currentCard.id])}</span>
          </div>

          {/* Interactive Card */}
          <div
            onClick={() => setFlipped((f) => !f)}
            className="group relative min-h-[300px] cursor-pointer rounded-3xl border border-slate-200/90 bg-white p-7 shadow-md transition hover:border-blue-300 dark:border-slate-800 dark:bg-slate-900"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className={`rounded-lg border px-2 py-0.5 text-[11px] font-bold ${SUBJECT_MAP[currentCard.subjectId]?.badgeClass ?? ''}`}>
                  {SUBJECT_MAP[currentCard.subjectId]?.shortName}
                </span>
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400">{currentCard.chapter}</span>
              </div>
              <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                #{currentCard.tag}
              </span>
            </div>

            <div className="mt-8">
              <div className="text-[11px] font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">
                {flipped ? '问题回顾' : '考前自测提问'}
              </div>
              <h3 className="mt-2 text-lg font-extrabold leading-relaxed text-slate-900 sm:text-xl dark:text-white">
                {currentCard.front}
              </h3>
            </div>

            {flipped ? (
              <div className="mt-6 rounded-2xl border border-emerald-200/80 bg-emerald-50/70 p-5 dark:border-emerald-900/60 dark:bg-emerald-950/30">
                <div className="mb-2 flex items-center gap-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-300">
                  <Sparkles className="h-4 w-4" /> 标准速记答案
                </div>
                <div className="whitespace-pre-line text-sm font-medium leading-relaxed text-slate-800 dark:text-slate-100">
                  {currentCard.back}
                </div>
              </div>
            ) : (
              <div className="mt-14 flex flex-col items-center justify-center gap-2 text-slate-400">
                <div className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-4 py-2 text-xs font-semibold text-slate-600 transition group-hover:bg-blue-50 group-hover:text-blue-700 dark:bg-slate-800 dark:text-slate-300">
                  <Eye className="h-4 w-4" /> 先在脑中回忆 3 秒，点击卡片翻转核对答案
                </div>
              </div>
            )}
          </div>

          {/* SM-2 Rating Controls */}
          {flipped ? (
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              <button
                onClick={() => handleRate(1)}
                className="flex flex-col items-center rounded-2xl border border-rose-200 bg-rose-50 px-3 py-3 text-rose-700 transition hover:bg-rose-100 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300"
              >
                <span className="text-sm font-extrabold">完全忘记</span>
                <span className="mt-0.5 text-[11px] opacity-80">10分钟后重现</span>
              </button>
              <button
                onClick={() => handleRate(3)}
                className="flex flex-col items-center rounded-2xl border border-amber-200 bg-amber-50 px-3 py-3 text-amber-700 transition hover:bg-amber-100 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-300"
              >
                <span className="text-sm font-extrabold">有点模糊</span>
                <span className="mt-0.5 text-[11px] opacity-80">明日再巩固</span>
              </button>
              <button
                onClick={() => handleRate(4)}
                className="flex flex-col items-center rounded-2xl border border-blue-200 bg-blue-50 px-3 py-3 text-blue-700 transition hover:bg-blue-100 dark:border-blue-900 dark:bg-blue-950/40 dark:text-blue-300"
              >
                <span className="text-sm font-extrabold">顺利想起</span>
                <span className="mt-0.5 text-[11px] opacity-80">艾宾浩斯递增</span>
              </button>
              <button
                onClick={() => handleRate(5)}
                className="flex flex-col items-center rounded-2xl border border-emerald-200 bg-emerald-50 px-3 py-3 text-emerald-700 transition hover:bg-emerald-100 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300"
              >
                <span className="text-sm font-extrabold">脱口秒杀</span>
                <span className="mt-0.5 text-[11px] opacity-80">长间隔免打扰</span>
              </button>
            </div>
          ) : (
            <button
              onClick={() => setFlipped(true)}
              className="w-full rounded-2xl bg-slate-900 py-3.5 text-sm font-bold text-white shadow-sm transition hover:bg-blue-600 dark:bg-blue-600 dark:hover:bg-blue-500"
            >
              显示答案
            </button>
          )}
        </div>
      )}

      {/* Modal: Create Custom Flashcard */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-5 shadow-xl dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">新建自定义速记闪卡</h3>
              <button
                onClick={() => setShowAddModal(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleCreate} className="mt-4 space-y-3.5">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">所属学科</label>
                  <select
                    value={newSubject}
                    onChange={(e) => setNewSubject(e.target.value as SubjectId)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                  >
                    {SUBJECTS.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">章节/标签</label>
                  <input
                    value={newChapter}
                    onChange={(e) => setNewChapter(e.target.value)}
                    placeholder="如：政府会计 / 第11章"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">正面提问（考点/公式名称）*</label>
                <textarea
                  required
                  rows={2}
                  value={newFront}
                  onChange={(e) => setNewFront(e.target.value)}
                  placeholder="输入你要背诵的问题或核心概念..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs dark:border-slate-700 dark:bg-slate-800"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">背面答案（口诀/分录/公式）*</label>
                <textarea
                  required
                  rows={4}
                  value={newBack}
                  onChange={(e) => setNewBack(e.target.value)}
                  placeholder="输入标准答案、口诀或会计分录..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs dark:border-slate-700 dark:bg-slate-800"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 dark:border-slate-700 dark:text-slate-300"
                >
                  取消
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-blue-600 px-5 py-2 text-xs font-bold text-white hover:bg-blue-700"
                >
                  保存闪卡
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
