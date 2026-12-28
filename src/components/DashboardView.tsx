import React, { useState } from 'react';
import {
  BookOpen,
  Calendar,
  CheckCircle2,
  Flame,
  Layers,
  PenTool,
  Play,
  Target,
  TrendingUp,
  AlertCircle,
  Edit3,
  Check,
  Award,
} from 'lucide-react';
import {
  Flashcard,
  KnowledgeNote,
  NavTab,
  Question,
  SubjectId,
  UserStudyState,
} from '../types/study';
import { HUNAN_EXAM_FACTS, IMA_CATALOG, SUBJECTS } from '../data';
import { isDueForReview } from '../utils/sm2';

interface DashboardViewProps {
  state: UserStudyState;
  allNotes: KnowledgeNote[];
  allQuestions: Question[];
  allFlashcards: Flashcard[];
  onNavigate: (tab: NavTab, subjectFilter?: SubjectId) => void;
  onUpdateSettings: (patch: Partial<Pick<UserStudyState, 'examDate' | 'examTargetName' | 'dailyGoalQuestions'>>) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  state,
  allNotes,
  allQuestions,
  allFlashcards,
  onNavigate,
  onUpdateSettings,
}) => {
  const [editingExam, setEditingExam] = useState(false);
  const [draftDate, setDraftDate] = useState(state.examDate);
  const [draftName, setDraftName] = useState(state.examTargetName);
  const [draftGoal, setDraftGoal] = useState(state.dailyGoalQuestions);

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const targetDate = new Date(state.examDate + 'T00:00:00');
  const daysLeft = Math.max(0, Math.ceil((targetDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24)));

  const masteredCount = allNotes.filter((n) => state.mastery[n.id] === 'mastered').length;
  const reviewingCount = allNotes.filter((n) => state.mastery[n.id] === 'reviewing').length;
  const masteryPct = allNotes.length ? Math.round((masteredCount / allNotes.length) * 100) : 0;

  const dueFlashcardsCount = allFlashcards.filter((c) => isDueForReview(state.flashcardSM2[c.id])).length;
  const answeredTotal = Object.keys(state.questionAttempts).length;
  const correctTotal = Object.values(state.questionAttempts).filter((a) => a.correct).length;
  const accuracyPct = answeredTotal ? Math.round((correctTotal / answeredTotal) * 100) : 0;
  const dailyPct = Math.min(100, Math.round((state.todayAnsweredCount / Math.max(1, state.dailyGoalQuestions)) * 100));

  const saveExamConfig = () => {
    onUpdateSettings({
      examDate: draftDate || state.examDate,
      examTargetName: draftName.trim() || state.examTargetName,
      dailyGoalQuestions: Math.max(5, Math.min(200, Number(draftGoal) || 20)),
    });
    setEditingExam(false);
  };

  return (
    <div className="space-y-6 pb-8">
      {/* Hero Countdown Banner */}
      <section className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-slate-900 via-blue-950 to-indigo-900 p-6 text-white shadow-lg">
        <div className="pointer-events-none absolute -right-12 -top-12 h-48 w-48 rounded-full bg-blue-500/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-16 left-1/3 h-44 w-44 rounded-full bg-amber-400/15 blur-3xl" />

        <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-2.5">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-medium text-blue-100 backdrop-blur-sm">
              <Flame className="h-3.5 w-3.5 text-amber-400" />
              已连续备考打卡 {state.streakDays} 天 · 紧扣湖南省考与财经专业加试考情
            </div>

            {!editingExam ? (
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl font-bold tracking-tight sm:text-2xl">{state.examTargetName}</h1>
                <button
                  onClick={() => setEditingExam(true)}
                  className="inline-flex items-center gap-1 rounded-lg bg-white/10 px-2 py-1 text-xs text-blue-100 transition hover:bg-white/20"
                  title="修改考试目标与日期"
                >
                  <Edit3 className="h-3 w-3" /> 自定义目标
                </button>
              </div>
            ) : (
              <div className="mt-2 flex flex-wrap items-center gap-2 rounded-xl bg-white/10 p-3 backdrop-blur-sm">
                <input
                  value={draftName}
                  onChange={(e) => setDraftName(e.target.value)}
                  className="w-60 rounded-lg border border-white/20 bg-slate-900/60 px-2.5 py-1.5 text-sm text-white placeholder-slate-400 focus:border-blue-400 focus:outline-none"
                  placeholder="目标考试名称"
                />
                <input
                  type="date"
                  value={draftDate}
                  onChange={(e) => setDraftDate(e.target.value)}
                  className="rounded-lg border border-white/20 bg-slate-900/60 px-2.5 py-1.5 text-sm text-white focus:border-blue-400 focus:outline-none"
                />
                <label className="flex items-center gap-1.5 text-xs text-blue-100">
                  日目标题数:
                  <input
                    type="number"
                    min={5}
                    max={200}
                    value={draftGoal}
                    onChange={(e) => setDraftGoal(Number(e.target.value))}
                    className="w-16 rounded-lg border border-white/20 bg-slate-900/60 px-2 py-1.5 text-sm text-white focus:border-blue-400 focus:outline-none"
                  />
                </label>
                <button
                  onClick={saveExamConfig}
                  className="inline-flex items-center gap-1 rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-400"
                >
                  <Check className="h-3.5 w-3.5" /> 保存
                </button>
              </div>
            )}

            <p className="max-w-2xl text-sm text-blue-100/85">
              公共科目（行测 6 大模块 + 申论三级分类）与专业科目（经济学 15 章、财政 7 章、金融 5 章、会计/政府会计 9 章、审计 10 章及 2025 湖南经济热点）一站式闭环复习。
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-4 rounded-2xl border border-white/15 bg-white/10 px-5 py-4 backdrop-blur-md">
            <div className="text-center">
              <div className="flex items-center justify-center gap-1 text-xs text-blue-200">
                <Calendar className="h-3.5 w-3.5" /> 距离笔试 ({state.examDate})
              </div>
              <div className="mt-1 flex items-baseline justify-center gap-1">
                <span className="text-4xl font-extrabold tracking-tight text-amber-300">{daysLeft}</span>
                <span className="text-sm font-medium text-blue-100">天</span>
              </div>
            </div>
            <div className="h-12 w-px bg-white/20" />
            <div className="flex flex-col gap-2">
              <button
                onClick={() => onNavigate('practice')}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-amber-400 px-4 py-2 text-xs font-bold text-slate-950 shadow transition hover:bg-amber-300"
              >
                <Play className="h-3.5 w-3.5 fill-current" /> 立即刷题
              </button>
              <button
                onClick={() => onNavigate('flashcards')}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-white/15 px-4 py-2 text-xs font-semibold text-white transition hover:bg-white/25"
              >
                <Layers className="h-3.5 w-3.5" /> 复习闪卡 ({dueFlashcardsCount})
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 4 Daily KPI Cards */}
      <section className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>今日刷题进度</span>
            <Target className="h-4 w-4 text-blue-600 dark:text-blue-400" />
          </div>
          <div className="mt-2 flex items-baseline gap-1.5">
            <span className="text-2xl font-bold text-slate-900 dark:text-white">{state.todayAnsweredCount}</span>
            <span className="text-xs text-slate-500">/ {state.dailyGoalQuestions} 题</span>
          </div>
          <div className="mt-2.5 h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
            <div className="h-full rounded-full bg-blue-600 transition-all duration-500" style={{ width: `${dailyPct}%` }} />
          </div>
        </div>

        <div
          onClick={() => onNavigate('knowledge')}
          className="cursor-pointer rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs transition hover:border-emerald-300 dark:border-slate-800 dark:bg-slate-900"
        >
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>核心考点掌握</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
          </div>
          <div className="mt-2 flex items-baseline gap-1.5">
            <span className="text-2xl font-bold text-slate-900 dark:text-white">{masteredCount}</span>
            <span className="text-xs text-slate-500">/ {allNotes.length} 节 ({masteryPct}%)</span>
          </div>
          <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
            复习中 <span className="font-semibold text-amber-600 dark:text-amber-400">{reviewingCount}</span> 节 · IMA目录已打卡 {state.imaCheckedIds.length}/{IMA_CATALOG.length}
          </p>
        </div>

        <div
          onClick={() => onNavigate('practice')}
          className="cursor-pointer rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs transition hover:border-rose-300 dark:border-slate-800 dark:bg-slate-900"
        >
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>累计做题与错题本</span>
            <AlertCircle className="h-4 w-4 text-rose-500" />
          </div>
          <div className="mt-2 flex items-baseline gap-1.5">
            <span className="text-2xl font-bold text-slate-900 dark:text-white">{state.wrongQuestionIds.length}</span>
            <span className="text-xs text-rose-600 dark:text-rose-400">道待清零错题</span>
          </div>
          <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
            已刷 {answeredTotal}/{allQuestions.length} 题 · 正确率 <span className="font-semibold text-slate-800 dark:text-slate-200">{accuracyPct}%</span>
          </p>
        </div>

        <div
          onClick={() => onNavigate('flashcards')}
          className="cursor-pointer rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs transition hover:border-amber-300 dark:border-slate-800 dark:bg-slate-900"
        >
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>艾宾浩斯待复习闪卡</span>
            <Layers className="h-4 w-4 text-amber-500" />
          </div>
          <div className="mt-2 flex items-baseline gap-1.5">
            <span className="text-2xl font-bold text-slate-900 dark:text-white">{dueFlashcardsCount}</span>
            <span className="text-xs text-slate-500">/ {allFlashcards.length} 张</span>
          </div>
          <p className="mt-2 text-xs text-amber-600 dark:text-amber-400">
            {dueFlashcardsCount > 0 ? '建议每日清零公式与高频口诀卡 →' : '太棒了！今日闪卡已全部消化'}
          </p>
        </div>
      </section>

      {/* Subject Progress Matrix */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
            <BookOpen className="h-5 w-5 text-blue-600 dark:text-blue-400" />
            全科目复习进度全景（点击直达精学或刷题）
          </h2>
          <span className="text-xs text-slate-500 dark:text-slate-400">公共科目 + 财经专业加试全覆盖</span>
        </div>

        <div className="grid gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
          {SUBJECTS.map((sub) => {
            const subNotes = allNotes.filter((n) => n.subjectId === sub.id);
            const subMastered = subNotes.filter((n) => state.mastery[n.id] === 'mastered').length;
            const subQuestions = allQuestions.filter((q) => q.subjectId === sub.id);
            const pct = subNotes.length ? Math.round((subMastered / subNotes.length) * 100) : 0;

            return (
              <div
                key={sub.id}
                className="group flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs transition hover:-translate-y-0.5 hover:shadow-md dark:border-slate-800 dark:bg-slate-900"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <span className={`inline-flex rounded-lg border px-2 py-0.5 text-[11px] font-semibold ${sub.badgeClass}`}>
                      {sub.track === 'public' ? '公共科目' : '财经专业加试'}
                    </span>
                    <span className="text-xs font-medium text-slate-400">{subNotes.length} 精讲专题</span>
                  </div>
                  <h3 className="mt-2.5 text-sm font-bold text-slate-900 dark:text-white">{sub.name}</h3>
                  <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                    {sub.description}
                  </p>
                </div>

                <div className="mt-4 space-y-2.5">
                  <div>
                    <div className="mb-1 flex justify-between text-[11px] text-slate-500 dark:text-slate-400">
                      <span>已掌握 {subMastered}/{subNotes.length} 节</span>
                      <span className="font-semibold text-slate-700 dark:text-slate-200">{pct}%</span>
                    </div>
                    <div className="h-1.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                      <div
                        className={`h-full rounded-full bg-gradient-to-r ${sub.colorClass} transition-all duration-500`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>

                  <div className="flex gap-2">
                    <button
                      onClick={() => onNavigate('knowledge', sub.id)}
                      className="flex-1 rounded-lg bg-slate-100 px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-blue-50 hover:text-blue-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-blue-950/60 dark:hover:text-blue-300"
                    >
                      学知识点
                    </button>
                    <button
                      onClick={() => onNavigate('practice', sub.id)}
                      className="flex-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-blue-300 hover:text-blue-700 dark:border-slate-700 dark:text-slate-200 dark:hover:border-blue-700 dark:hover:text-blue-300"
                    >
                      刷题 ({subQuestions.length})
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Hunan Exam Cheat Sheet + Recent Mock Exams */}
      <section className="grid gap-5 lg:grid-cols-2">
        {/* Hunan 2025 Economic Core Data */}
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
              <TrendingUp className="h-4 w-4 text-rose-500" />
              2025 湖南经济核心数据速查（申论 / 财经加试论述必背）
            </h3>
            <button
              onClick={() => onNavigate('knowledge', 'hunan_hotspots')}
              className="shrink-0 whitespace-nowrap text-xs font-medium text-blue-600 hover:underline dark:text-blue-400"
            >
              查看完整解读 →
            </button>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
            {HUNAN_EXAM_FACTS.hunanEcon2025.map((item) => (
              <div
                key={item.label}
                className="rounded-xl border border-slate-100 bg-slate-50/80 p-3 dark:border-slate-800 dark:bg-slate-800/60"
              >
                <div className="text-[11px] text-slate-500 dark:text-slate-400">{item.label}</div>
                <div className="mt-1 text-sm font-bold text-slate-900 dark:text-white">{item.value}</div>
                <div className="mt-0.5 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">{item.delta}</div>
              </div>
            ))}
          </div>
          <div className="mt-3 rounded-xl bg-rose-50/70 p-3 text-xs leading-relaxed text-rose-900 dark:bg-rose-950/40 dark:text-rose-200">
            <strong>战略锚点：</strong>“三高四新”美好蓝图 · “4×4”现代化产业体系 · “4+4科创工程” · 长沙全球研发中心城市 · “两重两新”扩内需 · 民间投资占比 65.2%。
          </div>
        </div>

        {/* Hunan Xingce Breakdown & Subjective Entry */}
        <div className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div>
            <div className="flex items-center justify-between">
              <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
                <Award className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                湖南省考行测 120 题分布与实战节奏
              </h3>
              <button
                onClick={() => onNavigate('subjective')}
                className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap text-xs font-medium text-emerald-600 hover:underline dark:text-emerald-400"
              >
                <PenTool className="h-3 w-3" /> 去练申论/主观题 →
              </button>
            </div>
            <div className="mt-3.5 space-y-2">
              {HUNAN_EXAM_FACTS.xingceBreakdown.map((row) => (
                <div
                  key={row.module}
                  className="flex flex-col gap-0.5 rounded-xl border border-slate-100 bg-slate-50/70 px-3 py-2 text-xs sm:flex-row sm:items-center sm:justify-between dark:border-slate-800 dark:bg-slate-800/50"
                >
                  <div className="flex shrink-0 items-center gap-2">
                    <span className="whitespace-nowrap font-bold text-slate-800 dark:text-slate-100">{row.module}</span>
                    <span className="whitespace-nowrap rounded bg-blue-100 px-1.5 py-0.5 text-[11px] font-semibold text-blue-700 dark:bg-blue-950 dark:text-blue-300">
                      {row.count}
                    </span>
                  </div>
                  <span className="text-slate-500 dark:text-slate-400">{row.tip}</span>
                </div>
              ))}
            </div>
          </div>

          {state.mockExamHistory.length > 0 && (
            <div className="mt-4 border-t border-slate-100 pt-3 dark:border-slate-800">
              <div className="mb-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300">最近模考成绩</div>
              <div className="flex flex-wrap gap-2">
                {state.mockExamHistory.slice(0, 3).map((rec) => (
                  <div
                    key={rec.id}
                    className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs dark:border-slate-700 dark:bg-slate-800"
                  >
                    <span className="font-medium text-slate-700 dark:text-slate-200">{rec.title}</span>
                    <span className="ml-2 font-bold text-blue-600 dark:text-blue-400">{rec.score}分</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
