import React, { useMemo, useState } from 'react';
import {
  CheckSquare,
  Database,
  Download,
  ExternalLink,
  FilePlus2,
  FolderOpen,
  Search,
  Square,
  Trash2,
  Upload,
} from 'lucide-react';
import { KnowledgeNote, Question, SubjectId, UserStudyState } from '../types/study';
import { IMA_CATALOG, SUBJECTS, SUBJECT_MAP } from '../data';
import { exportStateAsJson } from '../utils/storage';

interface ImaSyncViewProps {
  state: UserStudyState;
  onToggleImaChecked: (imaId: string) => void;
  onJumpSubject: (subjectId: SubjectId) => void;
  onImportCustomNote: (note: KnowledgeNote) => void;
  onImportCustomQuestions: (questions: Question[]) => void;
  onRestoreBackup: (newState: UserStudyState) => void;
  onResetAll: () => void;
}

const IMA_SHARE_URL =
  'https://ima.qq.com/wiki/?shareId=616fb9eb651cc6004037bf851df8de063e180545af1570e96128f923f83f342e';

const IMA_GUIDE_URL =
  'https://ima.qq.com/wiki/?shareId=ac156b0f94d64808e346e5ea4f2cdb2aa9f79f105a3b8ba132b7ea59fc2cb65a';

const IMA_GUIDE_SECTIONS: { title: string; count: string; desc: string; targetSubject: SubjectId }[] = [
  { title: '暴力蒙题法+秒题口诀（抱佛脚必看）', count: '5项', desc: '行测秒杀大招、判断推理15大口诀与万能蒙题技巧', targetSubject: 'xingce' },
  { title: '2023-2025 最新最全时政汇总', count: '18个专题', desc: '100道政治理论直播题本、2025新年贺词、中央农村工作会议、两会与党史', targetSubject: 'xingce' },
  { title: '7. 行测5000+专项训练 & 9. 常识真题', count: '24份题本/答案', desc: '言语/判断/资料/数量/常识全套题本答案 + 经济172/法律515/科技677/政治155/地理330', targetSubject: 'xingce' },
  { title: '6. 行测+申论+常识 备考资料库', count: '13项', desc: '考前30分、行测/申论/面试大神笔记宝典、成语积累与思维导图', targetSubject: 'shenlun' },
  { title: '3. 国考 & 4. 各省考历年真题（含湖南）', count: '35个真题夹', desc: '2000-2024国考行测/申论 + 全国32省历年真题 + 2025.315省考联考解析', targetSubject: 'xingce' },
  { title: '10. 备考指南 / 11. 选岗 / 12. 面试', count: '18项', desc: '1/3/6个月备考计划表、专业对照表选岗指导、结构化与无领导面试真题库', targetSubject: 'hunan_hotspots' },
];

const SAMPLE_QUESTIONS_TEMPLATE: Question[] = [
  {
    id: 'custom-demo-1',
    subjectId: 'economics',
    chapter: '自定义导入专题',
    type: 'single',
    difficulty: '进阶',
    stem: '示例导入题：在完全竞争市场长期均衡中，单个厂商的经济利润等于（ ）。',
    options: [
      { key: 'A', text: '大于零' },
      { key: 'B', text: '等于零（仅获正常利润）' },
      { key: 'C', text: '小于零' },
      { key: 'D', text: '不确定' },
    ],
    answer: ['B'],
    explanation: '完全竞争市场厂商自由进出，长期均衡时 P = LAC 最低点，经济利润归零。',
    keyPoint: '完全竞争长期均衡',
    sourceTag: '用户自定义导入',
    isCustom: true,
  },
];

export const ImaSyncView: React.FC<ImaSyncViewProps> = ({
  state,
  onToggleImaChecked,
  onJumpSubject,
  onImportCustomNote,
  onImportCustomQuestions,
  onRestoreBackup,
  onResetAll,
}) => {
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('all');
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; msg: string } | null>(null);

  // Quick Note Importer State
  const [noteSubject, setNoteSubject] = useState<SubjectId>('economics');
  const [noteChapter, setNoteChapter] = useState('自定义补充 / ima摘录');
  const [noteTitle, setNoteTitle] = useState('');
  const [noteBody, setNoteBody] = useState('');

  const categories = useMemo(
    () => Array.from(new Set(IMA_CATALOG.map((item) => item.category))),
    []
  );

  const filteredCatalog = useMemo(() => {
    const q = search.trim().toLowerCase();
    return IMA_CATALOG.filter((item) => {
      if (catFilter !== 'all' && item.category !== catFilter) return false;
      if (!q) return true;
      return item.title.toLowerCase().includes(q) || item.category.toLowerCase().includes(q);
    });
  }, [search, catFilter]);

  const notify = (type: 'ok' | 'err', msg: string) => {
    setFeedback({ type, msg });
    setTimeout(() => setFeedback(null), 4000);
  };

  const handleMarkdownFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const content = String(reader.result ?? '');
      setNoteTitle(file.name.replace(/\.(md|txt)$/i, ''));
      setNoteBody(content);
      notify('ok', `已读取文件「${file.name}」，确认所属学科后点击“导入知识库”即可保存！`);
    };
    reader.readAsText(file, 'utf-8');
    e.target.value = '';
  };

  const handleSaveCustomNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteTitle.trim() || !noteBody.trim()) return;
    const lines = noteBody
      .split(/\r?\n/)
      .map((l) => l.replace(/^[-*•#\d.\s]+/, '').trim())
      .filter((l) => l.length > 0);

    const newNote: KnowledgeNote = {
      id: `custom-note-${Date.now()}`,
      subjectId: noteSubject,
      chapter: noteChapter.trim() || '自定义导入笔记',
      title: noteTitle.trim(),
      importance: 3,
      tags: ['自定义导入', 'ima补充'],
      summary: lines[0] ?? noteTitle.trim(),
      keyPoints: lines.length > 1 ? lines.slice(1) : lines,
      imaRef: '用户本地导入资料',
      isCustom: true,
    };
    onImportCustomNote(newNote);
    setNoteTitle('');
    setNoteBody('');
    notify('ok', `已成功导入知识点「${newNote.title}」到【${SUBJECT_MAP[noteSubject]?.shortName}】！`);
  };

  const handleQuestionsJsonUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result ?? '[]'));
        if (!Array.isArray(parsed)) throw new Error('JSON 根节点必须是题目数组');
        const valid: Question[] = parsed
          .filter((item) => item && item.stem && Array.isArray(item.options) && Array.isArray(item.answer))
          .map((item, idx) => ({
            id: item.id || `custom-q-${Date.now()}-${idx}`,
            subjectId: SUBJECT_MAP[item.subjectId] ? item.subjectId : 'economics',
            chapter: item.chapter || '自定义导入题库',
            type: item.type === 'multiple' || item.type === 'judge' ? item.type : 'single',
            difficulty: item.difficulty || '进阶',
            stem: String(item.stem),
            options: item.options,
            answer: item.answer,
            explanation: item.explanation || '用户导入题目（暂无解析）',
            keyPoint: item.keyPoint || '自定义考点',
            sourceTag: item.sourceTag || 'JSON导入',
            isCustom: true,
          }));
        if (valid.length === 0) throw new Error('未识别到合法题目结构，请下载标准模板核对字段');
        onImportCustomQuestions(valid);
        notify('ok', `成功导入 ${valid.length} 道自定义试题到刷题库！`);
      } catch (err) {
        notify('err', `导入失败：${err instanceof Error ? err.message : 'JSON 格式错误'}`);
      }
    };
    reader.readAsText(file, 'utf-8');
    e.target.value = '';
  };

  const handleBackupRestore = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result ?? '{}'));
        if (!parsed || typeof parsed !== 'object' || !parsed.mastery) {
          throw new Error('不是有效的湘考智学备份文件');
        }
        onRestoreBackup(parsed as UserStudyState);
        notify('ok', '学习进度与自定义资料备份已成功恢复！');
      } catch (err) {
        notify('err', `恢复失败：${err instanceof Error ? err.message : '文件格式无效'}`);
      }
    };
    reader.readAsText(file, 'utf-8');
    e.target.value = '';
  };

  const downloadQuestionTemplate = () => {
    const blob = new Blob([JSON.stringify(SAMPLE_QUESTIONS_TEMPLATE, null, 2)], {
      type: 'application/json;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = '湘考智学_题库导入模板.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  const checkedPct = Math.round((state.imaCheckedIds.length / IMA_CATALOG.length) * 100);

  return (
    <div className="space-y-6 pb-8">
      {feedback && (
        <div
          className={`rounded-2xl border px-4 py-3 text-xs font-bold shadow-xs ${
            feedback.type === 'ok'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
              : 'border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-300'
          }`}
        >
          {feedback.msg}
        </div>
      )}

      {/* Top Grid: Custom Importers & Backup */}
      <div className="grid gap-4 lg:grid-cols-12">
        {/* Markdown / Text Note Importer */}
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs lg:col-span-7 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
              <FilePlus2 className="h-4 w-4 text-blue-600" />
              导入外部资料 / ima 导出笔记到知识库
            </h3>
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-blue-50 px-3 py-1.5 text-xs font-bold text-blue-700 hover:bg-blue-100 dark:bg-blue-950/60 dark:text-blue-300">
              <Upload className="h-3.5 w-3.5" /> 选择 .md / .txt 文件
              <input type="file" accept=".md,.txt" onChange={handleMarkdownFileUpload} className="hidden" />
            </label>
          </div>
          <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
            在电脑端 ima 客户端复制或导出 PDF 摘要后，直接粘贴或上传为 Markdown，自动转为本应用可打卡、可检索的精讲卡片。
          </p>

          <form onSubmit={handleSaveCustomNote} className="mt-3.5 space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <select
                value={noteSubject}
                onChange={(e) => setNoteSubject(e.target.value as SubjectId)}
                className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold dark:border-slate-700 dark:bg-slate-800"
              >
                {SUBJECTS.map((s) => (
                  <option key={s.id} value={s.id}>
                    导入至：{s.name}
                  </option>
                ))}
              </select>
              <input
                value={noteChapter}
                onChange={(e) => setNoteChapter(e.target.value)}
                placeholder="章节名称"
                className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
            <input
              required
              value={noteTitle}
              onChange={(e) => setNoteTitle(e.target.value)}
              placeholder="知识点标题（如：2026湖南省政府工作报告财政要点摘录）"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
            />
            <textarea
              required
              rows={4}
              value={noteBody}
              onChange={(e) => setNoteBody(e.target.value)}
              placeholder="每行一条核心要点，首行将作为导读摘要..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs leading-relaxed dark:border-slate-700 dark:bg-slate-800"
            />
            <button
              type="submit"
              className="rounded-xl bg-blue-600 px-5 py-2 text-xs font-bold text-white shadow-xs hover:bg-blue-700"
            >
              保存到知识库（当前已有 {state.customNotes.length} 篇自定义笔记）
            </button>
          </form>
        </div>

        {/* Question Bank JSON Import + Full Backup */}
        <div className="flex flex-col justify-between gap-4 lg:col-span-5">
          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
              <FolderOpen className="h-4 w-4 text-amber-500" />
              批量扩充自定义题库（JSON）
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
              支持批量导入真题或机构模拟题 JSON，与内置题库无缝融合支持模考与错题本（已导入 {state.customQuestions.length} 题）。
            </p>
            <div className="mt-3.5 flex flex-wrap gap-2">
              <button
                onClick={downloadQuestionTemplate}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <Download className="h-3.5 w-3.5" /> 下载 JSON 模板
              </button>
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-amber-500 px-3.5 py-2 text-xs font-bold text-white hover:bg-amber-600">
                <Upload className="h-3.5 w-3.5" /> 导入题目 JSON
                <input type="file" accept=".json" onChange={handleQuestionsJsonUpload} className="hidden" />
              </label>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
              <Database className="h-4 w-4 text-emerald-600" />
              跨设备进度备份与恢复
            </h3>
            <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
              本 PWA 所有复习进度、错题本、闪卡曲线与自定义资料均离线保存在本地浏览器中，可随时导出 JSON 跨电脑/手机同步。
            </p>
            <div className="mt-3.5 flex flex-wrap gap-2">
              <button
                onClick={() => exportStateAsJson(state)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-700"
              >
                <Download className="h-3.5 w-3.5" /> 导出全量备份
              </button>
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800">
                <Upload className="h-3.5 w-3.5" /> 恢复备份
                <input type="file" accept=".json" onChange={handleBackupRestore} className="hidden" />
              </label>
              <button
                onClick={() => {
                  if (window.confirm('确认清空全部本地学习进度与自定义数据？此操作不可撤销，建议先导出备份。')) {
                    onResetAll();
                    notify('ok', '已重置为初始状态。');
                  }
                }}
                className="inline-flex items-center gap-1 rounded-xl border border-rose-200 px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:border-rose-900 dark:text-rose-400"
              >
                <Trash2 className="h-3.5 w-3.5" /> 重置数据
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Second IMA Knowledge Base: 公务员（国考、省考）指南 (5093 items) */}
      <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4 dark:border-slate-800">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
                【ima知识库】公务员（国考、省考）指南核心导航
              </h2>
              <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-bold text-blue-700 dark:bg-blue-950 dark:text-blue-300">
                5,093 个内容 · 证研院创建
              </span>
            </div>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              涵盖暴力蒙题口诀、2023–2025 时政汇总、行测 5000+ 专项与分科常识题库、32 省及国考历年真题、选岗与面试全套资料。
            </p>
          </div>
          <a
            href={IMA_GUIDE_URL}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 rounded-xl border border-blue-200 bg-blue-50 px-3.5 py-2 text-xs font-bold text-blue-700 hover:bg-blue-100 dark:border-blue-800 dark:bg-blue-950/60 dark:text-blue-300"
          >
            打开国省考指南原库 <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {IMA_GUIDE_SECTIONS.map((sec) => (
            <div
              key={sec.title}
              className="flex flex-col justify-between rounded-xl border border-slate-100 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-800/40"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-slate-900 dark:text-white">{sec.title}</span>
                  <span className="shrink-0 rounded bg-white px-1.5 py-0.5 text-[10px] font-semibold text-blue-600 shadow-2xs dark:bg-slate-900 dark:text-blue-400">
                    {sec.count}
                  </span>
                </div>
                <p className="mt-1.5 text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">{sec.desc}</p>
              </div>
              <button
                onClick={() => onJumpSubject(sec.targetSubject)}
                className="mt-3 self-start text-[11px] font-bold text-blue-600 hover:underline dark:text-blue-400"
              >
                去 App 对应学科精学 →
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* IMA Knowledge Base "SK" Complete 73-Item Tracker */}
      <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4 dark:border-slate-800">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
                【ima知识库】SK 全部 73 份资料学习打卡台账
              </h2>
              <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-bold text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
                已通读 {state.imaCheckedIds.length} / {IMA_CATALOG.length} ({checkedPct}%)
              </span>
            </div>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              已按您提供的共享知识库目录完整同步全部 73 份 PDF/Word 清单；点击右侧“对应精讲”可直达 App 内已提炼的章节考点。
            </p>
          </div>
          <a
            href={IMA_SHARE_URL}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-3.5 py-2 text-xs font-bold text-indigo-700 hover:bg-indigo-100 dark:border-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300"
          >
            打开 ima 原知识库 <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>

        {/* Progress Bar + Filter */}
        <div className="mt-4 space-y-3">
          <div className="h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
            <div
              className="h-full rounded-full bg-gradient-to-r from-indigo-600 to-blue-500 transition-all duration-500"
              style={{ width: `${checkedPct}%` }}
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="搜索 73 份文档标题（如：政府会计、财政学、主观题、湖南）..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-xs focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
            <select
              value={catFilter}
              onChange={(e) => setCatFilter(e.target.value)}
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold dark:border-slate-700 dark:bg-slate-800"
            >
              <option value="all">全部分类 ({IMA_CATALOG.length})</option>
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Checklist Grid */}
        <div className="mt-4 max-h-[520px] divide-y divide-slate-100 overflow-y-auto rounded-xl border border-slate-100 dark:divide-slate-800 dark:border-slate-800">
          {filteredCatalog.map((item) => {
            const checked = state.imaCheckedIds.includes(item.id);
            const sub = SUBJECT_MAP[item.mappedSubjectId];
            return (
              <div
                key={item.id}
                className={`flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 text-xs transition ${
                  checked ? 'bg-emerald-50/40 dark:bg-emerald-950/15' : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                }`}
              >
                <button
                  onClick={() => onToggleImaChecked(item.id)}
                  className="flex flex-1 items-center gap-2.5 text-left"
                >
                  {checked ? (
                    <CheckSquare className="h-4 w-4 shrink-0 text-emerald-600" />
                  ) : (
                    <Square className="h-4 w-4 shrink-0 text-slate-300 dark:text-slate-600" />
                  )}
                  <span className="w-6 shrink-0 font-mono text-[11px] text-slate-400">
                    {String(item.index).padStart(2, '0')}
                  </span>
                  <span className={`font-medium ${checked ? 'text-slate-400 line-through' : 'text-slate-800 dark:text-slate-100'}`}>
                    {item.title}
                  </span>
                </button>
                <div className="flex items-center gap-2">
                  <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                    {item.fileType} · {item.dateTag}
                  </span>
                  <button
                    onClick={() => onJumpSubject(item.mappedSubjectId)}
                    className={`rounded-lg border px-2 py-0.5 text-[11px] font-semibold transition hover:opacity-80 ${sub?.badgeClass ?? ''}`}
                  >
                    精讲：{sub?.shortName}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
