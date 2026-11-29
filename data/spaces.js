const STORAGE_KEY = 'solidity-dojo-spaces-v1';
const DEMO_MEMBER_IDS = ['demo-nova', 'demo-satoshi', 'demo-ada', 'demo-linus', 'demo-vitalik'];
const DEMO_MEMBERS = Object.freeze([
  { id: DEMO_MEMBER_IDS[0], alias: '匿名学员 Nova', avatar: 'N', wallet: '', completedChapters: 5, mastery: 82, streak: 12 },
  { id: DEMO_MEMBER_IDS[1], alias: '匿名学员 Satoshi', avatar: 'S', wallet: '', completedChapters: 7, mastery: 91, streak: 21 },
  { id: DEMO_MEMBER_IDS[2], alias: '匿名学员 Ada', avatar: 'A', wallet: '', completedChapters: 3, mastery: 68, streak: 8 },
  { id: DEMO_MEMBER_IDS[3], alias: '匿名学员 Linus', avatar: 'L', wallet: '', completedChapters: 8, mastery: 96, streak: 30 },
  { id: DEMO_MEMBER_IDS[4], alias: '匿名学员 Vitalik', avatar: 'V', wallet: '', completedChapters: 6, mastery: 88, streak: 17 },
]);

function hasStorage() {
  return typeof window !== 'undefined' && Boolean(window.localStorage);
}

function clone(value) {
  if (value === undefined) return undefined;
  return JSON.parse(JSON.stringify(value));
}

function makeId(prefix) {
  const randomUUID = globalThis.crypto?.randomUUID;
  if (typeof randomUUID === 'function') return `${prefix}-${randomUUID.call(globalThis.crypto)}`;

  const bytes = new Uint8Array(16);
  if (globalThis.crypto?.getRandomValues) {
    globalThis.crypto.getRandomValues(bytes);
  } else {
    for (let index = 0; index < bytes.length; index += 1) {
      bytes[index] = Math.floor(Math.random() * 256);
    }
  }
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
  return `${prefix}-${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

function cleanText(value, fallback = '') {
  return typeof value === 'string' && value.trim() ? value.trim() : fallback;
}

function normalizeMember(value) {
  if (!value || typeof value !== 'object') throw new Error('缺少有效的成员资料');
  const id = cleanText(value.id) || makeId('member');
  const completedChapters = Array.isArray(value.completedChapters)
    ? [...new Set(value.completedChapters.map(Number).filter((chapter) => Number.isInteger(chapter) && chapter > 0))]
    : [];

  return {
    id,
    alias: cleanText(value.alias, '匿名修行者'),
    avatar: cleanText(value.avatar).slice(0, 8) || '修',
    wallet: cleanText(value.wallet),
    completedChapters,
    mastery: Math.min(100, Math.max(0, Number(value.mastery) || 0)),
    streak: Math.max(0, Math.floor(Number(value.streak) || 0)),
  };
}

function makeDemoMembers() {
  return DEMO_MEMBERS.map((member) => ({ ...normalizeMember(member), isDemo: true }));
}

function normalizeCode(code) {
  const normalized = cleanText(code).toUpperCase();
  if (!/^DOJO-[A-Z0-9]{4}$/.test(normalized)) throw new Error('邀请码格式应为 DOJO-XXXX');
  return normalized;
}

function generateCode(spaces) {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const usedCodes = new Set(spaces.map((space) => space.code));
  for (let attempt = 0; attempt < 100; attempt += 1) {
    let suffix = '';
    if (globalThis.crypto?.getRandomValues) {
      const values = new Uint32Array(4);
      globalThis.crypto.getRandomValues(values);
      suffix = Array.from(values, (value) => alphabet[value % alphabet.length]).join('');
    } else {
      suffix = Array.from({ length: 4 }, () => alphabet[Math.floor(Math.random() * alphabet.length)]).join('');
    }
    const code = `DOJO-${suffix}`;
    if (!usedCodes.has(code)) return code;
  }
  throw new Error('邀请码生成失败，请重试');
}

function normalizeSpace(value) {
  if (!value || typeof value !== 'object') throw new Error('空间数据格式不正确');
  const code = normalizeCode(value.code);
  const rawMembers = Array.isArray(value.members) ? value.members : [];
  const seenIds = new Set();
  const members = rawMembers.map((item) => ({
    ...normalizeMember(item),
    ...(item.isDemo || DEMO_MEMBER_IDS.includes(item.id) ? { isDemo: true } : {}),
  })).filter((member) => {
    if (seenIds.has(member.id)) return false;
    seenIds.add(member.id);
    return true;
  });
  const cheers = value.cheers && typeof value.cheers === 'object' && !Array.isArray(value.cheers)
    ? Object.fromEntries(Object.entries(value.cheers).map(([memberId, count]) => [memberId, Math.max(0, Math.floor(Number(count) || 0))]))
    : {};

  return {
    code,
    name: cleanText(value.name, 'Solidity 学习空间'),
    createdAt: cleanText(value.createdAt, new Date().toISOString()),
    members,
    cheers,
    isDemo: value.isDemo !== false,
  };
}

function loadSpaces() {
  if (!hasStorage()) return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.map(normalizeSpace);
  } catch {
    // Keep the module usable when storage is unavailable or contains invalid data.
    return [];
  }
}

function commitSpaces(spaces) {
  if (!hasStorage()) return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(spaces));
  } catch {
    // Mutations still return their result when storage is disabled or full.
  }
}

function replaceSpace(spaces, space) {
  const index = spaces.findIndex((item) => item.code === space.code);
  if (index === -1) spaces.push(space);
  else spaces[index] = space;
  commitSpaces(spaces);
  return clone(space);
}

function findSpace(spaces, code) {
  return spaces.find((space) => space.code === normalizeCode(code));
}

export function createSpace(member) {
  const spaces = loadSpaces();
  const space = {
    code: generateCode(spaces),
    name: cleanText(member?.alias, 'Solidity 学习空间'),
    createdAt: new Date().toISOString(),
    members: [normalizeMember(member), ...makeDemoMembers()],
    cheers: {},
    isDemo: true,
  };
  return replaceSpace(spaces, normalizeSpace(space));
}

export function joinSpace(code, member) {
  const spaces = loadSpaces();
  const space = findSpace(spaces, code);
  if (!space) throw new Error('邀请码无效或空间不存在');

  const nextMember = normalizeMember(member);
  const existingIndex = space.members.findIndex((item) => item.id === nextMember.id);
  if (existingIndex === -1) space.members.push(nextMember);
  else space.members[existingIndex] = nextMember;
  return replaceSpace(spaces, space);
}

export function listMySpaces() {
  // Membership is derived from member.id so aliases can change without losing access.
  return loadSpaces();
}

export function getSpace(code) {
  const space = findSpace(loadSpaces(), code);
  return space ? clone(space) : null;
}

export function leaveSpace(code) {
  const spaces = loadSpaces();
  const index = spaces.findIndex((space) => space.code === normalizeCode(code));
  if (index === -1) return null;

  const [space] = spaces.splice(index, 1);
  commitSpaces(spaces);
  return clone(space);
}

export function cheerMember(code, memberId) {
  const spaces = loadSpaces();
  const space = findSpace(spaces, code);
  if (!space) throw new Error('空间不存在');
  if (!space.members.some((member) => member.id === memberId)) throw new Error('成员不存在');

  space.cheers[memberId] = Math.max(0, space.cheers[memberId] || 0) + 1;
  return replaceSpace(spaces, space);
}

function apiConfiguration() {
  const config = typeof window === 'undefined' ? undefined : window.SOLIDITY_DOJO_SPACE_API;
  if (!config) return null;
  return typeof config === 'string' ? { url: config } : config;
}

function apiUrl(config, code, method) {
  const base = cleanText(config.url || config.endpoint);
  if (!base) throw new Error('远端空间 API 地址未配置');
  const hasCode = base.includes('{code}') || /\/spaces\/[^/]+(?:\?|$)/.test(base);
  const path = hasCode || method === 'POST' ? base : `${base.replace(/\/$/, '')}/${encodeURIComponent(code)}`;
  return path
    .replace(/\{code\}/g, encodeURIComponent(code))
    .replace(/\{method\}/g, method.toLowerCase());
}

async function fetchSpace(config, code, method, body) {
  const headers = { Accept: 'application/json', ...(config.headers || {}) };
  const options = {
    method,
    headers,
    signal: typeof AbortSignal?.timeout === 'function' ? AbortSignal.timeout(8000) : undefined,
  };
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
    options.body = JSON.stringify(body);
  }
  const response = await fetch(apiUrl(config, code, method), options);
  if (!response.ok) throw new Error(`远端空间请求失败（${response.status}）`);
  const payload = response.status === 204 ? null : await response.json();
  if (!payload || typeof payload !== 'object') throw new Error('远端空间数据格式不正确');
  return payload.space && typeof payload.space === 'object' ? payload.space : payload;
}

export async function syncSpace(code) {
  const localSpace = getSpace(code);
  const config = apiConfiguration();
  if (!config) return localSpace;

  try {
    const remoteSpace = normalizeSpace(await fetchSpace(config, code, 'GET'));
    const spaces = loadSpaces();
    const synced = replaceSpace(spaces, remoteSpace);
    try {
      await fetchSpace(config, code, 'POST', synced);
    } catch {
      // A failed POST must never discard the remote snapshot or local data.
    }
    return synced;
  } catch {
    // Network/API failures fall back to the last known local space.
    return localSpace;
  }
}
