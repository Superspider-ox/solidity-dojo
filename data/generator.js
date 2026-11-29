import { chapterLessons } from './chapters.js';

const SETTINGS_STORAGE_KEY = 'solidity-dojo-byok-v1';
const SET_STORAGE_KEY = 'solidity-dojo-generated-set-v1';
const DEFAULT_ENDPOINT = 'https://api.openai.com/v1/chat/completions';
const QUESTION_TYPES = ['choice', 'judgment', 'fill', 'spot-bug'];
const DIFFICULTIES = ['初级', '中级', '高级'];
const CHAPTER_IDS = Object.keys(chapterLessons).map(Number).sort((a, b) => a - b);
const MIN_QUESTION_COUNT = 1;
const MAX_QUESTION_COUNT = 50;

function defaultSettings() {
  return { apiKey: '', endpoint: DEFAULT_ENDPOINT, model: '' };
}

function getStorage() {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      throw new Error('NO_STORAGE');
    }
    return window.localStorage;
  } catch {
    throw new Error('当前浏览器无法使用本地存储，请检查隐私设置或改用非无痕模式。');
  }
}

function readStorage(storageKey, emptyValue) {
  const storage = getStorage();
  let raw;
  try {
    raw = storage.getItem(storageKey);
  } catch {
    throw new Error('读取本地数据失败，请检查浏览器的存储权限。');
  }
  if (!raw) return emptyValue;
  try {
    return JSON.parse(raw);
  } catch {
    throw new Error('本地数据已损坏，请重新保存设置或生成套题。');
  }
}

function writeStorage(storageKey, value) {
  const storage = getStorage();
  try {
    storage.setItem(storageKey, JSON.stringify(value));
  } catch {
    throw new Error('保存到本地失败，请检查浏览器的存储权限或可用空间。');
  }
}

function normalizeSettings(settings = {}) {
  if (!settings || typeof settings !== 'object' || Array.isArray(settings)) {
    throw new Error('API 设置格式不正确。');
  }
  const normalized = {
    apiKey: typeof settings.apiKey === 'string' ? settings.apiKey.trim() : '',
    endpoint: typeof settings.endpoint === 'string' && settings.endpoint.trim()
      ? settings.endpoint.trim()
      : DEFAULT_ENDPOINT,
    model: typeof settings.model === 'string' ? settings.model.trim() : ''
  };
  validateEndpoint(normalized.endpoint);
  return normalized;
}

function validateEndpoint(endpoint) {
  let url;
  try {
    url = new URL(endpoint);
  } catch {
    throw new Error('API 服务地址格式不正确，请填写完整的 HTTP 或 HTTPS 地址。');
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    throw new Error('API 服务地址仅支持 HTTP 或 HTTPS 协议。');
  }
  if (url.username || url.password) {
    throw new Error('API 服务地址不能包含账号或密码，请通过 API 密钥字段单独配置。');
  }
}

export function loadByokSettings() {
  const saved = readStorage(SETTINGS_STORAGE_KEY, null);
  if (!saved || typeof saved !== 'object' || Array.isArray(saved)) {
    return defaultSettings();
  }
  return normalizeSettings(saved);
}

export function saveByokSettings(settings) {
  const normalized = normalizeSettings(settings);
  writeStorage(SETTINGS_STORAGE_KEY, normalized);
  return normalized;
}

export function loadGeneratedSet() {
  const set = readStorage(SET_STORAGE_KEY, []);
  if (!Array.isArray(set)) {
    throw new Error('本地生成套题格式不正确，请重新生成。');
  }
  if (set.length > MAX_QUESTION_COUNT) {
    throw new Error(`本地生成套题数量异常，最多支持 ${MAX_QUESTION_COUNT} 题。`);
  }
  return set;
}

function validateSelection(chapterIds, types, difficulties) {
  if (!Array.isArray(chapterIds) || chapterIds.length === 0) {
    throw new Error('请至少选择一个章节。');
  }
  const chapters = [...new Set(chapterIds.map((id) => {
    if ((typeof id !== 'number' && typeof id !== 'string') || String(id).trim() === '') {
      throw new Error('章节参数格式不正确。');
    }
    const numericId = Number(id);
    if (!Number.isInteger(numericId) || !CHAPTER_IDS.includes(numericId)) {
      throw new Error(`章节超出范围，请选择第 ${CHAPTER_IDS[0]} 至 ${CHAPTER_IDS.at(-1)} 章。`);
    }
    return numericId;
  }))];

  if (!Array.isArray(types) || types.length === 0 || types.some((type) => !QUESTION_TYPES.includes(type))) {
    throw new Error(`题型参数不正确，请从 ${QUESTION_TYPES.join('、')} 中选择。`);
  }
  if (!Array.isArray(difficulties) || difficulties.length === 0
    || difficulties.some((difficulty) => !DIFFICULTIES.includes(difficulty))) {
    throw new Error(`难度参数不正确，请从 ${DIFFICULTIES.join('、')} 中选择。`);
  }
  return { chapters, types: [...new Set(types)], difficulties: [...new Set(difficulties)] };
}

function validateCount(count) {
  if (!Number.isInteger(count) || count < MIN_QUESTION_COUNT || count > MAX_QUESTION_COUNT) {
    throw new Error(`题目数量必须是 ${MIN_QUESTION_COUNT} 至 ${MAX_QUESTION_COUNT} 之间的整数。`);
  }
}

function requireText(question, field, index) {
  const value = question[field];
  if (typeof value !== 'string' || !value.trim()) {
    throw new Error(`第 ${index + 1} 题的 ${field} 字段缺失或格式不正确。`);
  }
  return value.trim();
}

function normalizeQuestion(question, index, usedIds) {
  if (!question || typeof question !== 'object' || Array.isArray(question)) {
    throw new Error(`第 ${index + 1} 题不是有效的题目对象。`);
  }
  if (!Number.isInteger(question.chapter) || !CHAPTER_IDS.includes(question.chapter)) {
    throw new Error(`第 ${index + 1} 题的章节不在项目支持范围内。`);
  }
  if (!QUESTION_TYPES.includes(question.type)) {
    throw new Error(`第 ${index + 1} 题的题型不受支持。`);
  }
  if (!DIFFICULTIES.includes(question.difficulty)) {
    throw new Error(`第 ${index + 1} 题的难度不受支持。`);
  }

  const prompt = requireText(question, 'question', index);
  const knowledgePoint = requireText(question, 'knowledgePoint', index);
  const explanation = requireText(question, 'explanation', index);
  const code = question.code === undefined || question.code === null ? '' : question.code;
  if (typeof code !== 'string') {
    throw new Error(`第 ${index + 1} 题的 code 字段必须是字符串。`);
  }
  if (!Array.isArray(question.options)) {
    throw new Error(`第 ${index + 1} 题的 options 字段必须是数组。`);
  }
  const options = question.options.map((option) => {
    if (typeof option !== 'string' || !option.trim()) {
      throw new Error(`第 ${index + 1} 题的选项必须是非空字符串。`);
    }
    return option.trim();
  });

  let answer = question.answer;
  let bugLines = [];
  if (question.type === 'choice') {
    if (options.length !== 4 || new Set(options).size !== 4) {
      throw new Error(`第 ${index + 1} 道选择题必须包含 4 个不同选项。`);
    }
    if (typeof answer !== 'string' || !options.includes(answer.trim())) {
      throw new Error(`第 ${index + 1} 道选择题的答案必须与其中一个选项完全一致。`);
    }
    answer = answer.trim();
  } else if (question.type === 'judgment') {
    if (options.length !== 2 || options[0] !== '正确' || options[1] !== '错误') {
      throw new Error(`第 ${index + 1} 道判断题的选项必须为 ["正确", "错误"]。`);
    }
    if (typeof answer !== 'boolean') {
      throw new Error(`第 ${index + 1} 道判断题的答案必须是布尔值 true 或 false。`);
    }
  } else if (question.type === 'fill') {
    if (options.length !== 0) {
      throw new Error(`第 ${index + 1} 道填空题的 options 必须为空数组。`);
    }
    if (typeof answer !== 'string' && typeof answer !== 'number') {
      throw new Error(`第 ${index + 1} 道填空题的答案必须是字符串或数字。`);
    }
    answer = String(answer).trim();
    if (!answer) throw new Error(`第 ${index + 1} 道填空题的答案不能为空。`);
  } else {
    if (options.length !== 0) throw new Error(`第 ${index + 1} 道找漏洞题的 options 必须为空数组。`);
    if (!Array.isArray(question.bugLines) || question.bugLines.length === 0
      || question.bugLines.some((line) => !Number.isInteger(line) || line < 1)
      || new Set(question.bugLines).size !== question.bugLines.length) {
      throw new Error(`第 ${index + 1} 道找漏洞题的 bugLines 必须是非空正整数行号数组。`);
    }
    if (!code.trim()) throw new Error(`第 ${index + 1} 道找漏洞题必须提供 Solidity 代码。`);
    answer = requireText(question, 'answer', index);
    bugLines = [...question.bugLines];
  }

  const originalId = typeof question.id === 'string' ? question.id.trim() : '';
  const idBase = (originalId.replace(/^ai-/, '') || `generated-${Date.now()}-${index + 1}`)
    .replace(/[^a-zA-Z0-9_-]/g, '-');
  let id = `ai-${idBase}`;
  let suffix = 2;
  while (usedIds.has(id)) {
    id = `ai-${idBase}-${suffix}`;
    suffix += 1;
  }
  usedIds.add(id);

  return {
    id,
    chapter: question.chapter,
    knowledgePoint,
    type: question.type,
    difficulty: question.difficulty,
    question: prompt,
    options,
    answer,
    bugLines,
    code,
    explanation,
    aiGenerated: true,
    verified: false
  };
}

function normalizeSet(set, selection) {
  if (!Array.isArray(set)) throw new Error('AI 返回的题目格式不正确，应为 JSON 数组。');
  if (selection) validateCount(set.length);
  if (set.length > MAX_QUESTION_COUNT) {
    throw new Error(`套题数量不能超过 ${MAX_QUESTION_COUNT} 题。`);
  }
  const usedIds = new Set();
  return set.map((question, index) => {
    const normalized = normalizeQuestion(question, index, usedIds);
    if (selection && (!selection.chapters.includes(normalized.chapter)
      || !selection.types.includes(normalized.type)
      || !selection.difficulties.includes(normalized.difficulty))) {
      throw new Error(`第 ${index + 1} 题不符合所选章节、题型或难度，请重新生成。`);
    }
    return normalized;
  });
}

export function saveGeneratedSet(set) {
  const normalized = normalizeSet(set);
  writeStorage(SET_STORAGE_KEY, normalized);
  return normalized;
}

export function clearGeneratedSet() {
  const storage = getStorage();
  try {
    storage.removeItem(SET_STORAGE_KEY);
  } catch {
    throw new Error('清除本地套题失败，请检查浏览器的存储权限。');
  }
}

function buildPrompt({ chapters, types, difficulties }, count) {
  const chapterContext = chapters.map((chapterId) => ({
    chapter: chapterId,
    concept: chapterLessons[chapterId].concept,
    objectives: chapterLessons[chapterId].objectives
  }));
  return `你是一位严谨的 Solidity 0.8.x 教师。请生成 ${count} 道中文练习题，只输出一个合法 JSON 数组，不要输出 Markdown、代码围栏、注释或数组之外的任何文字。

硬性要求：
1. 章节只能从 ${JSON.stringify(chapters)} 中选择，题型只能从 ${JSON.stringify(types)} 中选择，难度只能从 ${JSON.stringify(difficulties)} 中选择。
2. 在所选章节、题型和难度范围内合理分配题目，避免重复；每道题必须属于所选范围。
3. 数组长度必须恰好为 ${count}。
4. 每道题必须包含 id, chapter, knowledgePoint, type, difficulty, question, options, answer, bugLines, code, explanation 字段，不要添加其他字段。
5. chapter 是整数；knowledgePoint 用“ch章节-kp序号 知识点名称”格式；question 是题干；explanation 是准确、简明的中文解析。
6. choice：options 恰好为 4 个不同的非空字符串，answer 必须与正确选项的字符串完全一致。
7. judgment：options 必须为 ["正确", "错误"]，answer 是布尔值 true 或 false。
8. fill：options 为 []，answer 是应填写的字符串或数字。
9. spot-bug：options 为 []，code 是完整且可定位行号的 Solidity 代码片段，bugLines 是从 1 开始的正整数行号数组，answer 用“第 N 行”等中文描述，explanation 说明漏洞原理与修复方法。
10. 非 spot-bug 题的 bugLines 为 []；没有代码时 code 为 ""。代码必须使用 Solidity 0.8.x 语法，漏洞题答案必须准确。

章节学习范围：
${JSON.stringify(chapterContext, null, 2)}`;
}

function extractContent(payload) {
  const choice = payload?.choices?.[0];
  const content = choice?.message?.content ?? payload?.content;
  if (typeof content === 'string') return content;
  if (Array.isArray(content)) {
    return content.map((part) => typeof part === 'string' ? part : part?.text).filter(Boolean).join('');
  }
  throw new Error('AI 服务未返回可读取的题目内容，请检查模型和接口是否兼容 Chat Completions。');
}

function parseQuestionArray(raw) {
  let text = raw.trim();
  if (!text) throw new Error('AI 返回了空内容，请重新生成。');
  // 兼容模型偶尔添加的 JSON 代码围栏，但不接受数组之外的说明文字。
  const fenced = text.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  if (fenced) text = fenced[1].trim();
  let parsed;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new Error('AI 返回的内容不是有效 JSON，请重新生成或更换模型。');
  }
  if (!Array.isArray(parsed)) throw new Error('AI 返回的内容不是题目数组，请重新生成。');
  return parsed;
}

function relayEndpoint() {
  const endpoint = globalThis.window?.SOLIDITY_DOJO_GENERATE_ENDPOINT;
  if (endpoint === undefined || endpoint === null || endpoint === '') return '';
  if (typeof endpoint !== 'string' || !endpoint.trim()) {
    throw new Error('服务端中转端点配置不正确，请联系站点管理员。');
  }
  const normalized = endpoint.trim();
  // 中转端点通常使用站点同源的相对路径；直连 API 地址仍必须是完整 URL。
  if (!normalized.startsWith('/') || normalized.startsWith('//')) {
    validateEndpoint(normalized);
  }
  return normalized;
}

function httpError(status) {
  if (status === 401 || status === 403) {
    return new Error('API 认证失败（HTTP ' + status + '），请检查 API 密钥、模型权限或中转服务配置。');
  }
  if (status === 429) {
    return new Error('API 请求过于频繁或额度不足（HTTP 429），请稍后重试或检查账户额度。');
  }
  if (status >= 500) {
    return new Error('AI 服务暂时不可用（HTTP ' + status + '），请稍后重试。');
  }
  return new Error('AI 接口请求失败（HTTP ' + status + '），请检查接口地址和模型名称。');
}

export async function requestLearningAnalysis(settings, summary) {
  const config = normalizeSettings(settings);
  if (!config.apiKey) throw new Error('请先填写 API 密钥，再使用 AI 深度分析。');
  if (!config.model) throw new Error('请先填写要使用的模型名称。');
  if (typeof globalThis.fetch !== 'function') throw new Error('当前浏览器不支持网络请求。');
  const relay = relayEndpoint();
  const body = {
    model: config.model,
    messages: [
      { role: 'system', content: '你是严谨的中文 Solidity 学习教练。只根据给定的匿名学习统计给出建议，不编造学生信息，不要求提供姓名或学校。输出简洁的纯文本，分为：总体判断、最需要补的 3 个知识点及原因、下一步学习顺序、建议练习方式。' },
      { role: 'user', content: `请分析以下学习记录并给出针对性补救方案：\n${JSON.stringify(summary)}` }
    ]
  };
  if (relay) {
    body.apiKey = config.apiKey;
    body.endpoint = config.endpoint;
  }
  let response;
  try {
    response = await fetch(relay || config.endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...(relay ? {} : { Authorization: `Bearer ${config.apiKey}` }) },
      body: JSON.stringify(body)
    });
  } catch {
    throw new Error('无法连接 AI 服务，请检查网络、接口地址与 CORS 配置。');
  }
  if (!response.ok) throw httpError(response.status);
  let payload;
  try { payload = await response.json(); } catch { throw new Error('AI 服务返回了无法解析的数据。'); }
  const analysis = extractContent(payload).trim().slice(0, 5000);
  if (!analysis) throw new Error('AI 未返回学情分析，请重试。');
  return analysis;
}

export async function generateQuestionSet({ chapterIds, types, difficulties, count, settings } = {}) {
  const selection = validateSelection(chapterIds, types, difficulties);
  validateCount(count);
  const config = normalizeSettings(settings ?? loadByokSettings());
  if (!config.apiKey) throw new Error('请先填写 API 密钥。密钥仅保存在当前浏览器本地。');
  if (!config.model) throw new Error('请先填写要使用的模型名称。');
  if (typeof globalThis.fetch !== 'function') throw new Error('当前浏览器不支持网络请求，请升级浏览器后重试。');

  const relay = relayEndpoint();
  const endpoint = relay || config.endpoint;
  const body = {
    model: config.model,
    messages: [
      { role: 'system', content: '你是 Solidity 教练。严格遵守用户要求，只输出合法 JSON 数组。' },
      { role: 'user', content: buildPrompt(selection, count) }
    ]
  };
  // 中转服务使用标准 Chat Completions 请求体，并额外接收密钥和上游地址。
  // 直连时不把密钥放入请求体，仅通过 Authorization 头发送。
  if (relay) {
    body.apiKey = config.apiKey;
    body.endpoint = config.endpoint;
  }

  let response;
  try {
    response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(relay ? {} : { Authorization: `Bearer ${config.apiKey}` })
      },
      body: JSON.stringify(body)
    });
  } catch {
    throw new Error('无法连接 AI 服务，请检查网络连接、API 服务地址，以及服务端是否允许当前站点跨域访问（CORS）。');
  }
  if (!response.ok) throw httpError(response.status);

  let payload;
  try {
    payload = await response.json();
  } catch {
    throw new Error('AI 服务返回了无法解析的数据，请检查接口是否兼容 Chat Completions。');
  }
  if (payload?.choices?.[0]?.finish_reason === 'length') {
    throw new Error('AI 返回内容被截断，请减少题目数量或更换支持更长输出的模型。');
  }
  const rawQuestions = parseQuestionArray(extractContent(payload));
  if (rawQuestions.length !== count) {
    throw new Error(`AI 返回了 ${rawQuestions.length} 道题，与要求的 ${count} 道不一致，请重新生成。`);
  }
  const generatedSet = normalizeSet(rawQuestions, selection);
  return saveGeneratedSet(generatedSet);
}
