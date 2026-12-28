import React, { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  Bot,
  ClipboardCheck,
  Database,
  Download,
  GraduationCap,
  Layers,
  LayoutDashboard,
  Moon,
  PenTool,
  Search,
  Sun,
  X,
} from 'lucide-react';
import {
  Flashcard,
  KnowledgeNote,
  MasteryStatus,
  MockExamRecord,
  NavTab,
  Question,
  SubjectId,
  SubjectiveDraft,
  UserStudyState,
} from './types/study';
import {
  BUILTIN_FLASHCARDS,
  BUILTIN_NOTES,
  BUILTIN_QUESTIONS,
  IMA_CATALOG,
  SUBJECT_MAP,
} from './data';
import { createDefaultState, loadStudyState, saveStudyState } from './utils/storage';
import { calculateNextSM2, isDueForReview, ReviewQuality } from './utils/sm2';
import { DashboardView } from './components/DashboardView';
import { AiCoachView } from './components/AiCoachView';
import { KnowledgeView } from './components/KnowledgeView';
import { PracticeView } from './components/PracticeView';
import { FlashcardsView } from './components/FlashcardsView';
import { SubjectiveView } from './components/SubjectiveView';
import { ImaSyncView } from './components/ImaSyncView';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

const NAV_ITEMS: { id: NavTab; label: string; shortLabel: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'dashboard', label: '备考驾驶舱', shortLabel: '总览', icon: LayoutDashboard },
  { id: 'ai_coach', label: 'AI伴学课堂', shortLabel: 'AI私教', icon: Bot },
  { id: 'knowledge', label: '三科知识库', shortLabel: '知识库', icon: BookOpen },
  { id: 'practice', label: '刷题与模考', shortLabel: '刷题', icon: ClipboardCheck },
  { id: 'flashcards', label: '艾宾浩斯闪卡', shortLabel: '闪卡', icon: Layers },
  { id: 'subjective', label: '申论/主观题', shortLabel: '主观题', icon: PenTool },
  { id: 'ima_sync', label: 'IMA台账/导入', shortLabel: '资料库', icon: Database },
];

export default function App() {
  const [state, setState] = useState<UserStudyState>(() => loadStudyState());
  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');
  const [subjectFocus, setSubjectFocus] = useState<SubjectId | 'all'>('all');
  const [searchOpen, setSearchOpen] = useState(false);
  const [globalQuery, setGlobalQuery] = useState('');
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);

  // Sync theme class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (state.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [state.theme]);

  // Persist state to localStorage
  useEffect(() => {
    saveStudyState(state);
  }, [state]);

  // Listen for PWA install prompt & Ctrl+K shortcut
  useEffect(() => {
    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };
    const handleKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((open) => !open);
      } else if (e.key === 'Escape') {
        setSearchOpen(false);
      }
    };
    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    window.addEventListener('keydown', handleKey);
    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
      window.removeEventListener('keydown', handleKey);
    };
  }, []);

  const allNotes = useMemo(() => [...state.customNotes, ...BUILTIN_NOTES], [state.customNotes]);
  const allQuestions = useMemo(() => [...state.customQuestions, ...BUILTIN_QUESTIONS], [state.customQuestions]);
  const allFlashcards = useMemo(() => [...state.customFlashcards, ...BUILTIN_FLASHCARDS], [state.customFlashcards]);

  const dueFlashcardsCount = useMemo(
    () => allFlashcards.filter((c) => isDueForReview(state.flashcardSM2[c.id])).length,
    [allFlashcards, state.flashcardSM2]
  );

  // Global quick search results
  const searchResults = useMemo(() => {
    const q = globalQuery.trim().toLowerCase();
    if (!q) return { notes: [], questions: [], ima: [] };
    return {
      notes: allNotes
        .filter(
          (n) =>
            n.title.toLowerCase().includes(q) ||
            n.chapter.toLowerCase().includes(q) ||
            n.summary.toLowerCase().includes(q) ||
            n.keyPoints.some((k) => k.toLowerCase().includes(q))
        )
        .slice(0, 6),
      questions: allQuestions
        .filter((item) => item.stem.toLowerCase().includes(q) || item.keyPoint.toLowerCase().includes(q))
        .slice(0, 5),
      ima: IMA_CATALOG.filter((item) => item.title.toLowerCase().includes(q)).slice(0, 5),
    };
  }, [globalQuery, allNotes, allQuestions]);

  // Handlers
  const handleNavigate = (tab: NavTab, subject?: SubjectId) => {
    setSubjectFocus(subject ?? 'all');
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSetMastery = (noteId: string, status: MasteryStatus) => {
    setState((prev) => ({
      ...prev,
      mastery: { ...prev.mastery, [noteId]: status },
    }));
  };

  const handleSavePersonalNote = (noteId: string, text: string) => {
    setState((prev) => ({
      ...prev,
      personalNotes: { ...prev.personalNotes, [noteId]: text },
    }));
  };

  const handleRecordAttempt = (q: Question, selected: string[], isCorrect: boolean) => {
    setState((prev) => {
      const wrongSet = new Set(prev.wrongQuestionIds);
      if (!isCorrect) {
        wrongSet.add(q.id);
      }
      return {
        ...prev,
        todayAnsweredCount: prev.todayAnsweredCount + 1,
        questionAttempts: {
          ...prev.questionAttempts,
          [q.id]: {
            questionId: q.id,
            selected,
            correct: isCorrect,
            timestamp: Date.now(),
          },
        },
        wrongQuestionIds: Array.from(wrongSet),
      };
    });
  };

  const handleToggleBookmark = (qId: string) => {
    setState((prev) => {
      const exists = prev.bookmarkedQuestionIds.includes(qId);
      return {
        ...prev,
        bookmarkedQuestionIds: exists
          ? prev.bookmarkedQuestionIds.filter((id) => id !== qId)
          : [qId, ...prev.bookmarkedQuestionIds],
      };
    });
  };

  const handleRemoveWrong = (qId: string) => {
    setState((prev) => ({
      ...prev,
      wrongQuestionIds: prev.wrongQuestionIds.filter((id) => id !== qId),
    }));
  };

  const handleSaveMockExam = (rec: MockExamRecord) => {
    setState((prev) => ({
      ...prev,
      mockExamHistory: [rec, ...prev.mockExamHistory].slice(0, 20),
    }));
  };

  const handleReviewCard = (cardId: string, quality: ReviewQuality) => {
    setState((prev) => ({
      ...prev,
      flashcardSM2: {
        ...prev.flashcardSM2,
        [cardId]: calculateNextSM2(prev.flashcardSM2[cardId], quality),
      },
    }));
  };

  const handleAddFlashcard = (card: Omit<Flashcard, 'id'>) => {
    const newCard: Flashcard = {
      ...card,
      id: `custom-fc-${Date.now()}`,
    };
    setState((prev) => ({
      ...prev,
      customFlashcards: [newCard, ...prev.customFlashcards],
    }));
  };

  const handleSaveDraft = (draft: SubjectiveDraft) => {
    setState((prev) => ({
      ...prev,
      subjectiveDrafts: {
        ...prev.subjectiveDrafts,
        [draft.taskId]: draft,
      },
    }));
  };

  const handleToggleImaChecked = (imaId: string) => {
    setState((prev) => {
      const exists = prev.imaCheckedIds.includes(imaId);
      return {
        ...prev,
        imaCheckedIds: exists
          ? prev.imaCheckedIds.filter((id) => id !== imaId)
          : [...prev.imaCheckedIds, imaId],
      };
    });
  };

  const handleImportCustomNote = (note: KnowledgeNote) => {
    setState((prev) => ({
      ...prev,
      customNotes: [note, ...prev.customNotes],
    }));
  };

  const handleImportCustomQuestions = (questions: Question[]) => {
    setState((prev) => ({
      ...prev,
      customQuestions: [...questions, ...prev.customQuestions],
    }));
  };

  const handleInstallPwa = async () => {
    if (!installPrompt) return;
    await installPrompt.prompt();
    setInstallPrompt(null);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      {/* Desktop Left Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 flex-col border-r border-slate-200/80 bg-white lg:flex dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-2.5 border-b border-slate-100 px-5 py-4 dark:border-slate-800">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-blue-700 to-indigo-600 text-white shadow-sm">
            <GraduationCap className="h-5 w-5" />
          </div>
          <div>
            <div className="text-sm font-extrabold tracking-tight text-slate-900 dark:text-white">湘考智学</div>
            <div className="text-[11px] font-medium text-slate-400">行测 · 申论 · 财经全栈</div>
          </div>
        </div>

        <nav className="flex-1 space-y-1 p-3">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => handleNavigate(item.id)}
                className={`flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-semibold transition ${
                  active
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon className="h-4 w-4" />
                  {item.label}
                </span>
                {item.id === 'flashcards' && dueFlashcardsCount > 0 && (
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                      active ? 'bg-white/20 text-white' : 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300'
                    }`}
                  >
                    {dueFlashcardsCount}
                  </span>
                )}
                {item.id === 'practice' && state.wrongQuestionIds.length > 0 && (
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                      active ? 'bg-white/20 text-white' : 'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300'
                    }`}
                  >
                    错{state.wrongQuestionIds.length}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="space-y-2 border-t border-slate-100 p-4 dark:border-slate-800">
          {installPrompt && (
            <button
              onClick={handleInstallPwa}
              className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-amber-400 px-3 py-2 text-xs font-bold text-slate-950 shadow-xs hover:bg-amber-300"
            >
              <Download className="h-3.5 w-3.5" /> 安装到桌面/主屏
            </button>
          )}
          <div className="rounded-xl bg-slate-50 p-3 text-[11px] leading-relaxed text-slate-500 dark:bg-slate-800/60 dark:text-slate-400">
            <div className="font-bold text-slate-700 dark:text-slate-200">离线 PWA 模式就绪</div>
            所有进度保存在本地浏览器，断网亦可流畅刷题与背闪卡。
          </div>
        </div>
      </aside>

      {/* Main Content Shell */}
      <div className="flex min-h-screen flex-col lg:pl-60">
        {/* Sticky Top Header */}
        <header className="sticky top-0 z-20 flex items-center justify-between gap-3 border-b border-slate-200/80 bg-white/85 px-4 py-3 backdrop-blur-md sm:px-6 dark:border-slate-800 dark:bg-slate-900/85">
          <div className="flex items-center gap-2 lg:hidden">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-600 text-white">
              <GraduationCap className="h-4 w-4" />
            </div>
            <span className="text-sm font-extrabold text-slate-900 dark:text-white">湘考智学</span>
          </div>

          <button
            onClick={() => setSearchOpen(true)}
            className="flex flex-1 max-w-md items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs text-slate-400 transition hover:border-blue-300 hover:bg-white dark:border-slate-700 dark:bg-slate-800 dark:hover:border-blue-700"
          >
            <span className="flex items-center gap-2">
              <Search className="h-3.5 w-3.5" />
              全站速搜知识点、公式、真题、ima目录...
            </span>
            <kbd className="hidden rounded border border-slate-200 bg-white px-1.5 py-0.5 font-mono text-[10px] text-slate-400 sm:inline-block dark:border-slate-700 dark:bg-slate-900">
              Ctrl K
            </kbd>
          </button>

          <div className="flex items-center gap-2">
            {installPrompt && (
              <button
                onClick={handleInstallPwa}
                className="inline-flex items-center gap-1 rounded-xl bg-amber-400 px-2.5 py-1.5 text-xs font-bold text-slate-950 lg:hidden"
              >
                <Download className="h-3.5 w-3.5" /> 安装App
              </button>
            )}
            <button
              onClick={() =>
                setState((prev) => ({
                  ...prev,
                  theme: prev.theme === 'dark' ? 'light' : 'dark',
                }))
              }
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-amber-300"
              title="切换深色/浅色护眼主题"
            >
              {state.theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
          </div>
        </header>

        {/* Active View Body */}
        <main className="mx-auto w-full max-w-7xl flex-1 px-4 pt-5 pb-20 sm:px-6 lg:pb-8">
          {activeTab === 'dashboard' && (
            <DashboardView
              state={state}
              allNotes={allNotes}
              allQuestions={allQuestions}
              allFlashcards={allFlashcards}
              onNavigate={handleNavigate}
              onUpdateSettings={(patch) => setState((prev) => ({ ...prev, ...patch }))}
            />
          )}

          {activeTab === 'ai_coach' && (
            <AiCoachView
              state={state}
              allNotes={allNotes}
              allQuestions={allQuestions}
              allFlashcards={allFlashcards}
              onNavigate={handleNavigate}
              onSetMastery={handleSetMastery}
            />
          )}

          {activeTab === 'knowledge' && (
            <KnowledgeView
              state={state}
              allNotes={allNotes}
              initialSubject={subjectFocus}
              onSetMastery={handleSetMastery}
              onSavePersonalNote={handleSavePersonalNote}
              onQuickCreateFlashcard={handleAddFlashcard}
              onJumpPractice={(sub) => handleNavigate('practice', sub)}
            />
          )}

          {activeTab === 'practice' && (
            <PracticeView
              state={state}
              allQuestions={allQuestions}
              initialSubject={subjectFocus}
              onRecordAttempt={handleRecordAttempt}
              onToggleBookmark={handleToggleBookmark}
              onRemoveWrong={handleRemoveWrong}
              onSaveMockExam={handleSaveMockExam}
            />
          )}

          {activeTab === 'flashcards' && (
            <FlashcardsView
              state={state}
              allFlashcards={allFlashcards}
              onReviewCard={handleReviewCard}
              onAddFlashcard={handleAddFlashcard}
            />
          )}

          {activeTab === 'subjective' && (
            <SubjectiveView state={state} onSaveDraft={handleSaveDraft} />
          )}

          {activeTab === 'ima_sync' && (
            <ImaSyncView
              state={state}
              onToggleImaChecked={handleToggleImaChecked}
              onJumpSubject={(sub) => handleNavigate('knowledge', sub)}
              onImportCustomNote={handleImportCustomNote}
              onImportCustomQuestions={handleImportCustomQuestions}
              onRestoreBackup={(restored) => setState(restored)}
              onResetAll={() => setState(createDefaultState())}
            />
          )}
        </main>
      </div>

      {/* Mobile Bottom Navigation Bar */}
      <nav className="pb-safe fixed inset-x-0 bottom-0 z-30 flex items-center justify-around border-t border-slate-200/90 bg-white/95 px-1 pt-1.5 backdrop-blur-md lg:hidden dark:border-slate-800 dark:bg-slate-900/95">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => handleNavigate(item.id)}
              className={`flex flex-1 flex-col items-center gap-0.5 rounded-xl py-1 text-[10px] font-bold transition ${
                active ? 'text-blue-600 dark:text-blue-400' : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              <Icon className="h-4 w-4" />
              <span>{item.shortLabel}</span>
            </button>
          );
        })}
      </nav>

      {/* Global Command Search Modal */}
      {searchOpen && (
        <div
          onClick={() => setSearchOpen(false)}
          className="fixed inset-0 z-50 flex items-start justify-center bg-slate-950/50 px-4 pt-16 backdrop-blur-xs"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-slate-900"
          >
            <div className="flex items-center gap-2 border-b border-slate-100 px-4 py-3 dark:border-slate-800">
              <Search className="h-4 w-4 text-blue-600" />
              <input
                autoFocus
                value={globalQuery}
                onChange={(e) => setGlobalQuery(e.target.value)}
                placeholder="输入关键词快速定位：如 IS-LM、平行记账、百化分、谷贱伤农、三高四新..."
                className="flex-1 bg-transparent text-sm text-slate-900 placeholder-slate-400 focus:outline-none dark:text-white"
              />
              <button
                onClick={() => setSearchOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="max-h-[65vh] space-y-4 overflow-y-auto p-4">
              {!globalQuery.trim() ? (
                <div className="py-6 text-center text-xs text-slate-400">
                  支持检索全部行测、申论、经济学15章、财政、金融、会计/政府会计、审计精讲与题库及 73 份 ima 原目录
                </div>
              ) : (
                <>
                  {searchResults.notes.length > 0 && (
                    <div>
                      <div className="mb-1.5 text-[11px] font-bold uppercase text-slate-400">匹配知识点</div>
                      <div className="space-y-1">
                        {searchResults.notes.map((n) => (
                          <button
                            key={n.id}
                            onClick={() => {
                              handleNavigate('knowledge', n.subjectId);
                              setSearchOpen(false);
                            }}
                            className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs hover:bg-blue-50 dark:hover:bg-slate-800"
                          >
                            <div>
                              <div className="font-bold text-slate-800 dark:text-slate-100">{n.title}</div>
                              <div className="text-[11px] text-slate-400">{n.chapter}</div>
                            </div>
                            <span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                              {SUBJECT_MAP[n.subjectId]?.shortName}
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {searchResults.questions.length > 0 && (
                    <div>
                      <div className="mb-1.5 text-[11px] font-bold uppercase text-slate-400">匹配试题</div>
                      <div className="space-y-1">
                        {searchResults.questions.map((q) => (
                          <button
                            key={q.id}
                            onClick={() => {
                              handleNavigate('practice', q.subjectId);
                              setSearchOpen(false);
                            }}
                            className="w-full rounded-xl px-3 py-2 text-left text-xs hover:bg-blue-50 dark:hover:bg-slate-800"
                          >
                            <div className="line-clamp-1 font-semibold text-slate-800 dark:text-slate-100">{q.stem}</div>
                            <div className="text-[11px] text-slate-400">考点：{q.keyPoint}</div>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {searchResults.ima.length > 0 && (
                    <div>
                      <div className="mb-1.5 text-[11px] font-bold uppercase text-slate-400">匹配 ima 知识库原目录</div>
                      <div className="space-y-1">
                        {searchResults.ima.map((item) => (
                          <button
                            key={item.id}
                            onClick={() => {
                              handleNavigate('ima_sync');
                              setSearchOpen(false);
                            }}
                            className="w-full rounded-xl px-3 py-2 text-left text-xs hover:bg-blue-50 dark:hover:bg-slate-800"
                          >
                            <div className="font-medium text-slate-700 dark:text-slate-200">{item.title}</div>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {searchResults.notes.length === 0 &&
                    searchResults.questions.length === 0 &&
                    searchResults.ima.length === 0 && (
                      <div className="py-8 text-center text-xs text-slate-400">未找到与 “{globalQuery}” 相关的内容</div>
                    )}
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
