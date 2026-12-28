import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  Bot,
  CheckCircle2,
  Eye,
  EyeOff,
  Flame,
  HelpCircle,
  Layers,
  PenTool,
  Play,
  RefreshCw,
  Sparkles,
  Target,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  Flashcard,
  KnowledgeNote,
  MasteryStatus,
  NavTab,
  Question,
  SubjectId,
  UserStudyState,
} from '../types/study';
import { SUBJECT_MAP } from '../data';
import { isDueForReview } from '../utils/sm2';

interface AiCoachViewProps {
  state: UserStudyState;
  allNotes: KnowledgeNote[];
  allQuestions: Question[];
  allFlashcards: Flashcard[];
  onNavigate: (tab: NavTab, subject?: SubjectId) => void;
  onSetMastery: (noteId: string, status: MasteryStatus) => void;
}

interface ClozeSegment {
  text: string;
  isBlank?: boolean;
  answer?: string;
}

interface RecitationUnit {
  id: string;
  subjectId: SubjectId;
  noteId?: string;
  category: '政治理论' | '申论规范词' | '经济学核心' | '财政与税法' | '政府会计与审计' | '湖南经济数据';
  title: string;
  estMinutes: number;
  valueIndex: number;
  segments: ClozeSegment[];
  distractors: string[];
  coachTip: string;
}

// High-yield active-recall recitation & cloze-check units modeled on Fenbi AI Teacher's 考点背诵 + 关键词填空检测
const RECITATION_UNITS: RecitationUnit[] = [
  {
    id: 'rec-01',
    subjectId: 'xingce',
    noteId: 'xc-01',
    category: '政治理论',
    title: '新质生产力与二十届三中全会核心论断',
    estMinutes: 5,
    valueIndex: 92.4,
    segments: [
      { text: '推动高质量发展是全面建设社会主义现代化国家的' },
      { text: '首要任务', isBlank: true, answer: '首要任务' },
      { text: '。新质生产力以劳动者、劳动资料、劳动对象及其优化组合的跃升为基本内涵，以' },
      { text: '全要素生产率', isBlank: true, answer: '全要素生产率' },
      { text: '大幅提升为核心标志，特点是' },
      { text: '创新', isBlank: true, answer: '创新' },
      { text: '，关键在质优，本质是先进生产力。党的二十届三中全会明确，到' },
      { text: '2029年', isBlank: true, answer: '2029年' },
      { text: '完成改革任务，到2035年全面建成高水平社会主义市场经济体制。' },
    ],
    distractors: ['战略基点', '劳动生产率', '绿色', '2030年'],
    coachTip: '政治理论单列后几乎必考“首要任务”与“全要素生产率”这两个核心锚点！',
  },
  {
    id: 'rec-02',
    subjectId: 'shenlun',
    noteId: 'mat-sl-01',
    category: '申论规范词',
    title: '乡村振兴与政府管理高频规范词转化',
    estMinutes: 5,
    valueIndex: 89.6,
    segments: [
      { text: '材料中“农民抱团取暖、扩大种植规模”应提炼为' },
      { text: '集约经营', isBlank: true, answer: '集约经营' },
      { text: '；“发展民宿、采摘、垂钓体验”提炼为' },
      { text: '农旅结合', isBlank: true, answer: '农旅结合' },
      { text: '；政务大厅“休息日照常办理业务”提炼为' },
      { text: '延时服务', isBlank: true, answer: '延时服务' },
      { text: '；“一个工位办理多个部门事项”提炼为' },
      { text: '一站式办结', isBlank: true, answer: '一站式办结' },
      { text: '。' },
    ],
    distractors: ['粗放经营', '订单生产', '顶层设计', '多头管理'],
    coachTip: '四海规范词是申论小题按点踩分的利器，读材料时见到案例要条件反射出规范词！',
  },
  {
    id: 'rec-03',
    subjectId: 'economics',
    noteId: 'ec-11',
    category: '经济学核心',
    title: 'IS-LM 模型、流动性陷阱与蒙代尔-弗莱明铁律',
    estMinutes: 6,
    valueIndex: 94.8,
    segments: [
      { text: '在 IS-LM 模型中，当经济处于水平段的' },
      { text: '流动性陷阱', isBlank: true, answer: '流动性陷阱' },
      { text: '时，货币政策完全无效，而' },
      { text: '财政政策', isBlank: true, answer: '财政政策' },
      { text: '完全有效且无挤出效应。在资本完全自由流动的开放经济中，实行固定汇率制时财政政策高度有效，而实行' },
      { text: '浮动汇率制', isBlank: true, answer: '浮动汇率制' },
      { text: '时' },
      { text: '货币政策', isBlank: true, answer: '货币政策' },
      { text: '高度有效（口诀：固财浮货）。' },
    ],
    distractors: ['古典区域', '收入政策', '联系汇率制', '汇率管制'],
    coachTip: '蓝皮书第 11 章与第 15 章几乎年年考客观题或宏观论述题，牢记“固财浮货”！',
  },
  {
    id: 'rec-04',
    subjectId: 'fiscal',
    noteId: 'fis-07',
    category: '财政与税法',
    title: '全口径四本预算、零基预算与企业所得税限额',
    estMinutes: 6,
    valueIndex: 88.2,
    segments: [
      { text: '我国政府预算体系包含一般公共预算、政府性基金预算、国有资本经营预算和' },
      { text: '社会保险基金预算', isBlank: true, answer: '社会保险基金预算' },
      { text: '。打破“基数+增长”支出固化格局的改革称为' },
      { text: '零基预算', isBlank: true, answer: '零基预算' },
      { text: '改革。企业所得税税前扣除中，职工教育经费不超过工资薪金总额的' },
      { text: '8%', isBlank: true, answer: '8%' },
      { text: '（可向后结转），公益性捐赠支出不超过年度利润总额的' },
      { text: '12%', isBlank: true, answer: '12%' },
      { text: '（可结转3年）。' },
    ],
    distractors: ['地方专项债预算', '滚动预算', '14%', '15%'],
    coachTip: '财政学占财经加试 20%~25% 权重，四本预算与企业所得税扣除限额是必背送分点！',
  },
  {
    id: 'rec-05',
    subjectId: 'accounting',
    noteId: 'acc-04',
    category: '政府会计与审计',
    title: '政府会计平行记账边界与审计查账方向铁律',
    estMinutes: 6,
    valueIndex: 95.1,
    segments: [
      { text: '政府会计实行“双基础”：财务会计采用权责发生制，预算会计一般采用' },
      { text: '收付实现制', isBlank: true, answer: '收付实现制' },
      { text: '。仅纳入部门预算管理的' },
      { text: '现金收支业务', isBlank: true, answer: '现金收支业务' },
      { text: '需要平行记账（计提折旧不做预算分录）。审计查账中，防低估漏记查“完整性”认定应采用' },
      { text: '顺查', isBlank: true, answer: '顺查' },
      { text: '；审计工作底稿自审计报告日起 60 天内归档，至少保存' },
      { text: '10年', isBlank: true, answer: '10年' },
      { text: '。' },
    ],
    distractors: ['历史成本制', '所有经济业务', '逆查', '5年'],
    coachTip: '政府会计平行记账是湖南省考财经加试王牌主观题，审计底稿60天/10年是客观题高频数字！',
  },
  {
    id: 'rec-06',
    subjectId: 'hunan_hotspots',
    noteId: 'hn-01',
    category: '湖南经济数据',
    title: '2025 湖南经济核心数据与“三高四新”战略锚点',
    estMinutes: 4,
    valueIndex: 91.0,
    segments: [
      { text: '2025年湖南全年实现 GDP 达' },
      { text: '55,308.65亿元', isBlank: true, answer: '55,308.65亿元' },
      { text: '，同比增长 4.8%，三次产业结构优化为' },
      { text: '9.0 : 36.0 : 55.0', isBlank: true, answer: '9.0 : 36.0 : 55.0' },
      { text: '；规上高技术制造业增加值大增' },
      { text: '11.2%', isBlank: true, answer: '11.2%' },
      { text: '，粮食总产量突破 620 亿斤。产业布局上聚焦构建' },
      { text: '4×4现代化产业体系', isBlank: true, answer: '4×4现代化产业体系' },
      { text: '。' },
    ],
    distractors: ['51,200亿元', '12.0 : 42.0 : 46.0', '5.8%', '3+3产业体系'],
    coachTip: '在湖南省考申论大作文或财经论述题中精准引出 2025 湖南数据，瞬间拉高答卷说服力！',
  },
];

interface RecommendedTask {
  id: string;
  badge: string;
  unitName: string;
  title: string;
  reason: string;
  estMinutes: number;
  valueIndex: number;
  actionLabel: string;
  actionType: 'recite' | 'practice_wrong' | 'flashcards' | 'practice_subject' | 'subjective';
  reciteUnitId?: string;
  targetSubject?: SubjectId;
  persuasionMsg: string;
}

export const AiCoachView: React.FC<AiCoachViewProps> = ({
  state,
  allNotes,
  allQuestions,
  allFlashcards,
  onNavigate,
  onSetMastery,
}) => {
  const [taskCursor, setTaskCursor] = useState(0);
  const [skipModalOpen, setSkipModalOpen] = useState(false);
  const [aiMessage, setAiMessage] = useState<string>(
    '同学你好！我是你的湘考 AI 伴学私教。已根据你的做题正确率、错题分布与考点掌握度，为你编排了今日最高性价比提分任务流。'
  );
  const [speaking, setSpeaking] = useState(false);

  // Interactive Recitation & Cloze Check State (modeled on Fenbi /recitation)
  const [activeReciteId, setActiveReciteId] = useState<string | null>(null);
  const [recitePhase, setRecitePhase] = useState<'read' | 'cloze'>('read');
  const [hideKeywords, setHideKeywords] = useState(false);
  const [filledBlanks, setFilledBlanks] = useState<Record<number, string>>({});
  const [activeBlankIdx, setActiveBlankIdx] = useState<number>(0);
  const [wrongChipFeedback, setWrongChipFeedback] = useState<string | null>(null);
  const [completedReciteIds, setCompletedReciteIds] = useState<string[]>([]);

  // Live metrics & predicted score (modeled on Fenbi 预测分 & 4阶段路径)
  const answeredCount = Object.keys(state.questionAttempts).length;
  const correctCount = Object.values(state.questionAttempts).filter((a) => a.correct).length;
  const accuracy = answeredCount > 0 ? correctCount / answeredCount : 0.62;
  const masteredNotes = allNotes.filter((n) => state.mastery[n.id] === 'mastered').length;
  const masteryRatio = allNotes.length > 0 ? masteredNotes / allNotes.length : 0;
  const predictedScore = Math.min(96.5, Number((48 + accuracy * 34 + masteryRatio * 18).toFixed(1)));
  const dueFlashcards = allFlashcards.filter((c) => isDueForReview(state.flashcardSM2[c.id])).length;

  // Determine current roadmap phase (4 phases like Fenbi: 理论速通 → 题型强化 → 模块刷题 → 实战冲刺)
  const currentPhaseIdx =
    masteryRatio < 0.25 ? 0 : answeredCount < 80 ? 1 : answeredCount < 250 ? 2 : 3;
  const phases = [
    { name: '理论速通', desc: '攻克核心考点与蓝皮书体系' },
    { name: '题型强化', desc: '分模块刷透花生十三/四海母题' },
    { name: '模块刷题', desc: '千题拉练+错题本清零提速' },
    { name: '实战冲刺', desc: '限时模考+申论财经主观实战' },
  ];

  // Dynamically build prioritized daily AI task queue
  const taskQueue: RecommendedTask[] = useMemo(() => {
    const queue: RecommendedTask[] = [];
    const nextRecite =
      RECITATION_UNITS.find((u) => !completedReciteIds.includes(u.id)) ?? RECITATION_UNITS[0];

    queue.push({
      id: `task-recite-${nextRecite.id}`,
      badge: '考点背诵 · 填空检测',
      unitName: `高频速背单元 · ${nextRecite.category}`,
      title: nextRecite.title,
      reason: `当前考点综合学习价值指数 ${nextRecite.valueIndex}！采用“精读→隐藏关键词→互动填空检测”三步法，5 分钟实现考场条件反射。`,
      estMinutes: nextRecite.estMinutes,
      valueIndex: nextRecite.valueIndex,
      actionLabel: '进入互动背诵与检测',
      actionType: 'recite',
      reciteUnitId: nextRecite.id,
      persuasionMsg: `这个考点在湖南省考与财经加试中综合学习价值指数高达 ${nextRecite.valueIndex}，只要 5 分钟完成关键词填空检测就能稳稳拿分，确定要跳过吗？`,
    });

    if (state.wrongQuestionIds.length > 0) {
      queue.push({
        id: 'task-wrong',
        badge: '智能错题攻坚',
        unitName: '弱项清零单元',
        title: `消灭错题本中的 ${state.wrongQuestionIds.length} 道高频失分题`,
        reason: `系统监测到你错题本中积压了 ${state.wrongQuestionIds.length} 道错题。考前二刷错题的提分效率是刷新题的 2.6 倍！`,
        estMinutes: Math.max(8, Math.min(20, state.wrongQuestionIds.length * 2)),
        valueIndex: 96.2,
        actionLabel: '立即攻坚错题本',
        actionType: 'practice_wrong',
        persuasionMsg: '错题不及时复盘很容易在考场上再次掉进同一个坑里，建议先花几分钟清零哦！',
      });
    }

    if (dueFlashcards > 0) {
      queue.push({
        id: 'task-flashcards',
        badge: '艾宾浩斯巩固',
        unitName: '记忆曲线防遗忘',
        title: `完成今日到期的 ${dueFlashcards} 张高频公式/规范词闪卡`,
        reason: '今天正是这批资料分析速算公式、申论 119 规范词与经济学模型的遗忘临界点，趁热巩固记忆留存率提升 80%。',
        estMinutes: 10,
        valueIndex: 88.5,
        actionLabel: '去刷到期闪卡',
        actionType: 'flashcards',
        persuasionMsg: '艾宾浩斯遗忘曲线今天正好到期，跳过后明天待复习队列会翻倍哦！',
      });
    }

    queue.push({
      id: 'task-econ',
      badge: '模块专练 · 财经拉分',
      unitName: '专业科目提分单元',
      title: '省考经济学（15章）+ 财政/政府会计精准刷题',
      reason: '财经专业加试分值集中且套路固定（IS-LM、政府会计平行记账、税法限额），刷透本模块可直接拉开竞争对手 10 分以上！',
      estMinutes: 15,
      valueIndex: 91.8,
      actionLabel: '进入财经专项刷题',
      actionType: 'practice_subject',
      targetSubject: 'economics',
      persuasionMsg: '财经加试是最容易通过短期突击拿到 80+ 高分的板块，真的要跳过本次专练吗？',
    });

    queue.push({
      id: 'task-xingce',
      badge: '真题套刷 · 千题库',
      unitName: '行测提速提准单元',
      title: '四海/花生十三 2025 真实行测题随机 10 题拉练',
      reason: `本地真题库已扩容至 ${allQuestions.length} 题！建议每日保持 20 题以上高频手感，稳住言语、判断和资料分析 85% 正确率。`,
      estMinutes: 15,
      valueIndex: 87.4,
      actionLabel: '开启行测真题拉练',
      actionType: 'practice_subject',
      targetSubject: 'xingce',
      persuasionMsg: '行测手感一天不练就会生疏，坚持每天刷 10~20 道真题稳稳上 75+！',
    });

    queue.push({
      id: 'task-subjective',
      badge: '主观题实战',
      unitName: '申论/财经论述工作台',
      title: '2025 省考申论真题 / 政府会计分录限时演练',
      reason: '“只看不写”是申论和财经主观题失分最大元凶！用采分点自评清单对照官方答案，一次练透要点提炼。',
      estMinutes: 25,
      valueIndex: 85.0,
      actionLabel: '进入主观题工作台',
      actionType: 'subjective',
      persuasionMsg: '哪怕只花 10 分钟列一下提纲和核心总括词，对考场动笔也有巨大帮助哦！',
    });

    return queue;
  }, [state.wrongQuestionIds.length, dueFlashcards, allQuestions.length, completedReciteIds]);

  const activeTask = taskQueue[taskCursor % taskQueue.length];

  const speakText = (text: string) => {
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

  const openRecitationUnit = (unitId: string) => {
    setActiveReciteId(unitId);
    setRecitePhase('read');
    setHideKeywords(false);
    setFilledBlanks({});
    setActiveBlankIdx(0);
    setWrongChipFeedback(null);
  };

  const executeTask = (task: RecommendedTask) => {
    if (task.actionType === 'recite' && task.reciteUnitId) {
      openRecitationUnit(task.reciteUnitId);
    } else if (task.actionType === 'practice_wrong') {
      onNavigate('practice');
    } else if (task.actionType === 'flashcards') {
      onNavigate('flashcards');
    } else if (task.actionType === 'practice_subject') {
      onNavigate('practice', task.targetSubject);
    } else if (task.actionType === 'subjective') {
      onNavigate('subjective');
    }
  };

  const confirmSkipTask = () => {
    setSkipModalOpen(false);
    const nextIdx = (taskCursor + 1) % taskQueue.length;
    setTaskCursor(nextIdx);
    const nextTask = taskQueue[nextIdx];
    setAiMessage(`好的，已为你切换至下一个高优学习单元：「${nextTask.title}」。保持节奏，我们继续推进！`);
  };

  // Active Recitation Unit helper logic
  const activeUnit = useMemo(
    () => RECITATION_UNITS.find((u) => u.id === activeReciteId) ?? null,
    [activeReciteId]
  );

  const unitBlanks = useMemo(() => {
    if (!activeUnit) return [];
    const list: { segIdx: number; answer: string }[] = [];
    activeUnit.segments.forEach((seg, idx) => {
      if (seg.isBlank && seg.answer) list.push({ segIdx: idx, answer: seg.answer });
    });
    return list;
  }, [activeUnit]);

  const shuffledChips = useMemo(() => {
    if (!activeUnit) return [];
    const all = [...unitBlanks.map((b) => b.answer), ...activeUnit.distractors];
    // Deterministic shuffle per unit id
    let seed = activeUnit.id.split('').reduce((acc, c) => acc + c.charCodeAt(0), 0);
    const copy = [...all];
    for (let i = copy.length - 1; i > 0; i--) {
      seed = (seed * 9301 + 49297) % 233280;
      const j = seed % (i + 1);
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }, [activeUnit, unitBlanks]);

  const allBlanksSolved =
    unitBlanks.length > 0 && unitBlanks.every((b) => filledBlanks[b.segIdx] === b.answer);

  const handlePickChip = (chip: string) => {
    if (!activeUnit || allBlanksSolved) return;
    const currentBlank = unitBlanks[activeBlankIdx];
    if (!currentBlank) return;
    if (chip === currentBlank.answer) {
      setWrongChipFeedback(null);
      const nextFilled = { ...filledBlanks, [currentBlank.segIdx]: chip };
      setFilledBlanks(nextFilled);
      // Advance to next unfilled blank
      const nextIdx = unitBlanks.findIndex((b) => !nextFilled[b.segIdx]);
      if (nextIdx !== -1) {
        setActiveBlankIdx(nextIdx);
      } else {
        // Completed!
        if (!completedReciteIds.includes(activeUnit.id)) {
          setCompletedReciteIds((prev) => [...prev, activeUnit.id]);
        }
        if (activeUnit.noteId) {
          onSetMastery(activeUnit.noteId, 'mastered');
        }
        setAiMessage(`太棒了！你已通关「${activeUnit.title}」关键词填空检测，系统已自动为你标记该考点为“已掌握”！`);
      }
    } else {
      setWrongChipFeedback(`「${chip}」不是当前蓝线空位的关键词，再回忆一下或点击“忘记了”查看提示～`);
    }
  };

  const handleRevealBlank = () => {
    if (!activeUnit) return;
    const currentBlank = unitBlanks[activeBlankIdx];
    if (!currentBlank) return;
    handlePickChip(currentBlank.answer);
  };

  return (
    <div className="space-y-6 pb-8">
      {/* 4-Phase Roadmap & Predicted Score Header (Inspired by Fenbi AI刷题班) */}
      <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4 dark:border-slate-800">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-bold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
              <Sparkles className="h-3.5 w-3.5" /> 借鉴粉笔 AI 刷题班教学引擎 · PC 与手机全端解锁
            </div>
            <h1 className="mt-1.5 text-lg font-extrabold text-slate-900 sm:text-xl dark:text-white">
              湘考 AI 伴学私教课堂（四阶段自适应提分路径）
            </h1>
          </div>

          <div className="flex items-center gap-4">
            <div className="rounded-2xl border border-blue-200/80 bg-blue-50/70 px-4 py-2 text-center dark:border-blue-900/60 dark:bg-blue-950/40">
              <div className="text-[11px] font-semibold text-blue-700 dark:text-blue-300">综合预测分</div>
              <div className="text-2xl font-extrabold text-blue-600 dark:text-blue-400">
                {predictedScore}
                <span className="ml-0.5 text-xs font-medium text-slate-400">/100</span>
              </div>
            </div>
            <div className="rounded-2xl border border-emerald-200/80 bg-emerald-50/70 px-4 py-2 text-center dark:border-emerald-900/60 dark:bg-emerald-950/40">
              <div className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">今日背诵通关</div>
              <div className="text-2xl font-extrabold text-emerald-600 dark:text-emerald-400">
                {completedReciteIds.length}
                <span className="ml-0.5 text-xs font-medium text-slate-400">/{RECITATION_UNITS.length}</span>
              </div>
            </div>
          </div>
        </div>

        {/* 4-Phase Progress Track */}
        <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          {phases.map((p, idx) => {
            const active = idx === currentPhaseIdx;
            const passed = idx < currentPhaseIdx;
            return (
              <div
                key={p.name}
                className={`rounded-xl border p-3 transition ${
                  active
                    ? 'border-blue-500 bg-blue-50/70 ring-1 ring-blue-500/30 dark:border-blue-500 dark:bg-blue-950/40'
                    : passed
                    ? 'border-emerald-200 bg-emerald-50/50 dark:border-emerald-900/50 dark:bg-emerald-950/20'
                    : 'border-slate-200/80 bg-slate-50/60 dark:border-slate-800 dark:bg-slate-800/40'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-slate-400">阶段 0{idx + 1}</span>
                  {active && (
                    <span className="rounded-full bg-blue-600 px-2 py-0.5 text-[10px] font-bold text-white">当前阶段</span>
                  )}
                  {passed && <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />}
                </div>
                <div className="mt-1 text-sm font-extrabold text-slate-900 dark:text-white">{p.name}</div>
                <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">{p.desc}</div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Interactive Recitation & Cloze Check Classroom (When Active) */}
      {activeUnit ? (
        <section className="rounded-2xl border-2 border-blue-500/40 bg-white p-5 shadow-md dark:border-blue-700/60 dark:bg-slate-900">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4 dark:border-slate-800">
            <div>
              <div className="flex items-center gap-2">
                <span className="rounded-lg bg-blue-600 px-2.5 py-0.5 text-xs font-bold text-white">
                  {recitePhase === 'read' ? 'STEP 1 · 考点精读背诵' : 'STEP 2 · 关键词填空检测'}
                </span>
                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">{activeUnit.category}</span>
                <span className="rounded-md bg-amber-50 px-2 py-0.5 text-[11px] font-bold text-amber-700 dark:bg-amber-950/60 dark:text-amber-300">
                  学习价值指数 {activeUnit.valueIndex}
                </span>
              </div>
              <h2 className="mt-2 text-lg font-extrabold text-slate-900 dark:text-white">{activeUnit.title}</h2>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={() => speakText(activeUnit.segments.map((s) => s.text).join(''))}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200"
              >
                {speaking ? <VolumeX className="h-3.5 w-3.5 text-rose-500" /> : <Volume2 className="h-3.5 w-3.5 text-blue-600" />}
                {speaking ? '停止朗读' : 'AI 语音带读'}
              </button>
              <button
                onClick={() => setActiveReciteId(null)}
                className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-500 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300"
              >
                返回任务流
              </button>
            </div>
          </div>

          {recitePhase === 'read' ? (
            /* STEP 1: Reading + Hide Keywords toggle */
            <div className="mt-5 space-y-5">
              <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-6 text-base leading-loose text-slate-800 dark:border-slate-800 dark:bg-slate-800/50 dark:text-slate-100">
                {activeUnit.segments.map((seg, idx) =>
                  seg.isBlank ? (
                    <span
                      key={idx}
                      className={`mx-1 inline-block rounded-lg border-b-2 px-2 py-0.5 font-extrabold transition ${
                        hideKeywords
                          ? 'border-blue-500 bg-blue-100/80 text-transparent select-none dark:bg-blue-900/60'
                          : 'border-blue-600 bg-blue-50 text-blue-700 dark:bg-blue-950/70 dark:text-blue-300'
                      }`}
                    >
                      {seg.text}
                    </span>
                  ) : (
                    <span key={idx}>{seg.text}</span>
                  )
                )}
              </div>

              <div className="rounded-xl bg-amber-50/70 px-4 py-3 text-xs font-medium text-amber-900 dark:bg-amber-950/30 dark:text-amber-200">
                <strong>AI 私教提示：</strong>
                {activeUnit.coachTip}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <button
                  onClick={() => setHideKeywords((h) => !h)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-blue-200 bg-blue-50 px-4 py-2.5 text-xs font-bold text-blue-700 hover:bg-blue-100 dark:border-blue-800 dark:bg-blue-950/60 dark:text-blue-300"
                >
                  {hideKeywords ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                  {hideKeywords ? '显示高亮关键词' : '隐藏关键词（自测回忆）'}
                </button>

                <button
                  onClick={() => {
                    setRecitePhase('cloze');
                    setFilledBlanks({});
                    setActiveBlankIdx(0);
                    setWrongChipFeedback(null);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-6 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-blue-700"
                >
                  <Play className="h-3.5 w-3.5 fill-current" /> 开始关键词填空检测
                </button>
              </div>
            </div>
          ) : (
            /* STEP 2: Split Cloze Check (Left text with active blue blank, Right 8 shuffled chips + 忘记了) */
            <div className="mt-5 grid gap-5 lg:grid-cols-12">
              <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-6 text-base leading-loose text-slate-800 lg:col-span-7 dark:border-slate-800 dark:bg-slate-800/50 dark:text-slate-100">
                {activeUnit.segments.map((seg, idx) => {
                  if (!seg.isBlank) return <span key={idx}>{seg.text}</span>;
                  const blankOrder = unitBlanks.findIndex((b) => b.segIdx === idx);
                  const solved = filledBlanks[idx];
                  const isCurrent = blankOrder === activeBlankIdx && !allBlanksSolved;
                  return (
                    <button
                      key={idx}
                      onClick={() => {
                        if (!solved) setActiveBlankIdx(blankOrder);
                      }}
                      className={`mx-1 inline-flex min-w-[84px] items-center justify-center rounded-lg border-b-2 px-2.5 py-0.5 text-sm font-extrabold transition ${
                        solved
                          ? 'border-emerald-500 bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                          : isCurrent
                          ? 'animate-pulse border-blue-600 bg-blue-100 text-blue-700 ring-2 ring-blue-300 dark:bg-blue-950 dark:text-blue-300'
                          : 'border-slate-300 bg-white text-slate-400 dark:border-slate-600 dark:bg-slate-900'
                      }`}
                    >
                      {solved || `空位 ${blankOrder + 1}`}
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-5 lg:col-span-5 dark:border-slate-800 dark:bg-slate-950/60">
                {allBlanksSolved ? (
                  <div className="flex flex-col items-center justify-center py-6 text-center">
                    <CheckCircle2 className="h-12 w-12 text-emerald-500" />
                    <h3 className="mt-3 text-base font-extrabold text-slate-900 dark:text-white">
                      全部关键词检测通关！
                    </h3>
                    <p className="mt-1 text-xs text-slate-500">已自动同步掌握进度，记忆巩固度 +100%。</p>
                    <div className="mt-5 flex gap-2">
                      <button
                        onClick={() => {
                          const idx = RECITATION_UNITS.findIndex((u) => u.id === activeUnit.id);
                          const next = RECITATION_UNITS[(idx + 1) % RECITATION_UNITS.length];
                          openRecitationUnit(next.id);
                        }}
                        className="rounded-xl bg-blue-600 px-5 py-2 text-xs font-bold text-white hover:bg-blue-700"
                      >
                        背诵下一组考点 →
                      </button>
                      <button
                        onClick={() => setActiveReciteId(null)}
                        className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 dark:border-slate-700 dark:text-slate-300"
                      >
                        返回AI私教
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-slate-800 dark:text-slate-100">
                          请填入「空位 {activeBlankIdx + 1}」正确关键词
                        </span>
                        <span className="text-[11px] font-semibold text-blue-600 dark:text-blue-400">
                          进度 {Object.keys(filledBlanks).length}/{unitBlanks.length}
                        </span>
                      </div>

                      <div className="mt-4 grid grid-cols-2 gap-2.5">
                        {shuffledChips.map((chip) => {
                          const used = Object.values(filledBlanks).includes(chip);
                          return (
                            <button
                              key={chip}
                              disabled={used}
                              onClick={() => handlePickChip(chip)}
                              className={`rounded-xl border px-3 py-2.5 text-xs font-bold transition ${
                                used
                                  ? 'border-emerald-200 bg-emerald-50/50 text-emerald-400 line-through dark:border-emerald-900/50 dark:bg-emerald-950/20'
                                  : 'border-slate-200 bg-slate-50 text-slate-800 hover:border-blue-400 hover:bg-blue-50 hover:text-blue-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100'
                              }`}
                            >
                              {chip}
                            </button>
                          );
                        })}
                      </div>

                      {wrongChipFeedback && (
                        <div className="mt-3 rounded-xl bg-rose-50 p-2.5 text-xs font-medium text-rose-700 dark:bg-rose-950/50 dark:text-rose-300">
                          {wrongChipFeedback}
                        </div>
                      )}
                    </div>

                    <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-3 dark:border-slate-800">
                      <button
                        onClick={() => setRecitePhase('read')}
                        className="text-xs font-semibold text-slate-500 hover:text-slate-800 dark:text-slate-400"
                      >
                        ← 返回精读模式
                      </button>
                      <button
                        onClick={handleRevealBlank}
                        className="inline-flex items-center gap-1 rounded-xl bg-amber-50 px-3.5 py-1.5 text-xs font-bold text-amber-700 hover:bg-amber-100 dark:bg-amber-950/60 dark:text-amber-300"
                      >
                        <HelpCircle className="h-3.5 w-3.5" /> 忘记了（揭晓本题）
                      </button>
                    </div>
                  </>
                )}
              </div>
            </div>
          )}
        </section>
      ) : (
        /* Main AI Coach Split View: Left AI Digital Tutor + Right Prioritized Task Card */
        <section className="grid gap-5 lg:grid-cols-12">
          {/* Left: AI Tutor Persona & Live Guidance Bubble */}
          <div className="relative flex flex-col justify-between overflow-hidden rounded-2xl bg-gradient-to-br from-indigo-950 via-blue-900 to-slate-900 p-6 text-white shadow-lg lg:col-span-5">
            <div className="pointer-events-none absolute -right-10 -top-10 h-44 w-44 rounded-full bg-blue-400/20 blur-3xl" />

            <div>
              <div className="flex items-center gap-3">
                <div className="relative flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 text-slate-950 shadow-md">
                  <Bot className="h-8 w-8" />
                  <span className="absolute -bottom-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-emerald-400 ring-2 ring-indigo-950" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-base font-extrabold">湘考 AI 伴学导师</span>
                    <span className="rounded-full bg-white/15 px-2 py-0.5 text-[10px] font-bold text-amber-300">在线规划中</span>
                  </div>
                  <div className="mt-0.5 text-xs text-blue-200">
                    对标 2027 湖南 AI 刷题班 · 行测/申论/财经全栈引擎
                  </div>
                </div>
              </div>

              {/* Speech Bubble */}
              <div className="mt-5 rounded-2xl border border-white/15 bg-white/10 p-4 text-sm leading-relaxed text-blue-50 backdrop-blur-sm">
                “{aiMessage}”
              </div>
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-white/15 pt-4 text-xs text-blue-200">
              <div className="flex items-center gap-1.5">
                <Flame className="h-4 w-4 text-amber-400" />
                今日已刷 {state.todayAnsweredCount} 题 · 错题待清 {state.wrongQuestionIds.length} 题
              </div>
              <button
                onClick={() => speakText(aiMessage)}
                className="inline-flex items-center gap-1 rounded-lg bg-white/15 px-2.5 py-1 text-xs font-semibold text-white hover:bg-white/25"
              >
                {speaking ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
                {speaking ? '静音' : '语音播报'}
              </button>
            </div>
          </div>

          {/* Right: Single Prioritized Recommended Task Card (Fenbi style) */}
          <div className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs lg:col-span-7 dark:border-slate-800 dark:bg-slate-900">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="rounded-lg bg-blue-600 px-2.5 py-1 text-xs font-bold text-white">
                    {activeTask.badge}
                  </span>
                  <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                    {activeTask.unitName}
                  </span>
                </div>
                <button
                  onClick={() => setSkipModalOpen(true)}
                  className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-500 transition hover:border-amber-300 hover:text-amber-700 dark:border-slate-700 dark:text-slate-400"
                >
                  <RefreshCw className="h-3.5 w-3.5" /> 换一个/跳过
                </button>
              </div>

              <h2 className="mt-4 text-xl font-extrabold text-slate-900 dark:text-white">{activeTask.title}</h2>

              <div className="mt-3 flex flex-wrap items-center gap-3 text-xs">
                <span className="inline-flex items-center gap-1 rounded-lg bg-amber-50 px-2.5 py-1 font-bold text-amber-700 dark:bg-amber-950/60 dark:text-amber-300">
                  <Target className="h-3.5 w-3.5" /> 综合学习价值指数 {activeTask.valueIndex}
                </span>
                <span className="rounded-lg bg-slate-100 px-2.5 py-1 font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                  建议用时 {activeTask.estMinutes} 分钟
                </span>
                <span className="text-slate-400">
                  今日任务队列 {(taskCursor % taskQueue.length) + 1} / {taskQueue.length}
                </span>
              </div>

              <div className="mt-4 rounded-xl border-l-4 border-blue-600 bg-blue-50/70 p-4 text-xs leading-relaxed text-slate-700 dark:bg-blue-950/30 dark:text-slate-200">
                <strong className="text-blue-700 dark:text-blue-400">AI 推荐理由：</strong>
                {activeTask.reason}
              </div>
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
              <div className="flex gap-1.5">
                {taskQueue.map((t, idx) => (
                  <button
                    key={t.id}
                    onClick={() => setTaskCursor(idx)}
                    className={`h-2 rounded-full transition-all ${
                      idx === taskCursor % taskQueue.length ? 'w-7 bg-blue-600' : 'w-2 bg-slate-200 dark:bg-slate-700'
                    }`}
                    title={t.title}
                  />
                ))}
              </div>
              <button
                onClick={() => executeTask(activeTask)}
                className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 px-7 py-3 text-sm font-extrabold text-white shadow-md transition hover:brightness-110"
              >
                <Play className="h-4 w-4 fill-current" /> {activeTask.actionLabel}
              </button>
            </div>
          </div>
        </section>
      )}

      {/* Accumulation Hub: 6 Bite-sized Active-Recall Units (PC + Mobile Full Support) */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
            <BookOpen className="h-5 w-5 text-blue-600" />
            高频考点互动背诵专区（精读 → 隐藏关键词 → 8词块填空检测）
          </h3>
          <span className="text-xs text-slate-500">支持 PC 与手机全端，通关自动同步知识库掌握状态</span>
        </div>

        <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
          {RECITATION_UNITS.map((unit) => {
            const done = completedReciteIds.includes(unit.id);
            const sub = SUBJECT_MAP[unit.subjectId];
            return (
              <div
                key={unit.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs transition hover:-translate-y-0.5 hover:border-blue-300 hover:shadow-md dark:border-slate-800 dark:bg-slate-900"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className={`rounded-lg border px-2 py-0.5 text-[11px] font-bold ${sub?.badgeClass ?? ''}`}>
                      {unit.category}
                    </span>
                    {done ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                        <CheckCircle2 className="h-3 w-3" /> 已通关
                      </span>
                    ) : (
                      <span className="text-[11px] font-semibold text-amber-600 dark:text-amber-400">
                        价值指数 {unit.valueIndex}
                      </span>
                    )}
                  </div>
                  <h4 className="mt-2.5 text-sm font-bold text-slate-900 dark:text-white">{unit.title}</h4>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-500 dark:text-slate-400">{unit.coachTip}</p>
                </div>

                <button
                  onClick={() => openRecitationUnit(unit.id)}
                  className="mt-4 w-full rounded-xl bg-slate-100 py-2 text-xs font-bold text-slate-800 transition hover:bg-blue-600 hover:text-white dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-blue-600"
                >
                  {done ? '再次巩固填空检测' : `开始背诵与检测（约 ${unit.estMinutes} 分钟）`}
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Quick Daily Units Strip */}
      <section className="grid gap-3 sm:grid-cols-3">
        <button
          onClick={() => onNavigate('practice', 'xingce')}
          className="flex items-center gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 text-left shadow-xs transition hover:border-blue-300 dark:border-slate-800 dark:bg-slate-900"
        >
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400">
            <Target className="h-5 w-5" />
          </div>
          <div>
            <div className="text-sm font-bold text-slate-900 dark:text-white">背题模式速刷千题库</div>
            <div className="text-xs text-slate-500">现已收录 {allQuestions.length} 道真题，支持直接显示解析</div>
          </div>
        </button>

        <button
          onClick={() => onNavigate('flashcards')}
          className="flex items-center gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 text-left shadow-xs transition hover:border-amber-300 dark:border-slate-800 dark:bg-slate-900"
        >
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400">
            <Layers className="h-5 w-5" />
          </div>
          <div>
            <div className="text-sm font-bold text-slate-900 dark:text-white">专项积累闪卡（规范词/公式）</div>
            <div className="text-xs text-slate-500">今日待巩固 {dueFlashcards} / {allFlashcards.length} 张</div>
          </div>
        </button>

        <button
          onClick={() => onNavigate('subjective')}
          className="flex items-center gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 text-left shadow-xs transition hover:border-emerald-300 dark:border-slate-800 dark:bg-slate-900"
        >
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400">
            <PenTool className="h-5 w-5" />
          </div>
          <div>
            <div className="text-sm font-bold text-slate-900 dark:text-white">申论与财经主观实战</div>
            <div className="text-xs text-slate-500">15 套真题演练 + 采分点自评清单</div>
          </div>
        </button>
      </section>

      {/* Anti-Skip AI Persuasion Modal (Modeled on Fenbi "AI老师对你说 — 别跳过哦！") */}
      {skipModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl dark:border-slate-700 dark:bg-slate-900">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-extrabold text-blue-700 dark:text-blue-400">
                <AlertCircle className="h-5 w-5 text-amber-500" />
                AI 老师对你说 · 别跳过哦！
              </div>
              <button
                onClick={() => setSkipModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-3 rounded-xl bg-amber-50/70 p-3.5 text-xs leading-relaxed text-amber-950 dark:bg-amber-950/30 dark:text-amber-200">
              {activeTask.persuasionMsg}
            </div>

            <div className="mt-5 flex justify-end gap-2.5">
              <button
                onClick={confirmSkipTask}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-500 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300"
              >
                仍要跳过
              </button>
              <button
                onClick={() => {
                  setSkipModalOpen(false);
                  executeTask(activeTask);
                }}
                className="rounded-xl bg-blue-600 px-5 py-2 text-xs font-bold text-white shadow-xs hover:bg-blue-700"
              >
                听老师的话，继续完成
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
