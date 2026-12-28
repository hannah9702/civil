import React, { useEffect, useState } from 'react';
import {
  CheckSquare,
  Clock,
  Eye,
  EyeOff,
  Lightbulb,
  Pause,
  PenTool,
  Play,
  RotateCcw,
  Square,
} from 'lucide-react';
import { SubjectiveDraft, UserStudyState } from '../types/study';
import { SUBJECTIVE_TASKS } from '../data';

interface SubjectiveViewProps {
  state: UserStudyState;
  onSaveDraft: (draft: SubjectiveDraft) => void;
}

export const SubjectiveView: React.FC<SubjectiveViewProps> = ({ state, onSaveDraft }) => {
  const [groupFilter, setGroupFilter] = useState<'all' | 'hunan_real' | 'with_answer' | 'finance_pro'>('all');
  const [activeId, setActiveId] = useState(SUBJECTIVE_TASKS[0].id);
  const [showAnswer, setShowAnswer] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [timerRunning, setTimerRunning] = useState(false);

  const filteredTasks = React.useMemo(() => {
    return SUBJECTIVE_TASKS.filter((t) => {
      if (groupFilter === 'hunan_real') return t.id.startsWith('sub-hn-');
      if (groupFilter === 'with_answer') return t.id.startsWith('sub-real-sl-') || t.id.startsWith('sub-sl-');
      if (groupFilter === 'finance_pro') return ['econ_essay', 'fiscal_finance', 'accounting_calc', 'auditing_case'].includes(t.category);
      return true;
    });
  }, [groupFilter]);

  const activeTask = filteredTasks.find((t) => t.id === activeId) ?? filteredTasks[0] ?? SUBJECTIVE_TASKS[0];
  const draft = state.subjectiveDrafts[activeTask.id] ?? {
    taskId: activeTask.id,
    content: '',
    checkedScoringPoints: [],
    updatedAt: Date.now(),
  };

  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => setElapsedSec((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [timerRunning]);

  const switchTask = (id: string) => {
    setActiveId(id);
    setShowAnswer(false);
    setTimerRunning(false);
    setElapsedSec(0);
  };

  const updateContent = (text: string) => {
    onSaveDraft({
      ...draft,
      taskId: activeTask.id,
      content: text,
      updatedAt: Date.now(),
    });
  };

  const toggleScoringPoint = (idx: number) => {
    const exists = draft.checkedScoringPoints.includes(idx);
    const next = exists
      ? draft.checkedScoringPoints.filter((i) => i !== idx)
      : [...draft.checkedScoringPoints, idx];
    onSaveDraft({
      ...draft,
      taskId: activeTask.id,
      checkedScoringPoints: next,
      updatedAt: Date.now(),
    });
  };

  const charCount = draft.content.replace(/\s+/g, '').length;
  const hitRate = Math.round((draft.checkedScoringPoints.length / activeTask.scoringPoints.length) * 100);
  const mins = Math.floor(elapsedSec / 60);
  const secs = elapsedSec % 60;

  return (
    <div className="space-y-4 pb-8">
      {/* Grouped Filter + Compact Dropdown Selector for 67 Subjective Tasks */}
      <div className="space-y-3 rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-1.5">
            {([
              { id: 'all', label: `全部实战题 (${SUBJECTIVE_TASKS.length})` },
              { id: 'hunan_real', label: `湖南真题申论2022–2026 (${SUBJECTIVE_TASKS.filter((t) => t.id.startsWith('sub-hn-')).length})` },
              { id: 'with_answer', label: `带官方答案申论 (${SUBJECTIVE_TASKS.filter((t) => t.id.startsWith('sub-real-sl-') || t.id.startsWith('sub-sl-')).length})` },
              { id: 'finance_pro', label: `财经专业主观题 (${SUBJECTIVE_TASKS.filter((t) => ['econ_essay', 'fiscal_finance', 'accounting_calc', 'auditing_case'].includes(t.category)).length})` },
            ] as const).map((grp) => (
              <button
                key={grp.id}
                onClick={() => setGroupFilter(grp.id)}
                className={`rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                  groupFilter === grp.id
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                {grp.label}
              </button>
            ))}
          </div>

          <select
            value={activeTask.id}
            onChange={(e) => switchTask(e.target.value)}
            className="max-w-full flex-1 min-w-[260px] rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-800 focus:border-emerald-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          >
            {filteredTasks.map((task, idx) => (
              <option key={task.id} value={task.id}>
                {idx + 1}. {task.categoryLabel} — {task.title.slice(0, 36)}
              </option>
            ))}
          </select>
        </div>

        <div className="flex gap-1.5 overflow-x-auto pb-1">
          {filteredTasks.slice(0, 12).map((task) => {
            const active = task.id === activeTask.id;
            const hasDraft = (state.subjectiveDrafts[task.id]?.content.trim().length ?? 0) > 0;
            return (
              <button
                key={task.id}
                onClick={() => switchTask(task.id)}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11px] font-bold transition ${
                  active
                    ? 'bg-slate-900 text-white dark:bg-emerald-600'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                <span>{task.categoryLabel}</span>
                {hasDraft && (
                  <span className={`h-1.5 w-1.5 rounded-full ${active ? 'bg-amber-300' : 'bg-emerald-500'}`} />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Split Studio */}
      <div className="grid gap-4 lg:grid-cols-12">
        {/* Left: Prompt & Background */}
        <div className="space-y-4 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs lg:col-span-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
              {activeTask.examType}
            </span>
            <span className="text-xs font-medium text-slate-500">
              建议 {activeTask.suggestedMinutes} 分钟 · {activeTask.wordLimit}
            </span>
          </div>

          <h2 className="text-lg font-extrabold leading-snug text-slate-900 dark:text-white">
            {activeTask.title}
          </h2>

          <div className="rounded-xl border border-slate-100 bg-slate-50/80 p-4 dark:border-slate-800 dark:bg-slate-800/50">
            <div className="mb-1.5 text-xs font-bold text-slate-600 dark:text-slate-300">给定背景 / 业务资料</div>
            <p className="whitespace-pre-line text-xs leading-relaxed text-slate-700 dark:text-slate-200">
              {activeTask.background}
            </p>
          </div>

          <div className="rounded-xl border-l-4 border-emerald-600 bg-emerald-50/60 p-4 dark:bg-emerald-950/25">
            <div className="mb-1 text-xs font-bold text-emerald-800 dark:text-emerald-300">作答要求</div>
            <p className="whitespace-pre-line text-xs font-medium leading-relaxed text-slate-800 dark:text-slate-100">
              {activeTask.prompt}
            </p>
          </div>

          <div className="rounded-xl border border-amber-200/80 bg-amber-50/50 p-3.5 dark:border-amber-900/50 dark:bg-amber-950/20">
            <div className="flex items-center gap-1.5 text-xs font-bold text-amber-800 dark:text-amber-300">
              <Lightbulb className="h-4 w-4" /> 阅卷提分要点
            </div>
            <ul className="mt-1.5 space-y-1 text-xs leading-relaxed text-amber-900 dark:text-amber-200">
              {activeTask.tips.map((t, i) => (
                <li key={i}>• {t}</li>
              ))}
            </ul>
          </div>
        </div>

        {/* Right: Timed Editor + Self-Assessment */}
        <div className="space-y-4 lg:col-span-7">
          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-800 dark:text-slate-100">
                <PenTool className="h-4 w-4 text-emerald-600" />
                实战作答区（自动本地保存）
              </div>
              <div className="flex items-center gap-2">
                <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                  已写 <strong className="text-blue-600 dark:text-blue-400">{charCount}</strong> 字
                </span>
                <div className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 font-mono text-xs font-bold text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                  <Clock className="h-3.5 w-3.5 text-emerald-600" />
                  {String(mins).padStart(2, '0')}:{String(secs).padStart(2, '0')}
                </div>
                <button
                  onClick={() => setTimerRunning((r) => !r)}
                  className="rounded-lg bg-slate-900 p-1.5 text-white hover:bg-blue-600 dark:bg-blue-600"
                  title={timerRunning ? '暂停计时' : '开始计时'}
                >
                  {timerRunning ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                </button>
                <button
                  onClick={() => {
                    setTimerRunning(false);
                    setElapsedSec(0);
                  }}
                  className="rounded-lg border border-slate-200 p-1.5 text-slate-500 hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800"
                  title="重置计时"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            <textarea
              rows={11}
              value={draft.content}
              onChange={(e) => updateContent(e.target.value)}
              placeholder="请先列好框架与总括词，再开始限时动笔作答（支持分录、公式与分条论述）..."
              className="essay-grid-textarea w-full rounded-xl border border-slate-200 bg-slate-50/40 px-4 py-2 text-sm text-slate-800 placeholder-slate-400 focus:border-emerald-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950/60 dark:text-slate-100"
            />

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
              <span className="text-[11px] text-slate-400">作答完成后可展开下方“采分点自评清单”与“高分参考答案”逐条对标</span>
              <button
                onClick={() => setShowAnswer((s) => !s)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-emerald-700"
              >
                {showAnswer ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                {showAnswer ? '收起参考答案与自评' : '展开采分点自评 & 参考答案'}
              </button>
            </div>
          </div>

          {showAnswer && (
            <div className="space-y-4 rounded-2xl border border-emerald-200/80 bg-white p-5 shadow-xs dark:border-emerald-900/60 dark:bg-slate-900">
              {/* Self-Scoring Checklist */}
              <div>
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    采分点自评清单（勾选你写到的核心要点）
                  </h3>
                  <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-bold text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                    要点命中率 {hitRate}%
                  </span>
                </div>
                <div className="mt-2.5 space-y-2">
                  {activeTask.scoringPoints.map((pt, idx) => {
                    const checked = draft.checkedScoringPoints.includes(idx);
                    return (
                      <button
                        key={idx}
                        onClick={() => toggleScoringPoint(idx)}
                        className={`flex w-full items-start gap-2.5 rounded-xl border p-3 text-left text-xs transition ${
                          checked
                            ? 'border-emerald-300 bg-emerald-50/70 text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-200'
                            : 'border-slate-200 bg-slate-50/60 text-slate-700 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-800/40 dark:text-slate-300'
                        }`}
                      >
                        {checked ? (
                          <CheckSquare className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                        ) : (
                          <Square className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                        )}
                        <span className="leading-relaxed">{pt}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Reference Answer */}
              <div className="border-t border-slate-100 pt-4 dark:border-slate-800">
                <h4 className="mb-2 text-sm font-bold text-slate-900 dark:text-white">高分范文 / 标准参考答案</h4>
                <div className="whitespace-pre-line rounded-xl bg-slate-50 p-4 font-sans text-xs leading-relaxed text-slate-800 dark:bg-slate-800/70 dark:text-slate-200">
                  {activeTask.referenceAnswer}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
