export type SubjectId =
  | 'xingce'
  | 'shenlun'
  | 'economics'
  | 'fiscal'
  | 'finance'
  | 'accounting'
  | 'auditing'
  | 'hunan_hotspots';

export type TrackGroup = 'public' | 'pro_finance';

export interface SubjectMeta {
  id: SubjectId;
  name: string;
  shortName: string;
  track: TrackGroup;
  description: string;
  examWeight: string;
  colorClass: string;
  badgeClass: string;
  chapterCount: number;
}

export interface FormulaItem {
  name: string;
  expr: string;
  desc: string;
}

export interface ComparisonTable {
  title?: string;
  headers: string[];
  rows: string[][];
}

export interface KnowledgeNote {
  id: string;
  subjectId: SubjectId;
  chapter: string;
  title: string;
  importance: 1 | 2 | 3;
  tags: string[];
  summary: string;
  keyPoints: string[];
  formulas?: FormulaItem[];
  comparisons?: ComparisonTable[];
  mnemonics?: string[];
  pitfalls?: string[];
  imaRef?: string;
  isCustom?: boolean;
}

export type QuestionType = 'single' | 'multiple' | 'judge';

export interface QuestionOption {
  key: string;
  text: string;
}

export interface Question {
  id: string;
  subjectId: SubjectId;
  chapter: string;
  type: QuestionType;
  difficulty: '基础' | '进阶' | '真题难度';
  stem: string;
  options: QuestionOption[];
  answer: string[];
  explanation: string;
  keyPoint: string;
  sourceTag?: string;
  isCustom?: boolean;
}

export type SubjectiveCategory =
  | 'shenlun_shengshi'
  | 'shenlun_xianxiang'
  | 'shenlun_zhifa'
  | 'econ_essay'
  | 'fiscal_finance'
  | 'accounting_calc'
  | 'auditing_case';

export interface SubjectiveTask {
  id: string;
  category: SubjectiveCategory;
  categoryLabel: string;
  title: string;
  examType: string;
  suggestedMinutes: number;
  wordLimit: string;
  background: string;
  prompt: string;
  scoringPoints: string[];
  referenceAnswer: string;
  tips: string[];
}

export interface Flashcard {
  id: string;
  subjectId: SubjectId;
  chapter: string;
  front: string;
  back: string;
  tag: string;
  isCustom?: boolean;
}

export interface SM2Record {
  repetitions: number;
  intervalDays: number;
  easeFactor: number;
  nextReviewAt: number; // timestamp ms
  lastQuality?: number;
}

export type MasteryStatus = 'unstarted' | 'reviewing' | 'mastered';

export interface QuestionAttempt {
  questionId: string;
  selected: string[];
  correct: boolean;
  timestamp: number;
}

export interface MockExamRecord {
  id: string;
  title: string;
  subjectScope: string;
  totalQuestions: number;
  correctCount: number;
  score: number;
  durationSec: number;
  timestamp: number;
}

export interface SubjectiveDraft {
  taskId: string;
  content: string;
  checkedScoringPoints: number[];
  updatedAt: number;
}

export interface ImaCatalogItem {
  id: string;
  index: number;
  category: string;
  title: string;
  fileType: 'PDF' | 'WORD';
  dateTag: string;
  mappedSubjectId: SubjectId;
}

export interface UserStudyState {
  version: number;
  theme: 'light' | 'dark';
  examTargetName: string;
  examDate: string; // YYYY-MM-DD
  dailyGoalQuestions: number;
  streakDays: number;
  lastStudyDate: string; // YYYY-MM-DD
  todayAnsweredCount: number;
  mastery: Record<string, MasteryStatus>;
  personalNotes: Record<string, string>;
  questionAttempts: Record<string, QuestionAttempt>;
  wrongQuestionIds: string[];
  bookmarkedQuestionIds: string[];
  flashcardSM2: Record<string, SM2Record>;
  subjectiveDrafts: Record<string, SubjectiveDraft>;
  imaCheckedIds: string[];
  mockExamHistory: MockExamRecord[];
  customNotes: KnowledgeNote[];
  customQuestions: Question[];
  customFlashcards: Flashcard[];
}

export type NavTab = 'dashboard' | 'ai_coach' | 'knowledge' | 'practice' | 'flashcards' | 'subjective' | 'ima_sync';
