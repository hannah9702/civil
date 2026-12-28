import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookMarked,
  CheckCircle2,
  Circle,
  Clock,
  FileText,
  Lightbulb,
  Play,
  Plus,
  Search,
  Sparkles,
  Star,
} from 'lucide-react';
import {
  Flashcard,
  KnowledgeNote,
  MasteryStatus,
  SubjectId,
  UserStudyState,
} from '../types/study';
import { SUBJECTS, SUBJECT_MAP } from '../data';

interface KnowledgeViewProps {
  state: UserStudyState;
  allNotes: KnowledgeNote[];
  initialSubject: SubjectId | 'all';
  onSetMastery: (noteId: string, status: MasteryStatus) => void;
  onSavePersonalNote: (noteId: string, text: string) => void;
  onQuickCreateFlashcard: (card: Omit<Flashcard, 'id'>) => void;
  onJumpPractice: (subjectId: SubjectId) => void;
}

export const KnowledgeView: React.FC<KnowledgeViewProps> = ({
  state,
  allNotes,
  initialSubject,
  onSetMastery,
  onSavePersonalNote,
  onQuickCreateFlashcard,
  onJumpPractice,
}) => {
  const [selectedSubject, setSelectedSubject] = useState<SubjectId | 'all'>(initialSubject);
  const [statusFilter, setStatusFilter] = useState<'all' | MasteryStatus>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeNoteId, setActiveNoteId] = useState<string>(() => {
    const firstMatch = allNotes.find((n) => initialSubject === 'all' || n.subjectId === initialSubject);
    return firstMatch?.id ?? allNotes[0]?.id ?? '';
  });
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  React.useEffect(() => {
    setSelectedSubject(initialSubject);
    const first = allNotes.find((n) => initialSubject === 'all' || n.subjectId === initialSubject);
    if (first) setActiveNoteId(first.id);
  }, [initialSubject, allNotes]);

  const filteredNotes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allNotes.filter((note) => {
      if (selectedSubject !== 'all' && note.subjectId !== selectedSubject) return false;
      const st: MasteryStatus = state.mastery[note.id] ?? 'unstarted';
      if (statusFilter !== 'all' && st !== statusFilter) return false;
      if (!q) return true;
      return (
        note.title.toLowerCase().includes(q) ||
        note.chapter.toLowerCase().includes(q) ||
        note.summary.toLowerCase().includes(q) ||
        note.tags.some((t) => t.toLowerCase().includes(q)) ||
        note.keyPoints.some((k) => k.toLowerCase().includes(q))
      );
    });
  }, [allNotes, selectedSubject, statusFilter, searchQuery, state.mastery]);

  const activeNote = useMemo(
    () => filteredNotes.find((n) => n.id === activeNoteId) ?? filteredNotes[0] ?? null,
    [filteredNotes, activeNoteId]
  );

  const handleCreateCardFromNote = (note: KnowledgeNote) => {
    onQuickCreateFlashcard({
      subjectId: note.subjectId,
      chapter: note.chapter,
      tag: '知识点转卡',
      front: `【${note.chapter}】${note.title} — 核心考点与公式是什么？`,
      back: `${note.summary}\n\n核心要点：\n${note.keyPoints.slice(0, 3).map((p, i) => `${i + 1}. ${p}`).join('\n')}`,
      isCustom: true,
    });
    setToastMsg('已将该知识点加入闪卡记忆库！');
    setTimeout(() => setToastMsg(null), 2500);
  };

  const renderStatusBadge = (st: MasteryStatus) => {
    if (st === 'mastered') {
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
          <CheckCircle2 className="h-3 w-3" /> 已掌握
        </span>
      );
    }
    if (st === 'reviewing') {
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-700 dark:bg-amber-950/60 dark:text-amber-300">
          <Clock className="h-3 w-3" /> 需复习
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-500 dark:bg-slate-800 dark:text-slate-400">
        <Circle className="h-3 w-3" /> 未开始
      </span>
    );
  };

  return (
    <div className="space-y-4 pb-8">
      {toastMsg && (
        <div className="fixed right-5 top-20 z-50 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white shadow-lg dark:bg-blue-600">
          {toastMsg}
        </div>
      )}

      {/* Subject Filter Strip */}
      <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-slate-200/80 bg-white p-3 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <button
          onClick={() => setSelectedSubject('all')}
          className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
            selectedSubject === 'all'
              ? 'bg-slate-900 text-white dark:bg-blue-600'
              : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
          }`}
        >
          全部科目 ({allNotes.length})
        </button>
        {SUBJECTS.map((s) => {
          const count = allNotes.filter((n) => n.subjectId === s.id).length;
          const active = selectedSubject === s.id;
          return (
            <button
              key={s.id}
              onClick={() => setSelectedSubject(s.id)}
              className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                active
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
              }`}
            >
              {s.shortName} ({count})
            </button>
          );
        })}
      </div>

      {/* Main Split Workspace */}
      <div className="grid gap-4 lg:grid-cols-12">
        {/* Left Chapter List */}
        <div className="flex flex-col rounded-2xl border border-slate-200/80 bg-white shadow-xs lg:sticky lg:top-20 lg:col-span-4 lg:self-start xl:col-span-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="space-y-2.5 border-b border-slate-100 p-3.5 dark:border-slate-800">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="搜索知识点、公式、口诀、IS-LM..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-xs text-slate-800 placeholder-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>
            <div className="flex gap-1.5">
              {(['all', 'unstarted', 'reviewing', 'mastered'] as const).map((st) => (
                <button
                  key={st}
                  onClick={() => setStatusFilter(st)}
                  className={`flex-1 rounded-lg py-1 text-[11px] font-semibold transition ${
                    statusFilter === st
                      ? 'bg-blue-50 text-blue-700 ring-1 ring-blue-200 dark:bg-blue-950/70 dark:text-blue-300 dark:ring-blue-800'
                      : 'text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800'
                  }`}
                >
                  {st === 'all' ? '全部' : st === 'unstarted' ? '未学' : st === 'reviewing' ? '需复习' : '已掌握'}
                </button>
              ))}
            </div>
          </div>

          <div className="max-h-[420px] divide-y divide-slate-100 overflow-y-auto lg:max-h-[72vh] dark:divide-slate-800">
            {filteredNotes.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-400">未找到匹配的知识点，请更换筛选条件</div>
            ) : (
              filteredNotes.map((note) => {
                const isSelected = activeNote?.id === note.id;
                const st: MasteryStatus = state.mastery[note.id] ?? 'unstarted';
                const subMeta = SUBJECT_MAP[note.subjectId];
                return (
                  <button
                    key={note.id}
                    onClick={() => setActiveNoteId(note.id)}
                    className={`w-full p-3.5 text-left transition ${
                      isSelected
                        ? 'bg-blue-50/80 dark:bg-blue-950/40'
                        : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className={`rounded border px-1.5 py-0.5 text-[10px] font-semibold ${subMeta?.badgeClass ?? ''}`}>
                        {subMeta?.shortName}
                      </span>
                      {renderStatusBadge(st)}
                    </div>
                    <div className="mt-1.5 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                      {note.chapter}
                    </div>
                    <div className={`mt-0.5 text-sm font-bold ${isSelected ? 'text-blue-700 dark:text-blue-300' : 'text-slate-800 dark:text-slate-100'}`}>
                      {note.title}
                    </div>
                    <div className="mt-1.5 flex items-center gap-1">
                      {Array.from({ length: 3 }).map((_, idx) => (
                        <Star
                          key={idx}
                          className={`h-3 w-3 ${
                            idx < note.importance ? 'fill-amber-400 text-amber-400' : 'text-slate-200 dark:text-slate-700'
                          }`}
                        />
                      ))}
                      <span className="ml-1 text-[10px] text-slate-400">
                        {note.importance === 3 ? '超高频必考' : note.importance === 2 ? '高频重点' : '基础了解'}
                      </span>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Right Detailed Study Reader */}
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs lg:col-span-8 xl:col-span-8 dark:border-slate-800 dark:bg-slate-900">
          {!activeNote ? (
            <div className="flex h-64 items-center justify-center text-sm text-slate-400">
              请从左侧选择一个知识点开始精学
            </div>
          ) : (
            <div className="space-y-6">
              {/* Header */}
              <div className="border-b border-slate-100 pb-4 dark:border-slate-800">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`rounded-lg border px-2 py-0.5 text-xs font-semibold ${SUBJECT_MAP[activeNote.subjectId]?.badgeClass ?? ''}`}>
                      {SUBJECT_MAP[activeNote.subjectId]?.name}
                    </span>
                    <span className="text-xs font-medium text-slate-500 dark:text-slate-400">{activeNote.chapter}</span>
                  </div>

                  {/* Mastery 3-way control */}
                  <div className="flex items-center gap-1 rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
                    {([
                      { key: 'unstarted', label: '未学' },
                      { key: 'reviewing', label: '需复习' },
                      { key: 'mastered', label: '已掌握' },
                    ] as const).map((item) => {
                      const current = state.mastery[activeNote.id] ?? 'unstarted';
                      const active = current === item.key;
                      return (
                        <button
                          key={item.key}
                          onClick={() => onSetMastery(activeNote.id, item.key)}
                          className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                            active
                              ? item.key === 'mastered'
                                ? 'bg-emerald-600 text-white shadow-xs'
                                : item.key === 'reviewing'
                                ? 'bg-amber-500 text-white shadow-xs'
                                : 'bg-white text-slate-800 shadow-xs dark:bg-slate-700 dark:text-white'
                              : 'text-slate-500 hover:text-slate-800 dark:text-slate-400'
                          }`}
                        >
                          {item.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <h2 className="mt-3 text-xl font-extrabold tracking-tight text-slate-900 dark:text-white">
                  {activeNote.title}
                </h2>

                <div className="mt-2.5 flex flex-wrap items-center gap-2">
                  {activeNote.tags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                    >
                      #{tag}
                    </span>
                  ))}
                  {activeNote.imaRef && (
                    <span className="inline-flex items-center gap-1 rounded-md bg-indigo-50 px-2 py-0.5 text-[11px] font-medium text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
                      <FileText className="h-3 w-3" /> 对标 ima 资料：{activeNote.imaRef}
                    </span>
                  )}
                </div>

                <div className="mt-4 flex flex-wrap gap-2">
                  <button
                    onClick={() => onJumpPractice(activeNote.subjectId)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-blue-700"
                  >
                    <Play className="h-3.5 w-3.5 fill-current" /> 刷本学科专项题
                  </button>
                  <button
                    onClick={() => handleCreateCardFromNote(activeNote)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:border-amber-300 hover:bg-amber-50 hover:text-amber-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                  >
                    <Plus className="h-3.5 w-3.5" /> 一键生成记忆闪卡
                  </button>
                </div>
              </div>

              {/* Summary Callout */}
              <div className="rounded-xl border-l-4 border-blue-600 bg-blue-50/70 p-4 text-sm leading-relaxed text-slate-800 dark:bg-blue-950/30 dark:text-slate-200">
                <div className="mb-1 text-xs font-bold uppercase tracking-wider text-blue-700 dark:text-blue-400">
                  考情导读
                </div>
                {activeNote.summary}
              </div>

              {/* Core Key Points */}
              <div className="space-y-2.5">
                <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
                  <BookMarked className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                  核心考点精讲
                </h3>
                <ul className="space-y-2.5">
                  {activeNote.keyPoints.map((pt, i) => (
                    <li
                      key={i}
                      className="flex gap-3 rounded-xl border border-slate-100 bg-slate-50/70 p-3.5 text-sm leading-relaxed text-slate-700 dark:border-slate-800 dark:bg-slate-800/50 dark:text-slate-200"
                    >
                      <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-blue-600 text-[11px] font-bold text-white">
                        {i + 1}
                      </span>
                      <div className="whitespace-pre-line">{pt}</div>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Formulas */}
              {activeNote.formulas && activeNote.formulas.length > 0 && (
                <div className="space-y-2.5">
                  <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
                    <Sparkles className="h-4 w-4 text-amber-500" />
                    必背核心公式与模型
                  </h3>
                  <div className="grid gap-3 sm:grid-cols-2">
                    {activeNote.formulas.map((f, idx) => (
                      <div
                        key={idx}
                        className="rounded-xl border border-amber-200/80 bg-amber-50/50 p-3.5 dark:border-amber-900/60 dark:bg-amber-950/20"
                      >
                        <div className="text-xs font-bold text-amber-800 dark:text-amber-300">{f.name}</div>
                        <div className="mt-1.5 rounded-lg bg-white px-3 py-2 font-mono text-xs font-bold text-slate-900 shadow-2xs dark:bg-slate-900 dark:text-amber-200">
                          {f.expr}
                        </div>
                        <div className="mt-1.5 text-xs text-slate-600 dark:text-slate-400">{f.desc}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Comparison Tables */}
              {activeNote.comparisons && activeNote.comparisons.length > 0 && (
                <div className="space-y-3">
                  {activeNote.comparisons.map((tbl, tIdx) => (
                    <div key={tIdx} className="overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800">
                      {tbl.title && (
                        <div className="border-b border-slate-200 bg-slate-50 px-4 py-2 text-xs font-bold text-slate-800 dark:border-slate-800 dark:bg-slate-800/80 dark:text-slate-100">
                          {tbl.title}
                        </div>
                      )}
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs">
                          <thead className="bg-slate-100/70 text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                            <tr>
                              {tbl.headers.map((h, i) => (
                                <th key={i} className="whitespace-nowrap px-3.5 py-2.5 font-bold">
                                  {h}
                                </th>
                              ))}
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                            {tbl.rows.map((row, rIdx) => (
                              <tr key={rIdx} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                                {row.map((cell, cIdx) => (
                                  <td
                                    key={cIdx}
                                    className={`px-3.5 py-2.5 leading-relaxed ${
                                      cIdx === 0 ? 'font-semibold text-slate-900 dark:text-white' : 'text-slate-600 dark:text-slate-300'
                                    }`}
                                  >
                                    {cell}
                                  </td>
                                ))}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Mnemonics & Pitfalls */}
              {(activeNote.mnemonics?.length || activeNote.pitfalls?.length) ? (
                <div
                  className={`grid gap-3.5 ${
                    activeNote.mnemonics?.length && activeNote.pitfalls?.length ? 'sm:grid-cols-2' : 'grid-cols-1'
                  }`}
                >
                {activeNote.mnemonics && activeNote.mnemonics.length > 0 && (
                  <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/60 p-4 dark:border-emerald-900/60 dark:bg-emerald-950/25">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-800 dark:text-emerald-300">
                      <Lightbulb className="h-4 w-4" /> 速记口诀与秒杀锚点
                    </div>
                    <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-emerald-900 dark:text-emerald-200">
                      {activeNote.mnemonics.map((m, i) => (
                        <li key={i}>• {m}</li>
                      ))}
                    </ul>
                  </div>
                )}
                {activeNote.pitfalls && activeNote.pitfalls.length > 0 && (
                  <div className="rounded-xl border border-rose-200/80 bg-rose-50/60 p-4 dark:border-rose-900/60 dark:bg-rose-950/25">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-rose-800 dark:text-rose-300">
                      <AlertTriangle className="h-4 w-4" /> 高频易错与避坑提示
                    </div>
                    <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-rose-900 dark:text-rose-200">
                      {activeNote.pitfalls.map((p, i) => (
                        <li key={i}>• {p}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
              ) : null}

              {/* Personal Study Annotation */}
              <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 dark:border-slate-800 dark:bg-slate-800/40">
                <div className="mb-2 flex items-center justify-between text-xs font-bold text-slate-700 dark:text-slate-200">
                  <span>我的专属批注 / ima 蓝皮书补充笔记（自动本地保存）</span>
                  <span className="font-normal text-slate-400">支持随手记错因或老师补充口诀</span>
                </div>
                <textarea
                  rows={3}
                  value={state.personalNotes[activeNote.id] ?? ''}
                  onChange={(e) => onSavePersonalNote(activeNote.id, e.target.value)}
                  placeholder="在这里记录你的理解、易混点，或从 ima 知识库 PDF 中摘录的补充细节..."
                  className="w-full rounded-xl border border-slate-200 bg-white p-3 text-xs leading-relaxed text-slate-800 placeholder-slate-400 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                />
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
