import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Bookmark,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Eye,
  Flag,
  RotateCcw,
  Shuffle,
  Sparkles,
  Trash2,
  Trophy,
  XCircle,
} from 'lucide-react';
import {
  MockExamRecord,
  Question,
  QuestionType,
  SubjectId,
  UserStudyState,
} from '../types/study';
import { SUBJECTS, SUBJECT_MAP } from '../data';

type PracticeMode = 'drill' | 'mock' | 'wrong' | 'fenbi_wrong' | 'bookmark';

interface PracticeViewProps {
  state: UserStudyState;
  allQuestions: Question[];
  initialSubject: SubjectId | 'all';
  onRecordAttempt: (q: Question, selected: string[], isCorrect: boolean) => void;
  onToggleBookmark: (qId: string) => void;
  onRemoveWrong: (qId: string) => void;
  onSaveMockExam: (rec: MockExamRecord) => void;
}

function arraysEqual(a: string[], b: string[]): boolean {
  if (a.length !== b.length) return false;
  const sa = [...a].sort();
  const sb = [...b].sort();
  return sa.every((v, i) => v === sb[i]);
}

function formatTimer(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const PracticeView: React.FC<PracticeViewProps> = ({
  state,
  allQuestions,
  initialSubject,
  onRecordAttempt,
  onToggleBookmark,
  onRemoveWrong,
  onSaveMockExam,
}) => {
  const [mode, setMode] = useState<PracticeMode>('drill');
  const [subjectFilter, setSubjectFilter] = useState<SubjectId | 'all'>(initialSubject);
  const [chapterFilter, setChapterFilter] = useState<string>('all');
  const [typeFilter, setTypeFilter] = useState<'all' | QuestionType>('all');
  const [onlyUnanswered, setOnlyUnanswered] = useState(false);
  const [studyMode, setStudyMode] = useState(false); // 背题模式（借鉴粉笔背题，直接展示答案与解析）
  const [shuffleSeed, setShuffleSeed] = useState(0);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [selectedOpts, setSelectedOpts] = useState<string[]>([]);
  const [submitted, setSubmitted] = useState(false);

  // Mock Exam State
  const [mockActive, setMockActive] = useState(false);
  const [mockFinished, setMockFinished] = useState(false);
  const [mockTitle, setMockTitle] = useState('');
  const [mockQuestions, setMockQuestions] = useState<Question[]>([]);
  const [mockAnswers, setMockAnswers] = useState<Record<string, string[]>>({});
  const [mockIdx, setMockIdx] = useState(0);
  const [mockTimeLeft, setMockTimeLeft] = useState(0);
  const [mockStartTime, setMockStartTime] = useState(0);

  useEffect(() => {
    setSubjectFilter(initialSubject);
    setChapterFilter('all');
    setCurrentIdx(0);
    setSelectedOpts([]);
    setSubmitted(false);
  }, [initialSubject]);

  // Countdown timer for mock exam
  useEffect(() => {
    if (!mockActive || mockFinished) return;
    if (mockTimeLeft <= 0) {
      finishMockExam();
      return;
    }
    const id = window.setInterval(() => setMockTimeLeft((t) => Math.max(0, t - 1)), 1000);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mockActive, mockFinished, mockTimeLeft]);

  const fenbiWrongPool = useMemo(
    () => allQuestions.filter((q) => q.id.startsWith('fb-wrong-')),
    [allQuestions]
  );

  const gradedQuestions = useMemo(
    () => allQuestions.filter((q) => q.answer.length > 0),
    [allQuestions]
  );

  const availableChapters = useMemo(() => {
    const set = new Set<string>();
    const source = mode === 'fenbi_wrong' ? fenbiWrongPool : allQuestions;
    source.forEach((q) => {
      if (mode === 'fenbi_wrong' || subjectFilter === 'all' || q.subjectId === subjectFilter) {
        set.add(q.chapter);
      }
    });
    return Array.from(set);
  }, [allQuestions, fenbiWrongPool, mode, subjectFilter]);

  const pool = useMemo(() => {
    let list: Question[];
    if (mode === 'wrong') {
      list = allQuestions.filter((q) => state.wrongQuestionIds.includes(q.id));
    } else if (mode === 'fenbi_wrong') {
      list = fenbiWrongPool.filter((q) => {
        if (chapterFilter !== 'all' && q.chapter !== chapterFilter) return false;
        if (onlyUnanswered && state.questionAttempts[q.id]) return false;
        return true;
      });
    } else if (mode === 'bookmark') {
      list = allQuestions.filter((q) => state.bookmarkedQuestionIds.includes(q.id));
    } else {
      list = allQuestions.filter((q) => {
        if (subjectFilter !== 'all' && q.subjectId !== subjectFilter) return false;
        if (chapterFilter !== 'all' && q.chapter !== chapterFilter) return false;
        if (typeFilter !== 'all' && q.type !== typeFilter) return false;
        if (onlyUnanswered && state.questionAttempts[q.id]) return false;
        return true;
      });
    }
    if (shuffleSeed > 0) {
      // Deterministic Fisher-Yates shuffle based on shuffleSeed
      const copy = [...list];
      let seed = shuffleSeed;
      for (let i = copy.length - 1; i > 0; i--) {
        seed = (seed * 1664525 + 1013904223) % 4294967296;
        const j = seed % (i + 1);
        [copy[i], copy[j]] = [copy[j], copy[i]];
      }
      return copy;
    }
    return list;
  }, [
    allQuestions,
    fenbiWrongPool,
    mode,
    subjectFilter,
    chapterFilter,
    typeFilter,
    onlyUnanswered,
    shuffleSeed,
    state.wrongQuestionIds,
    state.bookmarkedQuestionIds,
    state.questionAttempts,
  ]);

  const safeIdx = Math.min(currentIdx, Math.max(0, pool.length - 1));
  const currentQ = pool[safeIdx] ?? null;

  const resetQuestionState = (nextIdx: number) => {
    setCurrentIdx(nextIdx);
    setSelectedOpts([]);
    setSubmitted(false);
  };

  const handleToggleOption = (key: string, q: Question) => {
    if (submitted) return;
    if (q.type === 'multiple') {
      setSelectedOpts((prev) => (prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]));
    } else {
      setSelectedOpts([key]);
    }
  };

  const handleSubmitSingle = () => {
    if (!currentQ || selectedOpts.length === 0) return;
    // For answer-free exported Fenbi wrong questions (answer.length === 0), record as self-check completed without false error
    const isSelfCheckOnly = currentQ.answer.length === 0;
    const isCorrect = isSelfCheckOnly ? true : arraysEqual(selectedOpts, currentQ.answer);
    onRecordAttempt(currentQ, selectedOpts, isCorrect);
    setSubmitted(true);
  };

  // Start Mock Exam (strictly draws from questions with verified answer keys)
  const startMockPreset = (preset: 'xingce' | 'finance_pro' | 'all_mix') => {
    let candidates: Question[] = [];
    let title = '';
    let minutes = 20;
    if (preset === 'xingce') {
      candidates = gradedQuestions.filter((q) => q.subjectId === 'xingce' || q.subjectId === 'shenlun');
      title = '公共科目（行测+申论）精华模考';
      minutes = 18;
    } else if (preset === 'finance_pro') {
      candidates = gradedQuestions.filter((q) => q.subjectId !== 'xingce' && q.subjectId !== 'shenlun');
      title = '湖南省考财经专业加试综合模考';
      minutes = 25;
    } else {
      candidates = [...gradedQuestions];
      title = '省考全科混合冲刺模考（25题）';
      minutes = 25;
    }
    // Shuffle
    const shuffled = [...candidates].sort(() => Math.random() - 0.5).slice(0, Math.min(25, candidates.length));
    setMockQuestions(shuffled);
    setMockTitle(title);
    setMockAnswers({});
    setMockIdx(0);
    setMockTimeLeft(minutes * 60);
    setMockStartTime(Date.now());
    setMockFinished(false);
    setMockActive(true);
  };

  const handleMockOption = (q: Question, key: string) => {
    setMockAnswers((prev) => {
      const existing = prev[q.id] ?? [];
      if (q.type === 'multiple') {
        const next = existing.includes(key) ? existing.filter((k) => k !== key) : [...existing, key];
        return { ...prev, [q.id]: next };
      }
      return { ...prev, [q.id]: [key] };
    });
  };

  const finishMockExam = () => {
    if (mockFinished) return;
    let correctCount = 0;
    mockQuestions.forEach((q) => {
      const ans = mockAnswers[q.id] ?? [];
      const ok = arraysEqual(ans, q.answer);
      if (ok) correctCount += 1;
      onRecordAttempt(q, ans, ok);
    });
    const score = mockQuestions.length ? Math.round((correctCount / mockQuestions.length) * 100) : 0;
    const durationSec = Math.max(1, Math.round((Date.now() - mockStartTime) / 1000));
    onSaveMockExam({
      id: `mock-${Date.now()}`,
      title: mockTitle,
      subjectScope: mockTitle,
      totalQuestions: mockQuestions.length,
      correctCount,
      score,
      durationSec,
      timestamp: Date.now(),
    });
    setMockFinished(true);
  };

  const typeLabel = (t: QuestionType) => (t === 'single' ? '单选题' : t === 'multiple' ? '多选题' : '判断题');

  return (
    <div className="space-y-4 pb-8">
      {/* Mode Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200/80 bg-white p-2.5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap gap-1.5">
          {([
            { id: 'drill', label: '专项刷题', count: allQuestions.length },
            { id: 'fenbi_wrong', label: '粉笔错题集', count: fenbiWrongPool.length },
            { id: 'mock', label: '全真限时模考', count: null },
            { id: 'wrong', label: '错题本攻坚', count: state.wrongQuestionIds.length },
            { id: 'bookmark', label: '收藏夹精刷', count: state.bookmarkedQuestionIds.length },
          ] as const).map((tab) => (
            <button
              key={tab.id}
              onClick={() => {
                setMode(tab.id);
                setMockActive(false);
                resetQuestionState(0);
              }}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                mode === tab.id
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
              }`}
            >
              {tab.label}
              {tab.count !== null && (
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] ${
                    mode === tab.id
                      ? 'bg-white/20 text-white'
                      : tab.id === 'wrong' && tab.count > 0
                      ? 'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300'
                      : 'bg-slate-200/80 text-slate-600 dark:bg-slate-700 dark:text-slate-300'
                  }`}
                >
                  {tab.count}
                </span>
              )}
            </button>
          ))}
        </div>

        {(mode === 'drill' || mode === 'fenbi_wrong') && (
          <div className="flex flex-wrap items-center gap-2">
            {mode === 'drill' && (
              <select
                value={subjectFilter}
                onChange={(e) => {
                  setSubjectFilter(e.target.value as SubjectId | 'all');
                  setChapterFilter('all');
                  resetQuestionState(0);
                }}
                className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                <option value="all">全部学科 ({allQuestions.length}题)</option>
                {SUBJECTS.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.shortName} ({allQuestions.filter((q) => q.subjectId === s.id).length}题)
                  </option>
                ))}
              </select>
            )}

            <select
              value={chapterFilter}
              onChange={(e) => {
                setChapterFilter(e.target.value);
                resetQuestionState(0);
              }}
              className="max-w-[200px] truncate rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <option value="all">全部子模块/章节</option>
              {availableChapters.map((ch) => (
                <option key={ch} value={ch}>
                  {ch}
                </option>
              ))}
            </select>

            {mode === 'drill' && (
              <select
                value={typeFilter}
                onChange={(e) => {
                  setTypeFilter(e.target.value as 'all' | QuestionType);
                  resetQuestionState(0);
                }}
                className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                <option value="all">全部题型</option>
                <option value="single">单选题</option>
                <option value="multiple">多选题</option>
                <option value="judge">判断题</option>
              </select>
            )}

            <button
              onClick={() => {
                setOnlyUnanswered((v) => !v);
                resetQuestionState(0);
              }}
              className={`rounded-xl px-2.5 py-1.5 text-xs font-semibold transition ${
                onlyUnanswered
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
              }`}
            >
              仅看未做
            </button>

            <button
              onClick={() => setStudyMode((v) => !v)}
              className={`inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-semibold transition ${
                studyMode
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
              }`}
              title="背题模式：直接展示标准答案与考点解析，适合考前速览千题库"
            >
              <Eye className="h-3.5 w-3.5" /> {studyMode ? '背题模式(开)' : '背题模式'}
            </button>

            <button
              onClick={() => {
                setShuffleSeed(Date.now());
                resetQuestionState(0);
              }}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-blue-300 hover:text-blue-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              title="随机打乱当前题库顺序"
            >
              <Shuffle className="h-3.5 w-3.5" /> 随机乱序
            </button>
          </div>
        )}
      </div>

      {/* MODE: MOCK EXAM */}
      {mode === 'mock' ? (
        !mockActive ? (
          <div className="space-y-5">
            <div className="grid gap-4 md:grid-cols-3">
              {[
                {
                  id: 'xingce' as const,
                  title: '公共科目（行测+申论）精华模考',
                  desc: '精选行测政治理论、言语、判断、资料分析、数量关系及申论公文考情题，计时 18 分钟。',
                  badge: '公共科目',
                  accent: 'from-blue-600 to-indigo-600',
                },
                {
                  id: 'finance_pro' as const,
                  title: '湖南省考财经专业加试综合卷',
                  desc: '随机抽取经济学15章、财政、金融、会计/政府会计、审计及湖南经济热点真题风格考题，计时 25 分钟。',
                  badge: '财经加试必练',
                  accent: 'from-amber-500 to-orange-600',
                },
                {
                  id: 'all_mix' as const,
                  title: '全科混合高强度冲刺模考',
                  desc: '跨科目随机组卷 25 题，模拟高强度考场大脑切换，交卷即出分模块诊断报告，计时 25 分钟。',
                  badge: '考前全真冲刺',
                  accent: 'from-emerald-600 to-teal-600',
                },
              ].map((preset) => (
                <div
                  key={preset.id}
                  className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900"
                >
                  <div>
                    <span className={`inline-block rounded-lg bg-gradient-to-r ${preset.accent} px-2.5 py-1 text-[11px] font-bold text-white`}>
                      {preset.badge}
                    </span>
                    <h3 className="mt-3 text-base font-bold text-slate-900 dark:text-white">{preset.title}</h3>
                    <p className="mt-2 text-xs leading-relaxed text-slate-500 dark:text-slate-400">{preset.desc}</p>
                  </div>
                  <button
                    onClick={() => startMockPreset(preset.id)}
                    className="mt-5 w-full rounded-xl bg-slate-900 py-2.5 text-xs font-bold text-white transition hover:bg-blue-600 dark:bg-blue-600 dark:hover:bg-blue-500"
                  >
                    开始限时模考
                  </button>
                </div>
              ))}
            </div>

            {state.mockExamHistory.length > 0 && (
              <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
                <h3 className="mb-3 flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
                  <Trophy className="h-4 w-4 text-amber-500" /> 历史模考成绩单
                </h3>
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {state.mockExamHistory.slice(0, 8).map((rec) => (
                    <div key={rec.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-xs">
                      <div>
                        <span className="font-bold text-slate-800 dark:text-slate-100">{rec.title}</span>
                        <span className="ml-2 text-slate-400">
                          {new Date(rec.timestamp).toLocaleString('zh-CN', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="text-slate-500">答对 {rec.correctCount}/{rec.totalQuestions}</span>
                        <span className="text-slate-500">用时 {formatTimer(rec.durationSec)}</span>
                        <span className="rounded-lg bg-blue-50 px-2.5 py-1 font-extrabold text-blue-700 dark:bg-blue-950 dark:text-blue-300">
                          {rec.score} 分
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : mockFinished ? (
          /* Mock Exam Result Report */
          <div className="space-y-4 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4 dark:border-slate-800">
              <div>
                <div className="text-xs font-semibold text-blue-600 dark:text-blue-400">模考交卷诊断报告</div>
                <h2 className="mt-1 text-xl font-extrabold text-slate-900 dark:text-white">{mockTitle}</h2>
              </div>
              <div className="flex items-center gap-4">
                <div className="text-right">
                  <div className="text-xs text-slate-500">综合折算得分</div>
                  <div className="text-3xl font-extrabold text-blue-600 dark:text-blue-400">
                    {Math.round(
                      (mockQuestions.filter((q) => arraysEqual(mockAnswers[q.id] ?? [], q.answer)).length /
                        Math.max(1, mockQuestions.length)) *
                        100
                    )}
                    <span className="ml-1 text-sm font-medium text-slate-400">分</span>
                  </div>
                </div>
                <button
                  onClick={() => setMockActive(false)}
                  className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white hover:bg-blue-600 dark:bg-blue-600"
                >
                  返回模考大厅
                </button>
              </div>
            </div>

            <div className="space-y-3">
              {mockQuestions.map((q, idx) => {
                const userAns = mockAnswers[q.id] ?? [];
                const ok = arraysEqual(userAns, q.answer);
                return (
                  <div
                    key={q.id}
                    className={`rounded-xl border p-4 text-xs ${
                      ok
                        ? 'border-emerald-200 bg-emerald-50/40 dark:border-emerald-900/50 dark:bg-emerald-950/20'
                        : 'border-rose-200 bg-rose-50/40 dark:border-rose-900/50 dark:bg-rose-950/20'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="font-bold text-slate-800 dark:text-slate-100">
                        {idx + 1}. [{SUBJECT_MAP[q.subjectId]?.shortName}] {q.stem}
                      </div>
                      {ok ? (
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                      ) : (
                        <XCircle className="h-4 w-4 shrink-0 text-rose-600" />
                      )}
                    </div>
                    <div className="mt-2 flex flex-wrap gap-3 text-[11px]">
                      <span>你的答案：<strong>{userAns.length ? userAns.join('') : '未作答'}</strong></span>
                      <span className="text-emerald-700 dark:text-emerald-400">正确答案：<strong>{q.answer.join('')}</strong></span>
                      <span className="text-slate-500">核心考点：{q.keyPoint}</span>
                    </div>
                    <p className="mt-1.5 leading-relaxed text-slate-600 dark:text-slate-300">解析：{q.explanation}</p>
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          /* Active Mock Exam Runner */
          <div className="grid gap-4 lg:grid-cols-12">
            <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs lg:col-span-8 dark:border-slate-800 dark:bg-slate-900">
              {(() => {
                const q = mockQuestions[mockIdx];
                if (!q) return null;
                const chosen = mockAnswers[q.id] ?? [];
                return (
                  <div className="space-y-5">
                    <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
                      <div className="flex items-center gap-2 text-xs">
                        <span className="rounded-lg bg-blue-600 px-2 py-0.5 font-bold text-white">
                          第 {mockIdx + 1} / {mockQuestions.length} 题
                        </span>
                        <span className="rounded-lg bg-slate-100 px-2 py-0.5 font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                          {typeLabel(q.type)}
                        </span>
                        <span className="text-slate-500">{SUBJECT_MAP[q.subjectId]?.shortName}</span>
                      </div>
                      <div className="inline-flex items-center gap-1.5 rounded-xl bg-rose-50 px-3 py-1 font-mono text-xs font-bold text-rose-700 dark:bg-rose-950/60 dark:text-rose-300">
                        <Clock className="h-3.5 w-3.5" /> {formatTimer(mockTimeLeft)}
                      </div>
                    </div>

                    <div className="text-base font-bold leading-relaxed text-slate-900 dark:text-white">{q.stem}</div>

                    <div className="space-y-2.5">
                      {q.options.map((opt) => {
                        const isPicked = chosen.includes(opt.key);
                        return (
                          <button
                            key={opt.key}
                            onClick={() => handleMockOption(q, opt.key)}
                            className={`flex w-full items-start gap-3 rounded-xl border p-3.5 text-left text-sm transition ${
                              isPicked
                                ? 'border-blue-600 bg-blue-50/80 text-blue-900 ring-1 ring-blue-600 dark:bg-blue-950/50 dark:text-blue-100'
                                : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800/60'
                            }`}
                          >
                            <span
                              className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg text-xs font-bold ${
                                isPicked
                                  ? 'bg-blue-600 text-white'
                                  : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                              }`}
                            >
                              {opt.key}
                            </span>
                            <span className="leading-relaxed">{opt.text}</span>
                          </button>
                        );
                      })}
                    </div>

                    <div className="flex items-center justify-between pt-2">
                      <button
                        disabled={mockIdx === 0}
                        onClick={() => setMockIdx((i) => Math.max(0, i - 1))}
                        className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 disabled:opacity-40 dark:border-slate-700 dark:text-slate-200"
                      >
                        <ChevronLeft className="h-4 w-4" /> 上一题
                      </button>
                      <button
                        onClick={finishMockExam}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-emerald-700"
                      >
                        <Flag className="h-3.5 w-3.5" /> 提前交卷判分
                      </button>
                      <button
                        disabled={mockIdx === mockQuestions.length - 1}
                        onClick={() => setMockIdx((i) => Math.min(mockQuestions.length - 1, i + 1))}
                        className="inline-flex items-center gap-1 rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white disabled:opacity-40"
                      >
                        下一题 <ChevronRight className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                );
              })()}
            </div>

            {/* Mock Answer Sheet Grid */}
            <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs lg:col-span-4 dark:border-slate-800 dark:bg-slate-900">
              <h4 className="text-xs font-bold text-slate-700 dark:text-slate-200">
                答题卡（已答 {Object.values(mockAnswers).filter((v) => v.length > 0).length} / {mockQuestions.length}）
              </h4>
              <div className="mt-3 grid grid-cols-5 gap-2">
                {mockQuestions.map((q, idx) => {
                  const answered = (mockAnswers[q.id]?.length ?? 0) > 0;
                  const active = idx === mockIdx;
                  return (
                    <button
                      key={q.id}
                      onClick={() => setMockIdx(idx)}
                      className={`h-9 rounded-lg text-xs font-bold transition ${
                        active
                          ? 'bg-blue-600 text-white ring-2 ring-blue-300'
                          : answered
                          ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-400'
                      }`}
                    >
                      {idx + 1}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )
      ) : (
        /* MODE: DRILL / WRONG / BOOKMARK */
        pool.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center dark:border-slate-700 dark:bg-slate-900">
            <Sparkles className="h-10 w-10 text-amber-400" />
            <h3 className="mt-3 text-base font-bold text-slate-800 dark:text-slate-100">
              {mode === 'wrong'
                ? '太棒了！当前错题本为空'
                : mode === 'bookmark'
                ? '还没有收藏题目'
                : '当前筛选条件下暂无题目'}
            </h3>
            <p className="mt-1 text-xs text-slate-500">
              {mode === 'wrong'
                ? '去专项刷题或模考检验一下复习成果吧，答错的题目会自动收录到这里！'
                : '可点击题目右上角的书签图标将经典母题加入收藏夹。'}
            </p>
            <button
              onClick={() => {
                setMode('drill');
                setSubjectFilter('all');
                setTypeFilter('all');
              }}
              className="mt-4 rounded-xl bg-blue-600 px-4 py-2 text-xs font-bold text-white hover:bg-blue-700"
            >
              回到全部专项刷题
            </button>
          </div>
        ) : currentQ ? (
          <div className="grid gap-4 lg:grid-cols-12">
            {/* Main Question Card */}
            <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs lg:col-span-8 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3 dark:border-slate-800">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className={`rounded-lg border px-2 py-0.5 font-semibold ${SUBJECT_MAP[currentQ.subjectId]?.badgeClass ?? ''}`}>
                    {SUBJECT_MAP[currentQ.subjectId]?.shortName}
                  </span>
                  <span className="rounded-lg bg-slate-100 px-2 py-0.5 font-bold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                    {typeLabel(currentQ.type)}
                  </span>
                  <span className="rounded-lg bg-amber-50 px-2 py-0.5 font-medium text-amber-700 dark:bg-amber-950/60 dark:text-amber-300">
                    {currentQ.difficulty}
                  </span>
                  <span className="text-slate-400">
                    {safeIdx + 1} / {pool.length}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  {mode === 'wrong' && (
                    <button
                      onClick={() => {
                        onRemoveWrong(currentQ.id);
                        resetQuestionState(Math.max(0, safeIdx - 1));
                      }}
                      className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300"
                    >
                      <Trash2 className="h-3.5 w-3.5" /> 标记已掌握并移出
                    </button>
                  )}
                  <button
                    onClick={() => onToggleBookmark(currentQ.id)}
                    className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-semibold transition ${
                      state.bookmarkedQuestionIds.includes(currentQ.id)
                        ? 'border-amber-300 bg-amber-50 text-amber-700 dark:border-amber-700 dark:bg-amber-950/50 dark:text-amber-300'
                        : 'border-slate-200 text-slate-500 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-400'
                    }`}
                  >
                    <Bookmark
                      className={`h-3.5 w-3.5 ${
                        state.bookmarkedQuestionIds.includes(currentQ.id) ? 'fill-current' : ''
                      }`}
                    />
                    {state.bookmarkedQuestionIds.includes(currentQ.id) ? '已收藏' : '收藏'}
                  </button>
                </div>
              </div>

              <div className="mt-3 text-xs text-slate-500 dark:text-slate-400">
                章节：{currentQ.chapter} {currentQ.sourceTag ? `· ${currentQ.sourceTag}` : ''}
              </div>

              <h3 className="mt-2.5 text-base font-bold leading-relaxed text-slate-900 dark:text-white">
                {currentQ.stem}
              </h3>
              {currentQ.type === 'multiple' && (
                <div className="mt-1 text-xs font-medium text-amber-600 dark:text-amber-400">
                  （多选题：少选、多选或错选均不得分，选完请点击提交答案）
                </div>
              )}

              {/* Options */}
              <div className="mt-4 space-y-2.5">
                {currentQ.options.map((opt) => {
                  const isSelected = selectedOpts.includes(opt.key);
                  const isCorrectOpt = currentQ.answer.includes(opt.key);
                  const reveal = submitted || studyMode;
                  let style =
                    'border-slate-200 hover:border-blue-300 hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800/60';
                  if (!reveal && isSelected) {
                    style =
                      'border-blue-600 bg-blue-50/80 text-blue-900 ring-1 ring-blue-600 dark:bg-blue-950/50 dark:text-blue-100';
                  } else if (reveal) {
                    if (isCorrectOpt) {
                      style =
                        'border-emerald-500 bg-emerald-50/80 text-emerald-900 ring-1 ring-emerald-500 dark:bg-emerald-950/50 dark:text-emerald-100';
                    } else if (isSelected && !isCorrectOpt) {
                      style =
                        'border-rose-500 bg-rose-50/80 text-rose-900 ring-1 ring-rose-500 dark:bg-rose-950/50 dark:text-rose-100';
                    } else {
                      style = 'border-slate-200 opacity-65 dark:border-slate-800';
                    }
                  }

                  return (
                    <button
                      key={opt.key}
                      disabled={reveal}
                      onClick={() => handleToggleOption(opt.key, currentQ)}
                      className={`flex w-full items-start gap-3 rounded-xl border p-3.5 text-left text-sm transition ${style}`}
                    >
                      <span
                        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg text-xs font-bold ${
                          reveal && isCorrectOpt
                            ? 'bg-emerald-600 text-white'
                            : reveal && isSelected && !isCorrectOpt
                            ? 'bg-rose-600 text-white'
                            : isSelected
                            ? 'bg-blue-600 text-white'
                            : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                        }`}
                      >
                        {opt.key}
                      </span>
                      <span className="leading-relaxed">{opt.text}</span>
                    </button>
                  );
                })}
              </div>

              {/* Action Bar */}
              <div className="mt-5 flex flex-wrap items-center justify-between gap-2">
                <button
                  disabled={safeIdx === 0}
                  onClick={() => resetQuestionState(safeIdx - 1)}
                  className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 disabled:opacity-40 dark:border-slate-700 dark:text-slate-200"
                >
                  <ChevronLeft className="h-4 w-4" /> 上一题
                </button>

                {studyMode ? (
                  <button
                    disabled={safeIdx >= pool.length - 1}
                    onClick={() => resetQuestionState(safeIdx + 1)}
                    className="inline-flex items-center gap-1 rounded-xl bg-indigo-600 px-5 py-2 text-xs font-bold text-white hover:bg-indigo-700 disabled:opacity-40"
                  >
                    背下一题 <ChevronRight className="h-4 w-4" />
                  </button>
                ) : !submitted ? (
                  <button
                    disabled={selectedOpts.length === 0}
                    onClick={handleSubmitSingle}
                    className="rounded-xl bg-blue-600 px-6 py-2.5 text-xs font-bold text-white shadow-xs transition hover:bg-blue-700 disabled:opacity-40"
                  >
                    提交并查看解析
                  </button>
                ) : (
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => {
                        setSelectedOpts([]);
                        setSubmitted(false);
                      }}
                      className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300"
                    >
                      <RotateCcw className="h-3.5 w-3.5" /> 重做本题
                    </button>
                    {safeIdx < pool.length - 1 && (
                      <button
                        onClick={() => resetQuestionState(safeIdx + 1)}
                        className="inline-flex items-center gap-1 rounded-xl bg-blue-600 px-5 py-2 text-xs font-bold text-white hover:bg-blue-700"
                      >
                        下一题 <ChevronRight className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                )}
              </div>

              {/* Explanation Panel */}
              {(submitted || studyMode) && (
                <div
                  className={`mt-5 rounded-2xl border p-4 ${
                    currentQ.answer.length === 0
                      ? 'border-amber-200 bg-amber-50/70 dark:border-amber-900/60 dark:bg-amber-950/30'
                      : studyMode
                      ? 'border-indigo-200 bg-indigo-50/70 dark:border-indigo-900/60 dark:bg-indigo-950/30'
                      : arraysEqual(selectedOpts, currentQ.answer)
                      ? 'border-emerald-200 bg-emerald-50/70 dark:border-emerald-900/60 dark:bg-emerald-950/30'
                      : 'border-rose-200 bg-rose-50/70 dark:border-rose-900/60 dark:bg-rose-950/30'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-sm font-bold">
                      {currentQ.answer.length === 0 ? (
                        <>
                          <Sparkles className="h-5 w-5 text-amber-600" />
                          <span className="text-amber-900 dark:text-amber-300">
                            粉笔导出错题 · 盲刷自测（你的选择：{selectedOpts.length ? selectedOpts.join('') : '未选'}）
                          </span>
                        </>
                      ) : studyMode ? (
                        <>
                          <Eye className="h-5 w-5 text-indigo-600" />
                          <span className="text-indigo-800 dark:text-indigo-300">
                            背题模式 · 标准答案：{currentQ.answer.join('')}
                          </span>
                        </>
                      ) : arraysEqual(selectedOpts, currentQ.answer) ? (
                        <>
                          <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                          <span className="text-emerald-800 dark:text-emerald-300">回答正确！</span>
                        </>
                      ) : (
                        <>
                          <AlertCircle className="h-5 w-5 text-rose-600" />
                          <span className="text-rose-800 dark:text-rose-300">
                            回答有误（已自动加入错题本）· 正确答案：{currentQ.answer.join('')}
                          </span>
                        </>
                      )}
                    </div>
                    <span className="rounded-md bg-white/80 px-2 py-0.5 text-[11px] font-semibold text-slate-700 dark:bg-slate-900/70 dark:text-slate-300">
                      考点：{currentQ.keyPoint}
                    </span>
                  </div>
                  <p className="mt-2.5 text-xs leading-relaxed text-slate-700 dark:text-slate-200">
                    <strong>{currentQ.answer.length === 0 ? '说明：' : '名师解析：'}</strong>
                    {currentQ.explanation}
                  </p>
                </div>
              )}
            </div>

            {/* Right Paginated Question Map (60 per page for 1300+ questions smooth performance) */}
            <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs lg:col-span-4 dark:border-slate-800 dark:bg-slate-900">
              {(() => {
                const PAGE_SIZE = 60;
                const totalPages = Math.max(1, Math.ceil(pool.length / PAGE_SIZE));
                const curPage = Math.floor(safeIdx / PAGE_SIZE);
                const start = curPage * PAGE_SIZE;
                const slice = pool.slice(start, start + PAGE_SIZE);
                return (
                  <>
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-slate-700 dark:text-slate-200">
                        题目导航 ({pool.length} 题)
                      </span>
                      <span className="text-[11px] text-slate-400">
                        第 {curPage + 1}/{totalPages} 页
                      </span>
                    </div>
                    <div className="mt-3 grid grid-cols-6 gap-2">
                      {slice.map((q, offset) => {
                        const idx = start + offset;
                        const att = state.questionAttempts[q.id];
                        const active = idx === safeIdx;
                        let cls =
                          'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-400';
                        if (active) {
                          cls = 'bg-blue-600 text-white ring-2 ring-blue-300';
                        } else if (att) {
                          cls = att.correct
                            ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300'
                            : 'bg-rose-100 text-rose-800 dark:bg-rose-950/70 dark:text-rose-300';
                        }
                        return (
                          <button
                            key={q.id}
                            onClick={() => resetQuestionState(idx)}
                            className={`h-8 rounded-lg text-xs font-bold transition ${cls}`}
                          >
                            {idx + 1}
                          </button>
                        );
                      })}
                    </div>
                    {totalPages > 1 && (
                      <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2.5 text-xs dark:border-slate-800">
                        <button
                          disabled={curPage === 0}
                          onClick={() => resetQuestionState(Math.max(0, (curPage - 1) * PAGE_SIZE))}
                          className="rounded-lg border border-slate-200 px-2.5 py-1 font-semibold text-slate-600 disabled:opacity-40 dark:border-slate-700 dark:text-slate-300"
                        >
                          上一页
                        </button>
                        <span className="text-[11px] text-slate-400">
                          {start + 1}–{Math.min(pool.length, start + PAGE_SIZE)} 题
                        </span>
                        <button
                          disabled={curPage >= totalPages - 1}
                          onClick={() => resetQuestionState(Math.min(pool.length - 1, (curPage + 1) * PAGE_SIZE))}
                          className="rounded-lg border border-slate-200 px-2.5 py-1 font-semibold text-slate-600 disabled:opacity-40 dark:border-slate-700 dark:text-slate-300"
                        >
                          下一页
                        </button>
                      </div>
                    )}
                  </>
                );
              })()}
            </div>
          </div>
        ) : null
      )}
    </div>
  );
};
