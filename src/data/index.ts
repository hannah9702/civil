import { XINGCE_SHENLUN_NOTES } from './notesXingceShenlun';
import { MATERIAL_EXTRACTED_NOTES } from './notesMaterialExtracted';
import { ECONOMICS_NOTES } from './notesEconomics';
import { FINANCE_PRO_NOTES } from './notesFinancePro';
import { FINANCE_EXPANDED_NOTES } from './notesFinanceExpanded';
import { BUILTIN_QUESTIONS as CORE_QUESTIONS } from './questions';
import { PRO_EXPANDED_QUESTIONS } from './questionsProExpanded';
import { REAL_XINGCE_QUESTIONS } from './questionsXingceReal';
import { EXTRA_XINGCE_QUESTIONS } from './questionsXingceExtra';
import { FENBI_WRONG_QUESTIONS } from './questionsFenbiWrong';
import { BUILTIN_FLASHCARDS as CORE_FLASHCARDS } from './flashcards';
import { EXPANDED_FLASHCARDS } from './flashcardsExpanded';
import { SHENLUN_TIPS_FLASHCARDS } from './flashcardsShenlunTips';
import { XINGCE_PRO_TIPS_FLASHCARDS } from './flashcardsXingceProTips';
import { SUBJECTIVE_TASKS as CORE_SUBJECTIVE_TASKS } from './subjectiveTasks';
import { REAL_SHENLUN_TASKS } from './subjectiveRealShenlun';
import { HUNAN_REAL_SHENLUN_TASKS } from './subjectiveHunanReal';
import { SUBJECTS, SUBJECT_MAP, HUNAN_EXAM_FACTS, IMA_CATALOG } from './subjects';
import { Flashcard, KnowledgeNote, Question, SubjectiveTask } from '../types/study';

export const BUILTIN_NOTES: KnowledgeNote[] = [
  ...XINGCE_SHENLUN_NOTES,
  ...MATERIAL_EXTRACTED_NOTES,
  ...ECONOMICS_NOTES,
  ...FINANCE_PRO_NOTES,
  ...FINANCE_EXPANDED_NOTES,
];

export const BUILTIN_QUESTIONS: Question[] = [
  ...CORE_QUESTIONS,
  ...PRO_EXPANDED_QUESTIONS,
  ...REAL_XINGCE_QUESTIONS,
  ...EXTRA_XINGCE_QUESTIONS,
  ...FENBI_WRONG_QUESTIONS,
];

export const BUILTIN_FLASHCARDS: Flashcard[] = [
  ...CORE_FLASHCARDS,
  ...EXPANDED_FLASHCARDS,
  ...SHENLUN_TIPS_FLASHCARDS,
  ...XINGCE_PRO_TIPS_FLASHCARDS,
];

export const SUBJECTIVE_TASKS: SubjectiveTask[] = [
  ...CORE_SUBJECTIVE_TASKS,
  ...REAL_SHENLUN_TASKS,
  ...HUNAN_REAL_SHENLUN_TASKS,
];

export {
  SUBJECTS,
  SUBJECT_MAP,
  HUNAN_EXAM_FACTS,
  IMA_CATALOG,
};
