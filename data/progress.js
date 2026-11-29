const STORAGE_KEY = 'solidity-dojo-progress-v1';

const badgeCatalog = [
  { id: 'first-step', name: '初入道场', description: '完成第一道练习', icon: 'spark' },
  { id: 'chapter-clear', name: '小有所成', description: '完整掌握一个章节', icon: 'check' },
  { id: 'streak-3', name: '三日不辍', description: '连续学习 3 天', icon: 'refresh' },
  { id: 'streak-7', name: '七日修行', description: '连续学习 7 天', icon: 'trophy' },
  { id: 'audit-eye', name: '审计之眼', description: '完成一次审计训练', icon: 'target' },
  { id: 'half-way', name: '半程高手', description: '完成 4 个章节', icon: 'shield' },
  { id: 'hundred-club', name: '百题斩', description: '累计作答 100 题', icon: 'book' }
];

function emptyProgress() {
  return {
    version: 2,
    identity: null,
    questions: {},
    wrong: {},
    hints: {},
    learnedKnowledgePoints: {},
    audits: {},
    sessions: [],
    badges: [],
    streak: 0,
    lastStudyDate: null,
    updatedAt: null
  };
}

function dateKey(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function makeId(prefix) {
  if (globalThis.crypto?.randomUUID) return `${prefix}-${globalThis.crypto.randomUUID()}`;
  const bytes = new Uint8Array(16);
  if (globalThis.crypto?.getRandomValues) globalThis.crypto.getRandomValues(bytes);
  else for (let index = 0; index < bytes.length; index += 1) bytes[index] = Math.floor(Math.random() * 256);
  return `${prefix}-${Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('')}`;
}

function makeWallet() {
  const bytes = new Uint8Array(10);
  if (globalThis.crypto?.getRandomValues) globalThis.crypto.getRandomValues(bytes);
  else for (let index = 0; index < bytes.length; index += 1) bytes[index] = Math.floor(Math.random() * 256);
  const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('').toUpperCase();
  return `0x${hex.slice(0, 4)}…${hex.slice(-4)}`;
}

export function ensureIdentity(progress = loadProgress()) {
  if (progress.identity?.id) return progress;
  const aliases = ['雾岛行者', '字节剑客', '链上旅人', '夜航审计员', '绿光守望者', '协议学徒', '哈希游侠', '深绿节点'];
  const avatars = ['雾', '字', '链', '夜', '绿', '协', '哈', '深'];
  const index = Math.floor(Math.random() * aliases.length);
  progress.identity = {
    id: makeId('member'),
    alias: aliases[index],
    avatar: avatars[index],
    wallet: makeWallet()
  };
  saveProgress(progress);
  return progress;
}

export function loadProgress() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return emptyProgress();
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return emptyProgress();
    return {
      ...emptyProgress(),
      ...parsed,
      identity: parsed.identity && typeof parsed.identity === 'object' ? parsed.identity : null,
      questions: parsed.questions && typeof parsed.questions === 'object' ? parsed.questions : {},
      wrong: parsed.wrong && typeof parsed.wrong === 'object' ? parsed.wrong : {},
      hints: parsed.hints && typeof parsed.hints === 'object' ? parsed.hints : {},
      learnedKnowledgePoints: parsed.learnedKnowledgePoints && typeof parsed.learnedKnowledgePoints === 'object' ? parsed.learnedKnowledgePoints : {},
      audits: parsed.audits && typeof parsed.audits === 'object' ? parsed.audits : {},
      sessions: Array.isArray(parsed.sessions) ? parsed.sessions : [],
      badges: Array.isArray(parsed.badges) ? parsed.badges : []
    };
  } catch {
    return emptyProgress();
  }
}

export function saveProgress(progress) {
  progress.updatedAt = new Date().toISOString();
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    return false;
  }
  return true;
}

export function masteryPercent(correct, attempted) {
  return attempted > 0 ? Math.round((correct / attempted) * 100) : 0;
}

function normalizeText(value) {
  return String(value ?? '').trim().toLowerCase().replace(/[\s`_]/g, '');
}

export function evaluateAnswer(question, response) {
  if (question.type === 'choice') {
    const selected = question.options[response];
    return { correct: selected === question.answer, expected: question.answer };
  }
  if (question.type === 'judgment') {
    const selected = response === 0 ? true : response === 1 ? false : response;
    return { correct: selected === question.answer, expected: question.answer ? '正确' : '错误' };
  }
  if (question.type === 'fill') {
    return { correct: normalizeText(response) === normalizeText(question.answer), expected: question.answer };
  }
  if (question.type === 'spot-bug') {
    const selected = Array.isArray(response) ? [...new Set(response.map(Number))].sort((a, b) => a - b) : [];
    const expected = [...question.bugLines].sort((a, b) => a - b);
    return { correct: selected.length === expected.length && selected.every((line, index) => line === expected[index]), expected: expected.join('、') };
  }
  return { correct: false, expected: question.answer };
}

function updateStreak(progress) {
  const today = dateKey();
  if (progress.lastStudyDate === today) return;
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  progress.streak = progress.lastStudyDate === dateKey(yesterday) ? progress.streak + 1 : 1;
  progress.lastStudyDate = today;
}

function unlockBadges(progress, bank) {
  const dashboard = getDashboard(bank, progress);
  const unlocked = new Set(progress.badges);
  const totalAttempts = dashboard.chapterStats.reduce((sum, item) => sum + item.attempted, 0);
  if (totalAttempts >= 1) unlocked.add('first-step');
  if (dashboard.completedChapters >= 1) unlocked.add('chapter-clear');
  if (progress.streak >= 3) unlocked.add('streak-3');
  if (progress.streak >= 7) unlocked.add('streak-7');
  if (Object.keys(progress.audits).length >= 1) unlocked.add('audit-eye');
  if (dashboard.completedChapters >= 4) unlocked.add('half-way');
  if (totalAttempts >= 100) unlocked.add('hundred-club');
  progress.badges = badgeCatalog.filter((badge) => unlocked.has(badge.id)).map((badge) => badge.id);
}

export function recordAnswer(question, response, correct, seconds = 0, bank) {
  const progress = loadProgress();
  ensureIdentity(progress);
  updateStreak(progress);
  const previous = progress.questions[question.id] || {
    attempts: 0,
    correct: 0,
    history: [],
    hintsUsed: progress.hints[question.id]?.stage || 0,
    hintCount: progress.hints[question.id]?.count || 0
  };
  const timestamp = new Date().toISOString();
  progress.questions[question.id] = {
    ...previous,
    attempts: previous.attempts + 1,
    correct: previous.correct + (correct ? 1 : 0),
    lastResponse: response,
    lastCorrect: correct,
    lastAt: timestamp,
    firstAt: previous.firstAt || timestamp,
    everWrong: previous.everWrong || !correct,
    wrongAttempts: (previous.wrongAttempts || 0) + (correct ? 0 : 1),
    recovered: correct && (previous.everWrong || previous.wrongAttempts > 0),
    hintsUsed: Math.max(previous.hintsUsed || 0, 0),
    history: [...(previous.history || []), { correct, response, seconds, reason: null, hintsUsed: previous.hintsUsed || 0, at: timestamp }].slice(-30)
  };
  if (correct) {
    if (progress.wrong[question.id]) {
      progress.questions[question.id].recoveredAt = timestamp;
      progress.questions[question.id].recoveredCount = (previous.recoveredCount || 0) + 1;
    }
    delete progress.wrong[question.id];
  } else progress.wrong[question.id] = {
    questionId: question.id,
    chapter: question.chapter,
    wrongAt: timestamp,
    attempts: (progress.wrong[question.id]?.attempts || 0) + 1,
    reason: null,
    reasonCounts: progress.wrong[question.id]?.reasonCounts || {}
  };
  if (bank) unlockBadges(progress, bank);
  saveProgress(progress);
  return progress;
}

export function recordAudit(caseId, correct, selectedLines, score, bank) {
  const progress = loadProgress();
  ensureIdentity(progress);
  updateStreak(progress);
  const previous = progress.audits[caseId] || { attempts: 0, bestScore: 0 };
  progress.audits[caseId] = {
    attempts: previous.attempts + 1,
    bestScore: Math.max(previous.bestScore, score),
    lastCorrect: correct,
    selectedLines,
    lastAt: new Date().toISOString()
  };
  if (bank) unlockBadges(progress, bank);
  saveProgress(progress);
  return progress;
}

export function recordSession(report) {
  const progress = loadProgress();
  progress.sessions = [report, ...progress.sessions].slice(0, 20);
  saveProgress(progress);
  return progress;
}

export function recordMistakeReason(questionId, reason) {
  const allowed = ['concept', 'code', 'misread', 'confused'];
  if (!allowed.includes(reason)) return loadProgress();
  const progress = loadProgress();
  const question = progress.questions[questionId];
  if (!question) return progress;
  const latest = question.history?.[question.history.length - 1];
  if (latest) latest.reason = reason;
  const wrong = progress.wrong[questionId];
  if (wrong) {
    wrong.reason = reason;
    wrong.reasonCounts = (question.history || []).reduce((counts, attempt) => {
      if (!attempt.correct && attempt.reason) counts[attempt.reason] = (counts[attempt.reason] || 0) + 1;
      return counts;
    }, {});
  }
  saveProgress(progress);
  return progress;
}

export function recordHint(questionId, stage) {
  if (stage < 1 || stage > 3) return loadProgress();
  const progress = loadProgress();
  const previousHint = progress.hints[questionId] || { stage: 0, count: 0 };
  progress.hints[questionId] = {
    stage: Math.max(previousHint.stage || 0, stage),
    count: (previousHint.count || 0) + 1
  };
  const question = progress.questions[questionId];
  if (!question) {
    saveProgress(progress);
    return progress;
  }
  question.hintsUsed = Math.max(question.hintsUsed || 0, stage);
  question.hintCount = (question.hintCount || 0) + 1;
  saveProgress(progress);
  return progress;
}

export function markKnowledgeLearned(knowledgePointId, chapterId) {
  const progress = loadProgress();
  progress.learnedKnowledgePoints[knowledgePointId] = {
    learnedAt: new Date().toISOString(),
    chapterId: Number(chapterId)
  };
  saveProgress(progress);
  return progress;
}

export function chapterProgress(chapterId, progress, bank) {
  const questions = bank.questions.filter((question) => question.chapter === Number(chapterId));
  const attempted = questions.filter((question) => progress.questions[question.id]?.attempts > 0).length;
  const correct = questions.filter((question) => progress.questions[question.id]?.correct > 0).length;
  const mastery = masteryPercent(correct, attempted);
  return {
    attempted,
    correct,
    total: questions.length,
    mastery,
    completed: attempted === questions.length && mastery >= 80,
    status: attempted === 0 ? 'unstarted' : completedStatus(attempted, questions.length, mastery)
  };
}

function completedStatus(attempted, total, mastery) {
  return attempted === total && mastery >= 80 ? 'completed' : attempted > 0 ? 'learning' : 'unstarted';
}

export function knowledgePointProgress(knowledgePointId, progress, bank) {
  const questions = bank.questions.filter((question) => question.knowledgePoint.startsWith(`${knowledgePointId} `));
  const attempted = questions.filter((question) => progress.questions[question.id]?.attempts > 0).length;
  const correct = questions.filter((question) => progress.questions[question.id]?.correct > 0).length;
  return { attempted, correct, total: questions.length, mastery: masteryPercent(correct, attempted) };
}

export function getDashboard(bank, progress = loadProgress()) {
  const chapterStats = bank.chapters.map((chapter) => ({ chapter, ...chapterProgress(chapter.id, progress, bank) }));
  const totalAttempted = chapterStats.reduce((sum, item) => sum + item.attempted, 0);
  const totalCorrect = chapterStats.reduce((sum, item) => sum + item.correct, 0);
  const completedChapters = chapterStats.filter((item) => item.completed).length;
  const knowledgeStats = bank.chapters.flatMap((chapter) => chapter.knowledgePoints.map((point) => ({
    chapterId: chapter.id,
    point,
    learned: Boolean(progress.learnedKnowledgePoints?.[point.id]?.learnedAt),
    ...knowledgePointProgress(point.id, progress, bank)
  })));
  return {
    identity: progress.identity,
    chapterStats,
    knowledgeStats,
    totalAttempted,
    totalCorrect,
    totalMastery: masteryPercent(totalCorrect, totalAttempted),
    completedChapters,
    wrongCount: Object.keys(progress.wrong).length,
    streak: progress.streak,
    badges: badgeCatalog.filter((badge) => progress.badges.includes(badge.id)),
    weakChapters: [...chapterStats].sort((a, b) => a.mastery - b.mastery || a.attempted - b.attempted).slice(0, 3),
    audits: progress.audits,
    sessions: progress.sessions
  };
}

export function getRecommendations(bank, progress = loadProgress(), limit = 3) {
  const items = bank.chapters.flatMap((chapter) => {
    return chapter.knowledgePoints.map((point, index) => {
      const stats = knowledgePointProgress(point.id, progress, bank);
      const wrongCount = bank.questions.filter((question) =>
        question.knowledgePoint.startsWith(`${point.id} `) && progress.wrong[question.id]
      ).length;
      const learned = Boolean(progress.learnedKnowledgePoints?.[point.id]?.learnedAt);
      const unresolved = wrongCount > 0 || (stats.attempted > 0 && stats.mastery < 80);
      const score = wrongCount * 1000 + (unresolved ? 500 : 0) + (100 - stats.mastery) + (learned ? 0 : 60) + index;
      const reason = wrongCount
        ? `还有 ${wrongCount} 道相关错题`
        : stats.attempted && stats.mastery < 80
          ? `已练 ${stats.attempted} 题，掌握度 ${stats.mastery}%`
          : learned ? '再练一题巩固理解' : '从这里开始学习';
      return { point, chapterId: chapter.id, stats, wrongCount, learned, score, reason };
    });
  });
  return items.sort((a, b) => b.score - a.score || a.chapterId - b.chapterId).slice(0, limit);
}

export function getWrongQuestions(bank, progress = loadProgress(), chapterId = 'all') {
  return Object.values(progress.wrong)
    .map((record) => bank.questions.find((question) => question.id === record.questionId))
    .filter((question) => question && (chapterId === 'all' || question.chapter === Number(chapterId)))
    .sort((a, b) => (progress.wrong[b.id]?.wrongAt || '').localeCompare(progress.wrong[a.id]?.wrongAt || ''));
}

export function getBadgeCatalog() {
  return badgeCatalog;
}
