import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Eye,
  EyeOff,
  LayoutGrid,
  Layers,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
  Volume2,
  VolumeX,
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
  const [viewMode, setViewMode] = useState<'focus' | 'wall'>('focus');
  const [subjectFilter, setSubjectFilter] = useState<SubjectId | 'all'>('all');
  const [chapterFilter, setChapterFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [onlyDue, setOnlyDue] = useState(true);
  const [flipped, setFlipped] = useState(false);
  const [cardIdx, setCardIdx] = useState(0);
  const [wallExpandedIds, setWallExpandedIds] = useState<Record<string, boolean>>({});
  const [wallAllOpen, setWallAllOpen] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);

  // Add form
  const [newSubject, setNewSubject] = useState<SubjectId>('economics');
  const [newChapter, setNewChapter] = useState('');
  const [newFront, setNewFront] = useState('');
  const [newBack, setNewBack] = useState('');

  const availableChapters = useMemo(() => {
    const set = new Set<string>();
    allFlashcards.forEach((c) => {
      if (subjectFilter === 'all' || c.subjectId === subjectFilter) {
        set.add(c.chapter);
      }
    });
    return Array.from(set);
  }, [allFlashcards, subjectFilter]);

  const filteredCards = useMemo(() => {
    const now = Date.now();
    const q = searchQuery.trim().toLowerCase();
    return allFlashcards.filter((c) => {
      if (subjectFilter !== 'all' && c.subjectId !== subjectFilter) return false;
      if (chapterFilter !== 'all' && c.chapter !== chapterFilter) return false;
      if (viewMode === 'focus' && onlyDue && !isDueForReview(state.flashcardSM2[c.id], now)) return false;
      if (q) {
        return (
          c.front.toLowerCase().includes(q) ||
          c.back.toLowerCase().includes(q) ||
          c.chapter.toLowerCase().includes(q) ||
          c.tag.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [allFlashcards, subjectFilter, chapterFilter, searchQuery, viewMode, onlyDue, state.flashcardSM2]);

  const safeIdx = Math.min(cardIdx, Math.max(0, filteredCards.length - 1));
  const currentCard = filteredCards[safeIdx] ?? null;

  const dueTotal = allFlashcards.filter((c) => isDueForReview(state.flashcardSM2[c.id])).length;

  const speakCard = (text: string) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    if (speaking) {
      setSpeaking(false);
      return;
    }
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = 'zh-CN';
    utter.rate = 1.05;
    utter.onend = () => setSpeaking(false);
    utter.onerror = () => setSpeaking(false);
    setSpeaking(true);
    window.speechSynthesis.speak(utter);
  };

  const handleRate = (q: ReviewQuality) => {
    if (!currentCard) return;
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      setSpeaking(false);
    }
    onReviewCard(currentCard.id, q);
    setFlipped(false);
    if (!onlyDue) {
      setCardIdx((i) => (i + 1 >= filteredCards.length ? 0 : i + 1));
    } else {
      setCardIdx(0);
    }
  };

  // Keyboard shortcuts in focus mode: Space = flip, 1/2/3/4 = rate
  useEffect(() => {
    if (viewMode !== 'focus' || showAddModal || !currentCard) return;
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.code === 'Space') {
        e.preventDefault();
        setFlipped((f) => !f);
      } else if (flipped) {
        if (e.key === '1') handleRate(1);
        else if (e.key === '2') handleRate(3);
        else if (e.key === '3') handleRate(4);
        else if (e.key === '4') handleRate(5);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [viewMode, showAddModal, currentCard, flipped, safeIdx, filteredCards.length]);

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

  const toggleAllWall = () => {
    const next = !wallAllOpen;
    setWallAllOpen(next);
    const map: Record<string, boolean> = {};
    if (next) {
      filteredCards.forEach((c) => {
        map[c.id] = true;
      });
    }
    setWallExpandedIds(map);
  };

  return (
    <div className="space-y-4 pb-8">
      {/* Top Filter & View Switcher Bar */}
      <div className="space-y-3 rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          {/* Dual View Mode Switcher */}
          <div className="flex items-center gap-1 rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
            <button
              onClick={() => setViewMode('focus')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                viewMode === 'focus'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-300'
              }`}
            >
              <Layers className="h-3.5 w-3.5" /> 专注背卡（艾宾浩斯）
            </button>
            <button
              onClick={() => setViewMode('wall')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                viewMode === 'wall'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-300'
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" /> 技巧卡片墙 ({allFlashcards.length})
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {viewMode === 'focus' ? (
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
                {onlyDue ? `仅看今日待复习 (${dueTotal})` : `浏览全部 (${allFlashcards.length})`}
              </button>
            ) : (
              <button
                onClick={toggleAllWall}
                className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                {wallAllOpen ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                {wallAllOpen ? '全部遮盖自测' : '全部展开技巧'}
              </button>
            )}

            <button
              onClick={() => setShowAddModal(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-3.5 py-1.5 text-xs font-bold text-white shadow-xs transition hover:bg-blue-700"
            >
              <Plus className="h-3.5 w-3.5" /> 新建技巧卡
            </button>
          </div>
        </div>

        {/* Second Row: Subject + Chapter + Search */}
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={subjectFilter}
            onChange={(e) => {
              setSubjectFilter(e.target.value as SubjectId | 'all');
              setChapterFilter('all');
              setCardIdx(0);
              setFlipped(false);
            }}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <option value="all">全部学科 ({allFlashcards.length}张)</option>
            {SUBJECTS.map((s) => (
              <option key={s.id} value={s.id}>
                {s.shortName} ({allFlashcards.filter((c) => c.subjectId === s.id).length}张)
              </option>
            ))}
          </select>

          <select
            value={chapterFilter}
            onChange={(e) => {
              setChapterFilter(e.target.value);
              setCardIdx(0);
              setFlipped(false);
            }}
            className="max-w-[230px] truncate rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <option value="all">全部技巧专题 ({availableChapters.length}类)</option>
            {availableChapters.map((ch) => (
              <option key={ch} value={ch}>
                {ch}
              </option>
            ))}
          </select>

          <div className="relative flex-1 min-w-[180px]">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCardIdx(0);
                setFlipped(false);
              }}
              placeholder="搜技巧/口诀/规范词：如 415、公文、一笔画、农旅、IS-LM..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-1.5 pl-8 pr-3 text-xs text-slate-800 placeholder-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>
        </div>
      </div>

      {/* VIEW 1: CARD WALL MODE */}
      {viewMode === 'wall' ? (
        filteredCards.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-xs text-slate-400 dark:border-slate-700 dark:bg-slate-900">
            当前筛选条件下暂无技巧卡片，请清空关键词或切换专题。
          </div>
        ) : (
          <div className="space-y-3">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>共展示 <strong>{filteredCards.length}</strong> 张实战技巧速记卡（点击任意卡片展开/收起口诀答案）</span>
            </div>
            <div className="grid gap-3.5 sm:grid-cols-2 xl:grid-cols-3">
              {filteredCards.map((card) => {
                const open = !!wallExpandedIds[card.id];
                const sub = SUBJECT_MAP[card.subjectId];
                return (
                  <div
                    key={card.id}
                    onClick={() =>
                      setWallExpandedIds((prev) => ({ ...prev, [card.id]: !prev[card.id] }))
                    }
                    className={`group flex cursor-pointer flex-col justify-between rounded-2xl border p-4 shadow-xs transition hover:-translate-y-0.5 hover:shadow-md ${
                      open
                        ? 'border-emerald-300 bg-white dark:border-emerald-800 dark:bg-slate-900'
                        : 'border-slate-200/80 bg-white hover:border-blue-300 dark:border-slate-800 dark:bg-slate-900'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className={`rounded-md border px-1.5 py-0.5 text-[10px] font-bold ${sub?.badgeClass ?? ''}`}>
                          {sub?.shortName} · {card.chapter}
                        </span>
                        <span className="shrink-0 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                          {card.tag}
                        </span>
                      </div>
                      <h4 className="mt-2.5 text-sm font-bold leading-snug text-slate-900 dark:text-white">
                        {card.front}
                      </h4>
                    </div>

                    {open ? (
                      <div className="mt-3 rounded-xl border border-emerald-200/80 bg-emerald-50/70 p-3 text-xs leading-relaxed whitespace-pre-line text-slate-800 dark:border-emerald-900/60 dark:bg-emerald-950/30 dark:text-slate-100">
                        {card.back}
                      </div>
                    ) : (
                      <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2.5 text-[11px] font-semibold text-blue-600 dark:border-slate-800 dark:text-blue-400">
                        <span>点击翻转查看技巧与口诀 →</span>
                        <span className="font-normal text-slate-400">
                          {formatNextInterval(state.flashcardSM2[card.id])}
                        </span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )
      ) : /* VIEW 2: FOCUS SM-2 MODE */
      !currentCard ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-emerald-300 bg-white p-12 text-center dark:border-emerald-900 dark:bg-slate-900">
          <CheckCircle2 className="h-12 w-12 text-emerald-500" />
          <h3 className="mt-3 text-lg font-extrabold text-slate-900 dark:text-white">
            {searchQuery.trim() ? '未搜到匹配的待复习卡片' : '今日到期技巧闪卡已全部清零！'}
          </h3>
          <p className="mt-1.5 max-w-md text-xs leading-relaxed text-slate-500 dark:text-slate-400">
            SM-2 艾宾浩斯算法已为您自动排期下次巩固时间。您可切换到「技巧卡片墙」或点击下方浏览全部 {allFlashcards.length} 张技巧卡。
          </p>
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            <button
              onClick={() => {
                setOnlyDue(false);
                setSearchQuery('');
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white hover:bg-blue-600 dark:bg-blue-600"
            >
              <RotateCcw className="h-3.5 w-3.5" /> 浏览全部 {allFlashcards.length} 张闪卡
            </button>
            <button
              onClick={() => setViewMode('wall')}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200"
            >
              <LayoutGrid className="h-3.5 w-3.5" /> 进入技巧卡片墙
            </button>
          </div>
        </div>
      ) : (
        <div className="mx-auto max-w-2xl space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
            <span className="inline-flex items-center gap-1.5 font-semibold">
              <Layers className="h-4 w-4 text-blue-600" />
              当前队列：第 {safeIdx + 1} / {filteredCards.length} 张
            </span>
            <div className="flex items-center gap-3">
              <span className="hidden text-[11px] text-slate-400 sm:inline">快捷键：空格翻卡 · 1/2/3/4 评分</span>
              <span>下次复习：{formatNextInterval(state.flashcardSM2[currentCard.id])}</span>
            </div>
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
              <div className="flex items-center gap-2">
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    speakCard(flipped ? currentCard.back : currentCard.front);
                  }}
                  className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-600 hover:bg-blue-50 hover:text-blue-700 dark:bg-slate-800 dark:text-slate-300"
                  title="语音朗读当前卡片"
                >
                  {speaking ? <VolumeX className="h-3.5 w-3.5 text-rose-500" /> : <Volume2 className="h-3.5 w-3.5 text-blue-600" />}
                  {speaking ? '静音' : '朗读'}
                </button>
                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                  #{currentCard.tag}
                </span>
              </div>
            </div>

            <div className="mt-7">
              <div className="text-[11px] font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">
                {flipped ? '技巧提问回顾' : '实战技巧自测'}
              </div>
              <h3 className="mt-2 text-lg font-extrabold leading-relaxed text-slate-900 sm:text-xl dark:text-white">
                {currentCard.front}
              </h3>
            </div>

            {flipped ? (
              <div className="mt-6 rounded-2xl border border-emerald-200/80 bg-emerald-50/70 p-5 dark:border-emerald-900/60 dark:bg-emerald-950/30">
                <div className="mb-2 flex items-center gap-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-300">
                  <Sparkles className="h-4 w-4" /> 标准口诀与干货技巧
                </div>
                <div className="whitespace-pre-line text-sm font-medium leading-relaxed text-slate-800 dark:text-slate-100">
                  {currentCard.back}
                </div>
              </div>
            ) : (
              <div className="mt-14 flex flex-col items-center justify-center gap-2 text-slate-400">
                <div className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-4 py-2 text-xs font-semibold text-slate-600 transition group-hover:bg-blue-50 group-hover:text-blue-700 dark:bg-slate-800 dark:text-slate-300">
                  <Eye className="h-4 w-4" /> 先在脑中回忆 3 秒，点击卡片（或按空格）核对技巧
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
                <span className="text-sm font-extrabold">1 · 完全忘记</span>
                <span className="mt-0.5 text-[11px] opacity-80">10分钟后重现</span>
              </button>
              <button
                onClick={() => handleRate(3)}
                className="flex flex-col items-center rounded-2xl border border-amber-200 bg-amber-50 px-3 py-3 text-amber-700 transition hover:bg-amber-100 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-300"
              >
                <span className="text-sm font-extrabold">2 · 有点模糊</span>
                <span className="mt-0.5 text-[11px] opacity-80">明日再巩固</span>
              </button>
              <button
                onClick={() => handleRate(4)}
                className="flex flex-col items-center rounded-2xl border border-blue-200 bg-blue-50 px-3 py-3 text-blue-700 transition hover:bg-blue-100 dark:border-blue-900 dark:bg-blue-950/40 dark:text-blue-300"
              >
                <span className="text-sm font-extrabold">3 · 顺利想起</span>
                <span className="mt-0.5 text-[11px] opacity-80">艾宾浩斯递增</span>
              </button>
              <button
                onClick={() => handleRate(5)}
                className="flex flex-col items-center rounded-2xl border border-emerald-200 bg-emerald-50 px-3 py-3 text-emerald-700 transition hover:bg-emerald-100 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300"
              >
                <span className="text-sm font-extrabold">4 · 脱口秒杀</span>
                <span className="mt-0.5 text-[11px] opacity-80">长间隔免打扰</span>
              </button>
            </div>
          ) : (
            <button
              onClick={() => setFlipped(true)}
              className="w-full rounded-2xl bg-slate-900 py-3.5 text-sm font-bold text-white shadow-sm transition hover:bg-blue-600 dark:bg-blue-600 dark:hover:bg-blue-500"
            >
              显示技巧答案
            </button>
          )}
        </div>
      )}

      {/* Modal: Create Custom Flashcard */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-5 shadow-xl dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">新建自定义速记技巧卡</h3>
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
                  <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">专题/标签</label>
                  <input
                    value={newChapter}
                    onChange={(e) => setNewChapter(e.target.value)}
                    placeholder="如：政府会计 / 图推口诀"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">正面提问（技巧/公式名称）*</label>
                <textarea
                  required
                  rows={2}
                  value={newFront}
                  onChange={(e) => setNewFront(e.target.value)}
                  placeholder="输入你要背诵的解题技巧或高频概念..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs dark:border-slate-700 dark:bg-slate-800"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">背面答案（口诀/模板/公式）*</label>
                <textarea
                  required
                  rows={4}
                  value={newBack}
                  onChange={(e) => setNewBack(e.target.value)}
                  placeholder="输入标准口诀、公式或答题模板..."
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
                  保存技巧卡
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
