import { chapterLessons } from './data/chapters.js';
import { microLessons } from './data/lessons.js';
import { auditCases } from './data/audit.js';
import {
  ensureIdentity,
  loadProgress,
  evaluateAnswer,
  recordAnswer,
  recordAudit,
  recordSession,
  recordMistakeReason,
  recordHint,
  markKnowledgeLearned,
  getDashboard,
  getRecommendations,
  getWrongQuestions,
  knowledgePointProgress
} from './data/progress.js';
import {
  loadByokSettings,
  saveByokSettings,
  loadGeneratedSet,
  clearGeneratedSet,
  generateQuestionSet,
  requestLearningAnalysis
} from './data/generator.js';
import {
  createSpace,
  joinSpace,
  listMySpaces,
  getSpace,
  cheerMember,
  syncSpace
} from './data/spaces.js';

const app = document.querySelector('#app');
const nav = document.querySelector('.main-nav');
const menuToggle = document.querySelector('.menu-toggle');

const state = {
  bank: null,
  chapters: [],
  route: parseRoute(),
  selectedChapter: 1,
  practice: { chapter: 'all', type: 'all', difficulty: 'all', questionId: null, page: 1, pageSize: 6 },
  audit: 'beginner',
  sort: 'mastery',
  profileChapter: 1,
  profileView: 'chapter',
  answerDrafts: {},
  answerResults: {},
  chapterPlayers: {},
  knowledgePlayers: {},
  revealedSelfTests: {},
  hintLevels: {},
  practiceSession: null,
  practiceReport: null,
  mistakeChapter: 'all',
  mistakePage: 1,
  mistakeQuestionId: null,
  auditDrafts: {},
  auditResults: {},
  spaceCode: '',
  spaceMessage: '',
  inviteCode: '',
  generatorSettings: null,
  generatorSelection: { chapterIds: [1], types: ['choice'], difficulties: ['初级'], count: 5 },
  generatedSet: [],
  generatorIndex: 0,
  generatorAnswers: [],
  generatorReport: null,
  generatorBusy: false,
  generatorError: '',
  diagnosisBusy: false,
  diagnosisError: '',
  diagnosisAnalysis: '',
  ambientFrame: null,
  ambientCleanup: null
};

const mapPositions = {
  1: { x: 17, y: 70 },
  2: { x: 31, y: 55 },
  3: { x: 46, y: 68 },
  4: { x: 58, y: 43 },
  5: { x: 70, y: 57 },
  6: { x: 80, y: 35 },
  7: { x: 65, y: 18 },
  8: { x: 39, y: 25 }
};

function formatDuration(seconds) {
  const safe = Math.max(0, Math.round(seconds || 0));
  if (safe < 60) return `${safe} 秒`;
  return `${Math.floor(safe / 60)} 分 ${safe % 60} 秒`;
}

const iconPaths = {
  castle: '<path d="M4 21V8l4-3 4 3v13M12 21V8l4-3 4 3v13M2 21h20M7 11h2M15 11h2M8 21v-5h3v5M14 21v-5h3v5"/>',
  swamp: '<path d="M3 17c2-3 4 3 6 0s4 3 6 0 4 3 6 0M3 21c2-3 4 3 6 0s4 3 6 0 4 3 6 0M8 13V5m0 4L5 6m3 5 3-3M16 13V3m0 5-3-2m3 4 3-3"/>',
  tower: '<path d="M7 21V7l5-4 5 4v14M4 21h16M10 10h4M10 14h4M10 18h4"/>',
  vault: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="12" cy="12" r="4"/><path d="M12 8v8M8 12h8M7 4V2m10 2V2"/>',
  bridge: '<path d="M2 17h20M5 17V8m14 9V8M5 10c4 0 4 4 7 4s3-4 7-4M8 17v-4m8 4v-4"/>',
  forest: '<path d="m8 3-5 8h3l-4 6h12l-4-6h3L8 3Zm8 4-4 7h3l-3 5h10l-3-5h3l-6-7Z"/>',
  volcano: '<path d="m3 21 6-13h6l6 13H3Zm6-13 3 5 3-5M10 17h4M12 8V3"/>',
  chest: '<path d="M3 10h18v10H3V10Zm0 0V7a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v3M3 13h18M10 13v3h4v-3"/>',
  book: '<path d="M4 4h6a3 3 0 0 1 3 3v14a3 3 0 0 0-3-3H4V4Zm16 0h-4a3 3 0 0 0-3 3v14a3 3 0 0 1 3-3h4V4Z"/>',
  code: '<path d="m8 7-5 5 5 5m8-10 5 5-5 5M14 4l-4 16"/>',
  target: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/><path d="M12 1v3m0 16v3M1 12h3m16 0h3"/>',
  refresh: '<path d="M20 7v5h-5M4 17v-5h5"/><path d="M6.1 8a7 7 0 0 1 11.6-2L20 8M4 16l2.3 2A7 7 0 0 0 17.9 16"/>',
  filter: '<path d="M3 5h18l-7 8v6l-4 2v-8L3 5Z"/>',
  arrow: '<path d="M5 12h14m-5-5 5 5-5 5"/>',
  arrowUp: '<path d="M7 17 17 7M7 7h10v10"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  users: '<circle cx="9" cy="8" r="3"/><path d="M3 20a6 6 0 0 1 12 0M16 5a3 3 0 0 1 0 6m2 3a5 5 0 0 1 3 6"/>',
  lock: '<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3M12 14v3"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
  note: '<path d="M6 3h9l4 4v14H6V3Zm9 0v5h4M9 12h7M9 16h5"/>',
  spark: '<path d="m12 3 2.2 6.8L21 12l-6.8 2.2L12 21l-2.2-6.8L3 12l6.8-2.2L12 3Z"/>',
  trophy: '<path d="M8 4h8v5a4 4 0 0 1-8 0V4Zm0 2H4v2a4 4 0 0 0 4 4m8-6h4v2a4 4 0 0 1-4 4M12 13v5m-4 3h8m-6-3h4"/>',
  shield: '<path d="m12 3 8 3v6c0 5-8 9-8 9s-8-4-8-9V6l8-3Z"/><path d="m8 12 3 3 5-6"/>'
};

function icon(name) {
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${iconPaths[name] || iconPaths.code}</svg>`;
}

function escapeHtml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}

function inlineMarkup(value) {
  return escapeHtml(value).replace(/`([^`]+)`/g, '<code>$1</code>');
}

function parseRoute() {
  const raw = location.hash.replace(/^#\/?/, '') || '';
  const [path, query = ''] = raw.split('?');
  const [page = 'home', id] = (path || 'home').split('/');
  return { page, id, params: new URLSearchParams(query) };
}

function highlightSolidity(code) {
  const pattern = /(\/\/[^\n]*|\/\*[\s\S]*?\*\/|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|\b(?:pragma|solidity|contract|library|interface|function|modifier|constructor|event|struct|enum|mapping|address|uint256?|int256?|bool|string|bytes\d*|memory|calldata|storage|external|public|internal|private|view|pure|payable|returns|return|require|revert|emit|new|if|else|unchecked|assembly|delegatecall|fallback|receive|true|false)\b|\b\d+(?:\.\d+)?\b)/g;
  let result = '';
  let last = 0;
  for (const match of code.matchAll(pattern)) {
    result += escapeHtml(code.slice(last, match.index));
    const token = match[0];
    let className = 'token-number';
    if (token.startsWith('//') || token.startsWith('/*')) className = 'token-comment';
    else if (token.startsWith('"') || token.startsWith("'")) className = 'token-string';
    else if (/^[a-zA-Z_]/.test(token)) className = 'token-keyword';
    result += `<span class="${className}">${escapeHtml(token)}</span>`;
    last = match.index + token.length;
  }
  result += escapeHtml(code.slice(last));
  return result;
}

function renderCode(code, keyLines = [], locked = false, questionId = '') {
  const question = questionId ? allQuestions().find((item) => item.id === questionId) : null;
  const draft = question ? questionDraft(question) : [];
  const result = question ? state.answerResults[question.id] : null;
  const selected = Array.isArray(draft) ? draft : [];
  return `<pre class="code-block${locked ? ' locked-code' : ''}${question?.type === 'spot-bug' ? ' selectable-code' : ''}"><code>${code.split('\n').map((line, index) => {
    const lineNumber = index + 1;
    const classes = [
      keyLines.includes(lineNumber) ? 'highlight' : '',
      selected.includes(lineNumber) ? 'marked' : '',
      result && question.bugLines.includes(lineNumber) ? 'bug-line' : ''
    ].filter(Boolean).join(' ');
    const number = question?.type === 'spot-bug'
      ? `<span class="line-number" data-action="toggle-bug-line" data-question="${escapeHtml(question.id)}" data-line="${lineNumber}" role="button" tabindex="${result ? '-1' : '0'}" aria-disabled="${Boolean(result)}" aria-label="标记第 ${lineNumber} 行">${lineNumber}</span>`
      : `<span class="line-number">${lineNumber}</span>`;
    return `<span class="code-line${classes ? ` ${classes}` : ''}">${number}<span class="line-code">${highlightSolidity(line) || ' '}</span></span>`;
  }).join('')}</code></pre>`;
}

function pageHeading(kicker, title, description, badge = '') {
  return `<div class="page-heading">
    <div><p class="eyebrow">${kicker}</p><h1>${title}</h1><p>${description}</p></div>
    ${badge ? `<span class="heading-badge">${badge}</span>` : ''}
  </div>`;
}

function ambientTemplate() {
  return `<div class="tech-background" aria-hidden="true"><div class="aurora aurora-one"></div><div class="aurora aurora-two"></div><div class="tech-grid"></div><canvas id="tech-particles"></canvas><div class="scanline"></div></div>`;
}

function initAmbient() {
  state.ambientCleanup?.();
  const canvas = document.querySelector('#tech-particles');
  if (!canvas) return;
  const context = canvas.getContext('2d');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let width = window.innerWidth;
  let height = window.innerHeight;
  let particles = [];
  let animationFrame = null;

  const resize = () => {
    width = window.innerWidth;
    height = window.innerHeight;
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = width * ratio;
    canvas.height = height * ratio;
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    const count = Math.min(64, Math.max(24, Math.floor(width / 22)));
    particles = Array.from({ length: count }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 0.22,
      vy: (Math.random() - 0.5) * 0.22,
      radius: Math.random() * 1.3 + 0.45
    }));
  };

  const draw = () => {
    context.clearRect(0, 0, width, height);
    for (let i = 0; i < particles.length; i += 1) {
      const particle = particles[i];
      if (!reducedMotion) {
        particle.x += particle.vx;
        particle.y += particle.vy;
        if (particle.x < 0 || particle.x > width) particle.vx *= -1;
        if (particle.y < 0 || particle.y > height) particle.vy *= -1;
      }
      context.beginPath();
      context.arc(particle.x, particle.y, particle.radius, 0, Math.PI * 2);
      context.fillStyle = 'rgba(157, 255, 184, 0.38)';
      context.fill();
      for (let j = i + 1; j < particles.length; j += 1) {
        const other = particles[j];
        const distance = Math.hypot(particle.x - other.x, particle.y - other.y);
        if (distance < 125) {
          context.beginPath();
          context.moveTo(particle.x, particle.y);
          context.lineTo(other.x, other.y);
          context.strokeStyle = `rgba(105, 214, 139, ${(1 - distance / 125) * 0.11})`;
          context.lineWidth = 0.6;
          context.stroke();
        }
      }
    }
    if (!reducedMotion) animationFrame = requestAnimationFrame(draw);
  };

  resize();
  draw();
  window.addEventListener('resize', resize);
  state.ambientCleanup = () => {
    if (animationFrame) cancelAnimationFrame(animationFrame);
    window.removeEventListener('resize', resize);
  };
}

function headerTemplate() {
  return `<header class="site-header">
    <a class="brand" href="#/" aria-label="智能合约道场首页">
      <span class="brand-mark" aria-hidden="true"><svg viewBox="0 0 32 32" fill="none"><path d="M16 3 28 10v12l-12 7L4 22V10L16 3Z" stroke="currentColor" stroke-width="1.5"/><path d="m10 12 6-3 6 3v8l-6 3-6-3v-8Z" stroke="currentColor" stroke-width="1.5"/><path d="m10 12 6 4 6-4M16 16v7" stroke="currentColor" stroke-width="1.5"/></svg></span>
      <span class="brand-text">智能合约道场<span class="brand-sub">SOLIDITY DOJO</span></span>
    </a>
    <button class="menu-toggle" type="button" aria-label="打开导航" aria-expanded="false"><span></span><span></span><span></span></button>
    <nav class="main-nav" aria-label="主导航">
      <a href="#/" data-nav="home">修行地图</a>
      <a href="#/practice" data-nav="practice">刷题中心</a>
      <a href="#/generator" data-nav="generator">定制套题</a>
      <a href="#/audit" data-nav="audit">审计训练</a>
      <a href="#/mistakes" data-nav="mistakes">错题本</a>
      <a href="#/profile" data-nav="profile">个人主页</a>
      <a href="#/space" data-nav="space">学习空间</a>
    </nav>
    <a class="header-cta" href="#/chapter/1">开始修行 <span aria-hidden="true">↗</span></a>
  </header>`;
}

function footerTemplate() {
  return `<footer class="site-footer"><div class="footer-inner">
    <a class="footer-brand" href="#/">智能合约道场 <span>//</span> SOLIDITY DOJO</a>
    <p>以代码为刃，以审计为眼。</p>
    <div class="footer-meta"><span>STUDYHACK 2026</span><span class="status-dot">LOCAL FIRST</span></div>
  </div></footer>`;
}

function renderMap() {
  const dashboard = getDashboard(state.bank, state.progress);
  const currentChapter = dashboard.chapterStats.find((item) => !item.completed)?.chapter.id || 8;
  const nodes = state.chapters.map((chapter) => {
    const position = mapPositions[chapter.id];
    const stats = dashboard.chapterStats.find((item) => item.chapter.id === chapter.id);
    const isCurrent = chapter.id === currentChapter;
    const isSelected = chapter.id === state.selectedChapter;
    const isBoss = chapter.id === 8;
    const status = stats.completed ? 'COMPLETED' : isSelected ? 'IN FOCUS' : isCurrent ? 'CURRENT' : stats.attempted ? 'LEARNING' : isBoss ? 'FINAL BOSS' : 'UNEXPLORED';
    return `<button class="map-node${stats.completed ? ' completed' : ''}${isCurrent ? ' current' : ''}${isSelected ? ' selected' : ''}${isBoss ? ' boss' : ''}" style="left:${position.x}%;top:${position.y}%" type="button" data-map-chapter="${chapter.id}" aria-pressed="${isSelected}" aria-label="查看第 ${chapter.id} 章 ${chapter.title} 的关卡挑战">
      <span class="node-number">0${chapter.id}</span>${icon(['castle', 'swamp', 'tower', 'vault', 'bridge', 'forest', 'volcano', 'chest'][chapter.id - 1])}
      <span class="node-label">${chapter.title.replace('Boss 关：', '')}<small>${status}${stats.attempted ? ` · ${stats.mastery}%` : ''}</small></span>
    </button>`;
  }).join('');

  const selectedChapter = state.chapters.find((chapter) => chapter.id === state.selectedChapter) || state.chapters[0];
  const selectedStats = dashboard.chapterStats.find((item) => item.chapter.id === selectedChapter.id);
  const challengeQuestions = state.bank.questions.filter((question) => question.chapter === selectedChapter.id).slice(0, 3);

  return `<div class="map-shell">
    <div class="map-topbar">
      <div class="map-title">WORLD MAP / 001 — THE SOLIDITY ISLES</div>
      <div class="map-legend"><span><i class="legend-dot current"></i>当前建议</span><span><i class="legend-dot"></i>已完成</span><span><i class="legend-dot locked"></i>未开始</span><span><i class="legend-dot boss"></i>Boss 关</span></div>
    </div>
    <div class="map-viewport">
      <div class="map-stage" data-map-stage>
      <div class="map-canvas">
        <svg class="map-art" viewBox="0 0 1000 500" preserveAspectRatio="none" aria-hidden="true">
          <defs>
            <pattern id="seaGrid" width="50" height="50" patternUnits="userSpaceOnUse"><path d="M50 0H0v50" fill="none" stroke="#173627" stroke-width="0.5" opacity="0.42"/></pattern>
            <radialGradient id="islandFill" cx="48%" cy="38%" r="70%"><stop offset="0" stop-color="#193b28"/><stop offset="0.62" stop-color="#10281b"/><stop offset="1" stop-color="#0a1911"/></radialGradient>
            <linearGradient id="islandEdge" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#83dda0" stop-opacity="0.55"/><stop offset="0.5" stop-color="#3c8758" stop-opacity="0.2"/><stop offset="1" stop-color="#89cfa0" stop-opacity="0.4"/></linearGradient>
            <filter id="pathGlow"><feGaussianBlur stdDeviation="3" result="blur"/><feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
            <filter id="islandGlow"><feGaussianBlur stdDeviation="12"/></filter>
          </defs>
          <rect width="1000" height="500" fill="#06130d"/>
          <rect width="1000" height="500" fill="url(#seaGrid)"/>
          <g fill="none" stroke="#173c29" stroke-width="0.7" opacity="0.45">
            <path d="M-20 110c80-35 130 25 220 0s150 25 240 0 150 25 240 0 150 25 240 0 150 25 240 0"/>
            <path d="M-20 135c80-35 130 25 220 0s150 25 240 0 150 25 240 0 150 25 240 0 150 25 240 0"/>
            <path d="M-20 390c80-35 130 25 220 0s150 25 240 0 150 25 240 0 150 25 240 0 150 25 240 0"/>
            <path d="M-20 415c80-35 130 25 220 0s150 25 240 0 150 25 240 0 150 25 240 0 150 25 240 0"/>
          </g>
          <ellipse cx="515" cy="330" rx="315" ry="115" fill="#020805" opacity="0.65" filter="url(#islandGlow)"/>
          <path d="M223 170C274 79 424 55 543 74c82 13 143 42 213 95 62 47 97 104 72 163-24 57-116 88-202 104-119 22-224 26-328-15-100-40-145-117-122-184 9-27 26-49 47-67Z" fill="#06110b" stroke="#28543a" stroke-width="1.2" transform="translate(0 18)"/>
          <path d="M223 170C274 79 424 55 543 74c82 13 143 42 213 95 62 47 97 104 72 163-24 57-116 88-202 104-119 22-224 26-328-15-100-40-145-117-122-184 9-27 26-49 47-67Z" fill="#2b6a41" opacity="0.12" filter="url(#islandGlow)"/>
          <path d="M223 170C274 79 424 55 543 74c82 13 143 42 213 95 62 47 97 104 72 163-24 57-116 88-202 104-119 22-224 26-328-15-100-40-145-117-122-184 9-27 26-49 47-67Z" fill="url(#islandFill)" stroke="url(#islandEdge)" stroke-width="1.5"/>
          <g fill="none" stroke="#376f4a" stroke-width="0.7" opacity="0.26">
            <path d="M264 187c50-69 174-98 270-87 98 11 159 45 208 91 48 45 62 87 43 126-20 41-90 65-156 78-99 20-189 20-273-12-78-30-112-87-97-138 7-23 20-42 35-58Z"/>
            <path d="M298 202c42-53 144-77 228-67 84 10 138 39 181 76 40 35 51 70 35 101-17 33-76 53-130 63-83 16-160 16-232-10-66-25-94-72-81-114 6-18 17-35 29-49Z"/>
          </g>
          <g fill="#1b3e29" stroke="#3d7450" stroke-width="0.6" opacity="0.55">
            <path d="m327 146 18-52 19 52h-12l18 33h-48l18-33h-13Z"/>
            <path d="m738 130 14-42 16 42h-10l14 27h-39l15-27h-10Z"/>
            <path d="m620 93 11-33 13 33h-8l11 21h-31l12-21h-8Z"/>
          </g>
          <path d="M170 350C230 360 230 290 310 275S420 390 460 340 530 180 580 215 650 330 700 285 780 130 800 175 720 80 650 90 560 140 490 125 330 170 390 125" fill="none" stroke="#74d88e" stroke-width="2" stroke-dasharray="3 10" stroke-linecap="round" opacity="0.52" filter="url(#pathGlow)"/>
          <g fill="#8ee5a6" opacity="0.75">
            <circle cx="170" cy="350" r="3"/><circle cx="310" cy="275" r="3"/><circle cx="460" cy="340" r="3"/><circle cx="580" cy="215" r="3"/><circle cx="700" cy="285" r="3"/><circle cx="800" cy="175" r="3"/><circle cx="650" cy="90" r="3"/><circle cx="390" cy="125" r="3"/>
          </g>
          <g fill="#466a54" font-size="8" letter-spacing="2">
            <text x="28" y="42">N 31° 14' 08"</text><text x="28" y="57">E 121° 28' 16"</text>
            <text x="842" y="456">SECTOR / 08</text><text x="842" y="470">DEPTH / UNKNOWN</text>
          </g>
          <g transform="translate(927 54)" stroke="#587b64" fill="none" opacity="0.7"><circle r="25" stroke-width="0.7"/><path d="M0-33V33M-33 0H33" stroke-width="0.5"/><path d="m0-22 5 22-5 22-5-22 5-22Z" fill="#284a34" stroke-width="0.5"/><text x="-3" y="-38" fill="#587b64" stroke="none" font-size="8">N</text></g>
        </svg>
        ${nodes}
      </div>
      </div>
    </div>
    <div class="map-footer"><span>提示：地图记录进度，但不设置门禁。选择任何地标即可开始学习。</span><span>8 CHAPTERS · 120 CHALLENGES</span></div>
    <div class="map-challenge">
      <div class="challenge-brief">
        <div class="challenge-topline"><span class="eyebrow">CURRENT QUEST</span><span class="mono">CH.0${selectedChapter.id} / ${selectedStats.attempted} OF ${selectedStats.total} PRACTICED</span></div>
        <h3>${selectedChapter.title}</h3>
        <p>${selectedChapter.description}</p>
        <div class="challenge-progress"><span class="progress-track"><span class="progress-fill" style="width:${selectedStats.mastery}%"></span></span><strong>${selectedStats.attempted ? `${selectedStats.mastery}%` : '—'}</strong></div>
        <div class="challenge-actions"><a class="btn btn-primary btn-small" href="#/chapter/${selectedChapter.id}">进入章节修行 ${icon('arrow')}</a><a class="btn btn-small" href="#/practice?chapter=${selectedChapter.id}">刷本章题目</a></div>
      </div>
      <div class="challenge-questions">
        <div class="challenge-question-head"><span>本章试炼预览</span><span class="mono">${selectedChapter.questionCount} QUESTIONS</span></div>
        ${challengeQuestions.map((question, index) => `<a class="challenge-question" href="#/practice?chapter=${selectedChapter.id}&question=${question.id}"><span class="mono">0${index + 1}</span><p>${inlineMarkup(question.question)}</p><span class="challenge-arrow">↗</span></a>`).join('')}
      </div>
    </div>
  </div>`;
}

function renderHome() {
  const chapterCards = state.chapters.map((chapter) => `<a class="chapter-card${chapter.id === 8 ? ' boss' : ''}" data-number="${chapter.id}" href="#/chapter/${chapter.id}">
    <div class="chapter-card-top"><span class="chapter-card-icon">${icon(['castle', 'swamp', 'tower', 'vault', 'bridge', 'forest', 'volcano', 'chest'][chapter.id - 1])}</span><span class="chapter-card-index">CH.0${chapter.id}</span></div>
    <h3>${chapter.title}</h3><p>${chapter.description}</p>
    <div class="chapter-card-meta"><span>${chapter.knowledgePoints.length} 个知识点</span><span>${chapter.questionCount} 题 ↗</span></div>
  </a>`).join('');

  return `<div class="page">
    <section class="hero">
      <div class="hero-copy">
        <p class="eyebrow">STUDYHACK 2026 / SOLIDITY LEARNING LAB</p>
        <h1>智能合约<span class="outline">道场</span></h1>
        <p class="hero-description">从第一行 Solidity，到第一次完整审计。沿着冒险岛的修行路线，把抽象概念、代码与漏洞连成一套真正用得上的能力。</p>
        <div class="hero-actions"><a class="btn btn-primary" href="#/chapter/1">开启第一关 ${icon('arrow')}</a><a class="btn" href="#/practice">随机练一组</a></div>
        <div class="hero-proof"><span>无需登录</span><span>中文讲解</span><span>本地保存进度</span></div>
      </div>
      <div class="hero-console">
        <div class="terminal-window">
          <div class="terminal-bar"><i class="terminal-dot"></i><i class="terminal-dot"></i><i class="terminal-dot"></i><span class="terminal-title">dojo@student: ~</span></div>
          <div class="terminal-body">
            <div class="terminal-command"><span>➜</span> ~ start --path solidity</div>
            <h2 class="terminal-heading">你的审计之眼，从这里开始。<span class="cursor"></span></h2>
            <div class="terminal-route">
              <div class="route-step"><span class="num">01</span><strong>读懂概念与代码</strong><span class="step-status">LEARN</span></div>
              <div class="route-step"><span class="num">02</span><strong>刷题定位薄弱点</strong><span class="step-status">PRACTICE</span></div>
              <div class="route-step"><span class="num">03</span><strong>在完整合约中找漏洞</strong><span class="step-status">AUDIT</span></div>
            </div>
            <div class="terminal-divider"></div>
            <div class="terminal-stats"><div class="terminal-stat"><strong>08</strong><span>CHAPTERS</span></div><div class="terminal-stat"><strong>120</strong><span>QUESTIONS</span></div><div class="terminal-stat"><strong>04</strong><span>FORMATS</span></div></div>
          </div>
        </div>
      </div>
    </section>

    ${renderLearningRecommendations()}

    <section class="stats-strip" aria-label="课程统计">
      <div class="strip-stat"><strong>8 <em>章</em></strong><span>循序渐进的修行路线</span></div>
      <div class="strip-stat"><strong>120 <em>题</em></strong><span>覆盖教材核心知识点</span></div>
      <div class="strip-stat"><strong>4 <em>种</em></strong><span>选择、判断、填空、找漏洞</span></div>
      <div class="strip-stat"><strong>2 <em>阶</em></strong><span>初级与进阶审计训练</span></div>
    </section>

    <section class="map-section" id="map">
      <div class="section-head"><div><p class="eyebrow">THE LEARNING PATH</p><h2>闯关与修行地图</h2><p>移动指针探索立体岛屿，点击地标切换当前试炼。没有锁关，只有尚未探索的领域。</p></div><span class="section-kicker">MAP / 001</span></div>
      ${renderMap()}
    </section>

    <section>
      <div class="section-head"><div><p class="eyebrow">CHAPTER DIRECTORY</p><h2>章节目录</h2><p>按自己的节奏修行，也可以直接跳到最想补强的章节。</p></div><a class="text-link" href="#/practice">前往刷题中心 ${icon('arrow')}</a></div>
      <div class="chapter-grid">${chapterCards}</div>
    </section>
  </div>`;
}

function renderChapterSidebar(activeId) {
  return `<aside class="chapter-sidebar" aria-label="章节目录"><div class="sidebar-label">CHAPTER DIRECTORY</div>${state.chapters.map((chapter) => `<a class="chapter-nav-item${chapter.id === activeId ? ' active' : ''}" href="#/chapter/${chapter.id}"><span class="nav-num">0${chapter.id}</span><span class="nav-title">${chapter.title}</span></a>`).join('')}</aside>`;
}

function knowledgePointId(question) {
  return question?.knowledgePoint?.split(' ')[0] || '';
}

function questionStatus(question) {
  const record = state.progress?.questions?.[question.id];
  if (!record?.attempts) return { label: '未作答', icon: '·', className: '', title: '尚未作答' };
  if (record.lastCorrect) return record.recovered
    ? { label: '曾答错，已纠正', icon: '✓', className: 'correct recovered', title: '曾答错，重做答对后已掌握' }
    : { label: '回答正确', icon: '✓', className: 'correct', title: '最近一次回答正确' };
  return { label: '回答错误', icon: '×', className: 'wrong', title: `已答错 ${record.wrongAttempts || 1} 次，待巩固` };
}

function renderLearningRecommendations() {
  const recommendations = getRecommendations(state.bank, state.progress, 3);
  return `<section class="learning-next"><div class="section-head"><div><p class="eyebrow">YOUR NEXT STEP</p><h2>下一步学什么</h2><p>根据本地练习记录推荐，不锁关；你也可以随时自由选择。</p></div><span class="heading-badge">LOCAL DIAGNOSIS</span></div><div class="recommendation-grid">${recommendations.map((item, index) => `<article class="recommendation-card"><div class="recommendation-top"><span class="mono">0${index + 1} / CH.0${item.chapterId}</span><span class="tag${item.wrongCount ? ' amber' : item.learned ? ' green' : ''}">${item.wrongCount ? '优先复习' : item.learned ? '巩固' : '新知'}</span></div><h3>${escapeHtml(item.point.name)}</h3><p>${escapeHtml(item.reason)}</p><div class="recommendation-foot"><span>${item.stats.attempted ? `掌握度 ${item.stats.mastery}%` : '尚未练习'}</span><a href="#/chapter/${item.chapterId}?point=${encodeURIComponent(item.point.id)}">学这一点 ${icon('arrow')}</a></div></article>`).join('')}</div></section>`;
}

function renderMicroLesson(chapter, point) {
  const lesson = microLessons[point.id];
  if (!lesson) return '';
  const learned = Boolean(state.progress?.learnedKnowledgePoints?.[point.id]?.learnedAt);
  const pointQuestions = state.bank.questions.filter((question) => knowledgePointId(question) === point.id);
  const stats = knowledgePointProgress(point.id, state.progress, state.bank);
  const practice = pointQuestions.find((question) => !state.progress.questions[question.id]?.lastCorrect) || pointQuestions[0];
  const active = state.knowledgePlayers[chapter.id] === point.id;
  return `<section class="panel micro-lesson-panel" id="point-${escapeHtml(point.id)}"><div class="panel-heading"><div><h2>边学边做</h2><p class="browser-subtitle">一次只学一个知识点，读完马上用对应题目检验。</p></div><span class="tag${learned ? ' green' : ''}">${learned ? '✓ 已学习' : 'GUIDED LEARNING'}</span></div><div class="knowledge-picker" role="tablist" aria-label="本章知识点">${chapter.knowledgePoints.map((item, index) => {
    const pointLearned = state.progress?.learnedKnowledgePoints?.[item.id];
    const pointStats = knowledgePointProgress(item.id, state.progress, state.bank);
    return `<button class="knowledge-pick${active ? ' active' : ''}" role="tab" aria-selected="${active}" data-knowledge-point="${escapeHtml(item.id)}" data-knowledge-chapter="${chapter.id}"><span class="mono">0${index + 1}</span><span>${escapeHtml(item.name)}</span><small>${pointLearned ? '✓ 已学' : pointStats.attempted ? `${pointStats.mastery}%` : '未学'}</small></button>`;
  }).join('')}</div><div class="micro-lesson"><div class="micro-lesson-title"><div><p class="eyebrow">MICRO LESSON / ${escapeHtml(point.id.toUpperCase())}</p><h3>${escapeHtml(point.name)}</h3><p class="micro-summary">${escapeHtml(lesson.summary)}</p></div><button class="btn btn-small${learned ? '' : ' btn-primary'}" data-action="mark-learned" data-point="${escapeHtml(point.id)}" data-chapter="${chapter.id}" ${learned ? 'disabled' : ''}>${learned ? '✓ 已学会' : '标记为已学会'}</button></div><div class="micro-explanation">${lesson.explanation.map((paragraph) => `<p>${escapeHtml(paragraph)}</p>`).join('')}</div><div class="micro-why"><strong>为什么值得学</strong><p>${escapeHtml(lesson.why)}</p></div><div class="panel code-panel"><div class="code-header"><span class="code-file">MicroExample.sol</span><span class="code-lang">MINIMAL EXAMPLE</span></div>${renderCode(lesson.code, lesson.keyLines)}</div><div class="micro-pitfalls"><h4>常见误区</h4>${lesson.pitfalls.map((pitfall) => `<div><span class="pitfall-mark">×</span><p><strong>${escapeHtml(pitfall.mistake)}</strong><span>${escapeHtml(pitfall.fix)}</span></p></div>`).join('')}</div><div class="micro-check"><div><span class="tag green">5 秒自测</span><p>${escapeHtml(lesson.reviewQuestion.prompt)}</p></div><button class="btn btn-small" data-action="reveal-self-test" data-point="${escapeHtml(point.id)}">查看答案</button></div>${state.revealedSelfTests?.[point.id] ? `<div class="self-test-answer"><strong>答案：</strong>${escapeHtml(lesson.reviewQuestion.answer)}<p>${escapeHtml(lesson.reviewQuestion.explanation)}</p></div>` : ''}<div class="micro-practice-cta"><div><span class="eyebrow">LEARN → PRACTICE</span><h4>现在练一题</h4><p>${escapeHtml(practice.question)}</p></div><button class="btn btn-primary" data-knowledge-practice="${escapeHtml(practice.id)}" data-knowledge-chapter="${chapter.id}">开始即时练习 ${icon('arrow')}</button></div></div></section>`;
}

function renderChapter(chapterId) {
  const chapter = state.chapters.find((item) => item.id === Number(chapterId));
  if (!chapter) return renderNotFound('没有找到这一章', '请从修行地图重新选择一个章节。');
  const lesson = chapterLessons[chapter.id];
  const questions = state.bank.questions.filter((question) => question.chapter === chapter.id);
  const requestedPoint = state.route.params.get('point');
  if (chapter.knowledgePoints.some((point) => point.id === requestedPoint)) state.knowledgePlayers[chapter.id] = requestedPoint;
  const activePoint = chapter.knowledgePoints.find((point) => point.id === state.knowledgePlayers[chapter.id]) || chapter.knowledgePoints[0];
  state.knowledgePlayers[chapter.id] = activePoint.id;

  return `<div class="page">
    <div class="chapter-layout">
      ${renderChapterSidebar(chapter.id)}
      <article class="lesson-content">
        <header class="lesson-hero" data-chapter="0${chapter.id}">
          <div class="lesson-meta"><span>CHAPTER 0${chapter.id}</span><span>${chapter.landmark}</span><span>${questions.length} 道随堂题</span></div>
          <h1>${chapter.title}</h1><p>${chapter.description}</p>
        </header>
        <div class="lesson-grid">
          <section class="panel"><div class="panel-heading"><h2>心法讲解</h2><span class="mono">CONCEPT</span></div><div class="panel-body"><p class="concept-text">${lesson.concept}</p><div class="analogy"><div class="analogy-label">生活类比 / ANALOGY</div><p>${lesson.analogy}</p></div></div></section>
          <section class="panel"><div class="panel-heading"><h2>本章目标</h2><span class="mono">OBJECTIVES</span></div><div class="panel-body"><ul class="objective-list">${lesson.objectives.map((objective) => `<li>${objective}</li>`).join('')}</ul><div class="summary-divider"></div><p class="summary-note">完成概念、代码与随堂题的修行后，本章掌握度将同步到地图和个人主页。</p></div></section>
        </div>
        <section class="panel code-panel"><div class="code-header"><span class="code-file">Chapter0${chapter.id}.sol</span><span class="code-lang">SOLIDITY 0.8.x · KEY LINES HIGHLIGHTED</span></div>${renderCode(lesson.code, lesson.keyLines)}</section>
        ${renderMicroLesson(chapter, activePoint)}
        <section class="chapter-practice"><div class="panel-heading"><div><h2>随堂试炼</h2><p class="browser-subtitle">✓ 正确 · × 待巩固 · ↻ 曾答错但已纠正；状态会自动保存。</p></div><a class="text-link" href="#/practice?chapter=${chapter.id}">进入刷题中心 ${icon('arrow')}</a></div>
          <div class="chapter-question-tabs">${questions.map((item, index) => {
            const status = questionStatus(item);
            return `<button class="tag question-status-tag${status.className ? ` ${status.className}` : ''}${item.id === state.chapterPlayers[chapter.id] ? ' green' : ''}" data-chapter-question="${item.id}" data-chapter="${chapter.id}" title="${status.title}" aria-label="第 ${index + 1} 题：${status.label}"><span class="mono">${String(index + 1).padStart(2, '0')}</span><span class="question-status-icon">${status.icon}</span>${status.className.includes('recovered') ? '<span class="recovered-mark" title="曾答错，已纠正">↻</span>' : ''}</button>`;
          }).join('')}</div>
          ${renderQuestionCard(questions.find((item) => item.id === state.chapterPlayers[chapter.id]) || questions[0], 'chapter')}
        </section>
        <div class="lesson-next">${chapter.id < 8 ? `<a class="btn" href="#/chapter/${chapter.id + 1}">下一章：${state.chapters[chapter.id].title} ${icon('arrow')}</a>` : '<a class="btn btn-primary" href="#/audit">进入审计训练 ' + icon('arrow') + '</a>'}</div>
      </article>
    </div>
  </div>`;
}

function progressIdentity() {
  if (!state.progress?.identity) state.progress = ensureIdentity(loadProgress());
  const dashboard = getDashboard(state.bank, state.progress);
  return {
    ...state.progress.identity,
    completedChapters: dashboard.completedChapters,
    mastery: dashboard.totalMastery,
    streak: dashboard.streak
  };
}

function allQuestions() {
  return [...(state.bank?.questions || []), ...state.generatedSet];
}

function filteredQuestions() {
  const { chapter, type, difficulty } = state.practice;
  return state.bank.questions.filter((question) =>
    (chapter === 'all' || question.chapter === Number(chapter)) &&
    (type === 'all' || question.type === type) &&
    (difficulty === 'all' || question.difficulty === difficulty)
  );
}

function applyPracticeParams() {
  const params = state.route.params;
  state.practice.chapter = params.get('chapter') || 'all';
  state.practice.type = params.get('type') || 'all';
  state.practice.difficulty = params.get('difficulty') || 'all';
  state.practice.page = 1;
  if (params.get('question')) state.practice.questionId = params.get('question');
}

function paginationItems(current, total) {
  if (total <= 7) return Array.from({ length: total }, (_, index) => index + 1);
  const pages = [1];
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);
  if (start > 2) pages.push('ellipsis-start');
  for (let page = start; page <= end; page += 1) pages.push(page);
  if (end < total - 1) pages.push('ellipsis-end');
  pages.push(total);
  return pages;
}

function renderQuestionBrowser(pool) {
  const totalPages = Math.max(1, Math.ceil(pool.length / state.practice.pageSize));
  state.practice.page = Math.min(state.practice.page, totalPages);
  const start = (state.practice.page - 1) * state.practice.pageSize;
  const pageQuestions = pool.slice(start, start + state.practice.pageSize);
  return `<section class="panel question-browser">
    <div class="panel-heading"><div><h2>题目列表</h2><p class="browser-subtitle">点击任意题目，在上方查看预览。</p></div><span class="mono">PAGE ${state.practice.page} / ${totalPages}</span></div>
    <div class="question-table">
      ${pageQuestions.length ? pageQuestions.map((question, index) => `<button class="question-row${question.id === state.practice.questionId ? ' active' : ''}" type="button" data-preview-question="${question.id}">
        <span class="question-row-index mono">${String(start + index + 1).padStart(2, '0')}</span>
        <span class="question-row-main"><strong>${inlineMarkup(question.question)}</strong><small>${question.id} · ${question.knowledgePoint}</small></span>
        <span class="tag">${question.type === 'choice' ? '选择' : question.type === 'judgment' ? '判断' : question.type === 'fill' ? '填空' : '找漏洞'}</span>
        <span class="question-row-difficulty">${question.difficulty}</span>
        <span class="question-row-action">预览 ↗</span>
      </button>`).join('') : '<div class="browser-empty">当前筛选下没有题目。</div>'}
    </div>
    <div class="pagination-bar"><span class="muted">共 ${pool.length} 题 · 每页 ${state.practice.pageSize} 题</span><div class="pagination" aria-label="题目分页">
      <button class="page-btn" data-page="${state.practice.page - 1}" ${state.practice.page === 1 ? 'disabled' : ''} aria-label="上一页">←</button>
      ${paginationItems(state.practice.page, totalPages).map((page) => typeof page === 'number' ? `<button class="page-btn${page === state.practice.page ? ' active' : ''}" data-page="${page}" aria-label="第 ${page} 页" ${page === state.practice.page ? 'aria-current="page"' : ''}>${page}</button>` : '<span class="page-ellipsis">…</span>').join('')}
      <button class="page-btn" data-page="${state.practice.page + 1}" ${state.practice.page === totalPages ? 'disabled' : ''} aria-label="下一页">→</button>
    </div></div>
  </section>`;
}

const QUESTION_TYPE_LABELS = { choice: '选择题', judgment: '判断题', fill: '代码填空', 'spot-bug': '找漏洞' };

function questionDraft(question) {
  if (!Object.prototype.hasOwnProperty.call(state.answerDrafts, question.id)) {
    state.answerDrafts[question.id] = question.type === 'spot-bug' ? [] : question.type === 'fill' ? '' : null;
  }
  return state.answerDrafts[question.id];
}

const MISTAKE_REASONS = {
  concept: '概念没理解',
  code: '代码记混了',
  misread: '题目看漏条件',
  confused: '和别的知识点混淆'
};

function renderQuestionHints(question) {
  const lesson = microLessons[knowledgePointId(question)];
  const level = state.hintLevels[question.id] || 0;
  const fallbackDirection = question.type === 'spot-bug' ? '先找状态写入与外部调用的先后顺序，再检查是否缺少条件校验。' : '先判断题目考的是定义、执行顺序还是代码行为，再逐项排除。';
  const direction = lesson?.hints?.direction || fallbackDirection;
  const key = lesson?.hints?.key || `回到“${question.knowledgePoint}”的核心规则，注意题目中的触发条件。`;
  const labels = ['给一点方向', '再看关键提示', '查看完整解析'];
  return `<div class="hint-box"><div class="hint-head"><span>卡住了？提示会逐层给出</span><span class="mono">${level} / 3</span></div>${level >= 1 ? `<div class="hint-step"><span>01 方向</span><p>${escapeHtml(direction)}</p></div>` : ''}${level >= 2 ? `<div class="hint-step"><span>02 关键</span><p>${escapeHtml(key)}</p></div>` : ''}${level >= 3 ? `<div class="hint-step full"><span>03 解析</span><p>${inlineMarkup(question.explanation)}</p></div>` : ''}<button class="btn btn-small" data-action="show-hint" data-question="${escapeHtml(question.id)}" data-next-stage="${Math.min(3, level + 1)}" ${level >= 3 ? 'disabled' : ''}>${level >= 3 ? '已展开全部提示' : labels[level]}</button><small>使用提示也会记录，方便日后安排复习。</small></div>`;
}

function renderMistakeReason(question) {
  const reason = state.progress?.wrong?.[question.id]?.reason || '';
  return `<label class="mistake-reason"><span>这次为什么答错？<small>用于对症复习，可稍后修改</small></span><select data-mistake-reason="${escapeHtml(question.id)}"><option value="">选择错因（可选）</option>${Object.entries(MISTAKE_REASONS).map(([value, label]) => `<option value="${value}"${reason === value ? ' selected' : ''}>${label}</option>`).join('')}</select></label>`;
}

function renderQuestionCard(question, context = 'practice') {
  if (!question) {
    return `<section class="panel question-card"><div class="empty-state"><div class="empty-icon">${icon('filter')}</div><h2>没有符合条件的题目</h2><p>试着放宽筛选条件，再随机抽取一组练习。</p><button class="btn btn-small" data-action="reset-filters">重置筛选</button></div></section>`;
  }
  const draft = questionDraft(question);
  const result = state.answerResults[question.id];
  const prior = state.progress?.questions?.[question.id];
  const selectedLines = Array.isArray(draft) ? draft : [];
  const options = question.options?.length ? `<div class="options-list">${question.options.map((option, index) => {
    const isSelected = draft === index;
    const isCorrect = result && (question.type === 'judgment' ? index === (question.answer ? 0 : 1) : option === question.answer);
    const isWrong = result && isSelected && !isCorrect;
    return `<button class="option-item${isSelected ? ' selected' : ''}${isCorrect ? ' correct' : ''}${isWrong ? ' wrong' : ''}" type="button" data-action="select-option" data-question="${question.id}" data-option="${index}" ${result ? 'disabled' : ''}><span class="option-letter">${String.fromCharCode(65 + index)}</span><span>${escapeHtml(option)}</span><span class="option-state">${isCorrect ? '✓' : isWrong ? '×' : ''}</span></button>`;
  }).join('')}</div>` : '';
  return `<section class="panel question-card" id="question-${escapeHtml(question.id)}">
    <div class="question-card-head"><div class="question-tags"><span class="tag green">第 ${question.chapter} 章</span><span class="tag">${QUESTION_TYPE_LABELS[question.type]}</span><span class="tag">${question.difficulty}</span>${question.aiGenerated ? '<span class="tag amber">AI 生成 · 未验证</span>' : ''}</div><span class="question-id">${escapeHtml(question.id)}</span></div>
    <div class="question-body"><h2>${inlineMarkup(question.question)}</h2><div class="question-knowledge">${escapeHtml(question.knowledgePoint)}${prior ? ` · 已练习 ${prior.attempts} 次` : ''}${prior?.everWrong && prior?.recovered ? ' · ↻ 曾答错，已纠正' : ''}${prior?.hintsUsed ? ` · 使用过 ${prior.hintsUsed} 级提示` : ''}</div>
      ${question.code ? `<div class="panel code-panel question-code${question.type === 'spot-bug' ? ' selectable-code' : ''}" style="margin-bottom:22px"><div class="code-header"><span class="code-file">Snippet.sol</span><span class="code-lang">${question.type === 'spot-bug' ? 'CLICK TO MARK BUG LINES' : 'READ ONLY'}</span></div>${renderCode(question.code, [], question.type === 'spot-bug', question.id)}</div>` : ''}
      ${options}
      ${question.type === 'fill' ? `<label class="field answer-field"><span>填写答案</span><input type="text" data-answer-input="${escapeHtml(question.id)}" value="${escapeHtml(draft)}" placeholder="在这里输入答案" autocomplete="off" ${result ? 'disabled' : ''}></label>` : ''}
      ${question.type === 'spot-bug' ? `<div class="line-selection"><span>已标记 ${selectedLines.length} 行</span><div>${selectedLines.length ? selectedLines.map((line) => `<button class="tag green" type="button" data-action="toggle-bug-line" data-question="${question.id}" data-line="${line}" ${result ? 'disabled' : ''}>第 ${line} 行 ×</button>`).join('') : '<span class="muted">点击上方代码行号选择漏洞位置</span>'}</div></div>` : ''}
      ${result ? `<div class="answer-feedback ${result.correct ? 'success' : 'error'}"><div class="feedback-title">${result.correct ? icon('check') + ' 回答正确' : icon('refresh') + ' 再想一想'}</div><p><strong>正确答案：</strong>${escapeHtml(String(result.expected))}</p><p>${inlineMarkup(question.explanation)}</p>${!result.correct ? renderMistakeReason(question) : ''}<button class="btn btn-small" data-action="next-question" data-context="${context}">${context === 'chapter' ? '下一道随堂题' : '继续练习'} ${icon('arrow')}</button></div>` : `${renderQuestionHints(question)}<div class="question-actions"><span class="muted">${question.type === 'spot-bug' ? '选择所有你认为存在问题的代码行' : '提交后将显示解析并记录学习进度'}</span><button class="btn btn-primary" data-action="submit-answer" data-question="${question.id}" data-context="${context}" ${question.type === 'spot-bug' && !selectedLines.length ? 'disabled' : ''}>提交答案 ${icon('arrow')}</button></div>`}
    </div>
  </section>`;
}

function startPracticeSession(pool = filteredQuestions()) {
  state.answerResults = {};
  const shuffled = [...pool].sort(() => Math.random() - 0.5);
  state.practiceSession = {
    id: `session-${Date.now()}`,
    questionIds: shuffled.slice(0, Math.min(10, shuffled.length)).map((question) => question.id),
    startedAt: Date.now(),
    answers: []
  };
  state.practiceReport = null;
  state.practice.questionId = state.practiceSession.questionIds[0] || null;
}

function submitCurrentAnswer(questionId, context) {
  const question = allQuestions().find((item) => item.id === questionId);
  if (!question || state.answerResults[question.id]) return;
  const draft = questionDraft(question);
  if (question.type === 'fill' && !String(draft).trim()) return;
  if (question.type === 'spot-bug' && !draft.length) return;
  if ((question.type === 'choice' || question.type === 'judgment') && draft === null) return;
  const result = evaluateAnswer(question, draft);
  state.answerResults[question.id] = result;
  state.progress = recordAnswer(question, draft, result.correct, 0, state.bank);
  if (context === 'practice' && state.practiceSession?.questionIds.includes(question.id)) {
    state.practiceSession.answers.push({ questionId: question.id, correct: result.correct });
  }
  if (context === 'generator') {
    state.generatorAnswers.push({ questionId: question.id, correct: result.correct });
  }
}

function finishPracticeSession() {
  const session = state.practiceSession;
  if (!session) return;
  const correct = session.answers.filter((answer) => answer.correct).length;
  const report = {
    id: session.id,
    completedAt: new Date().toISOString(),
    total: session.questionIds.length,
    correct,
    accuracy: session.questionIds.length ? Math.round(correct / session.questionIds.length * 100) : 0,
    durationSeconds: Math.round((Date.now() - session.startedAt) / 1000),
    questionIds: session.questionIds
  };
  state.practiceReport = report;
  state.progress = recordSession(report);
}

function goToNextQuestion(context) {
  if (context === 'chapter') {
    const chapterId = Number(state.route.id);
    const questions = state.bank.questions.filter((question) => question.chapter === chapterId);
    const currentIndex = questions.findIndex((question) => question.id === state.chapterPlayers[chapterId]);
    const next = questions[(currentIndex + 1) % questions.length];
    state.chapterPlayers[chapterId] = next.id;
    render();
    document.querySelector('.chapter-practice')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    return;
  }
  if (context === 'mistakes') {
    if (state.mistakeQuestionId) delete state.answerResults[state.mistakeQuestionId];
    const questions = getWrongQuestions({ ...state.bank, questions: allQuestions() }, state.progress, state.mistakeChapter);
    const currentIndex = questions.findIndex((question) => question.id === state.mistakeQuestionId);
    const next = questions[(currentIndex + 1) % questions.length];
    state.mistakeQuestionId = next?.id || null;
    state.mistakePage = 1;
    render();
    document.querySelector('.mistake-layout')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    return;
  }
  if (context === 'generator') {
    if (state.generatorIndex >= state.generatedSet.length - 1) {
      const correct = state.generatorAnswers.filter((answer) => answer.correct).length;
      const total = state.generatedSet.length;
      state.generatorReport = {
        id: `generated-${Date.now()}`,
        completedAt: new Date().toISOString(),
        mode: 'ai-generated',
        total,
        correct,
        accuracy: total ? Math.round(correct / total * 100) : 0,
        durationSeconds: 0,
        questionIds: state.generatedSet.map((question) => question.id)
      };
      state.progress = recordSession(state.generatorReport);
      render();
      document.querySelector('.generator-workspace')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else {
      state.generatorIndex += 1;
      render();
      document.querySelector('.generator-workspace')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    return;
  }
  if (state.practiceSession && state.practiceSession.answers.length >= state.practiceSession.questionIds.length) {
    finishPracticeSession();
    updatePracticeWorkspace();
    return;
  }
  const session = state.practiceSession;
  const remaining = session?.questionIds
    .map((id) => allQuestions().find((question) => question.id === id))
    .filter((question) => question && !state.answerResults[question.id]) || [];
  state.practice.questionId = remaining[0]?.id || null;
  updatePracticeWorkspace();
  document.querySelector('.question-card')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function renderPracticeReport() {
  const report = state.practiceReport;
  if (!report) return '';
  return `<section class="panel practice-report"><div class="report-mark">${icon('trophy')}</div><p class="eyebrow">SESSION COMPLETE</p><h2>本轮修行完成</h2><p>${formatDuration(report.durationSeconds)}内完成 ${report.total} 道题，答对 ${report.correct} 道。</p><div class="report-metrics"><div><strong>${report.accuracy}%</strong><span>正确率</span></div><div><strong>${report.correct}/${report.total}</strong><span>答对题数</span></div><div><strong>${formatDuration(report.durationSeconds)}</strong><span>练习用时</span></div></div><div class="question-actions"><a class="btn" href="#/mistakes">查看错题本</a><button class="btn btn-primary" data-action="new-session">再练一组 ${icon('refresh')}</button></div></section>`;
}

function renderPractice() {
  const pool = filteredQuestions();
  if (!state.practiceSession) startPracticeSession(pool);
  if (state.route.params.get('question')) {
    const requested = pool.find((question) => question.id === state.route.params.get('question'));
    if (requested) {
      state.practice.questionId = requested.id;
      if (!state.practiceSession.questionIds.includes(requested.id)) state.practiceSession.questionIds.push(requested.id);
    }
  }
  if (!pool.some((question) => question.id === state.practice.questionId)) {
    state.practice.questionId = pool[0]?.id || null;
    if (pool[0] && !state.practiceSession.questionIds.includes(pool[0].id)) state.practiceSession.questionIds.unshift(pool[0].id);
  }
  const question = pool.find((item) => item.id === state.practice.questionId);
  const types = [...new Set(state.bank.questions.map((item) => item.type))];
  const sessionProgress = state.practiceSession.answers.length;
  const sessionTotal = state.practiceSession.questionIds.length;

  return `<div class="page">
    ${pageHeading('PRACTICE CENTER', '刷题中心', '每组最多 10 题，按章节、题型和难度自由组题。提交后立即查看解析，错题会自动收录。', `${sessionProgress} / ${sessionTotal} SESSION`)}
    <section class="panel filter-panel"><div class="filter-grid">
      <div class="field"><label for="chapter-filter">章节</label><select id="chapter-filter" data-filter="chapter"><option value="all">全部章节</option>${state.chapters.map((chapter) => `<option value="${chapter.id}"${String(chapter.id) === state.practice.chapter ? ' selected' : ''}>第 ${chapter.id} 章 · ${chapter.title}</option>`).join('')}</select></div>
      <div class="field"><label for="type-filter">题型</label><select id="type-filter" data-filter="type"><option value="all">全部题型</option>${types.map((type) => `<option value="${type}"${type === state.practice.type ? ' selected' : ''}>${QUESTION_TYPE_LABELS[type]}</option>`).join('')}</select></div>
      <div class="field"><label for="difficulty-filter">难度</label><select id="difficulty-filter" data-filter="difficulty"><option value="all">全部难度</option>${['初级', '中级', '高级'].map((difficulty) => `<option${difficulty === state.practice.difficulty ? ' selected' : ''}>${difficulty}</option>`).join('')}</select></div>
      <button class="btn btn-primary" data-action="randomize">${icon('refresh')} 随机抽一题</button>
    </div></section>
    <div class="practice-layout"><div id="practice-workspace">${state.practiceReport ? renderPracticeReport() : renderQuestionCard(question)}</div>
      <aside class="panel bank-summary"><h3>本轮练习</h3><div class="summary-total"><strong>${sessionProgress}<span> / ${sessionTotal}</span></strong><span>道已提交</span></div>
        <div class="summary-list"><div class="summary-row"><span>当前题型</span><span>${question ? QUESTION_TYPE_LABELS[question.type] : '—'}</span></div><div class="summary-row"><span>题库总量</span><span>${state.bank.questions.length}</span></div><div class="summary-row"><span>错题待巩固</span><span>${Object.keys(state.progress?.wrong || {}).length}</span></div></div>
        <div class="summary-divider"></div><p class="summary-note">每组最多 10 题。完成后生成本轮报告；所有记录只保存在当前浏览器。</p>
      </aside>
    </div>
    <div style="margin-top:24px">${renderQuestionBrowser(pool)}</div>
  </div>`;
}

function learningDiagnosisSummary() {
  const selectedChapters = state.generatorSelection.chapterIds;
  const scopedBank = { ...state.bank, chapters: state.bank.chapters.filter((chapter) => selectedChapters.includes(chapter.id)) };
  const recommendations = getRecommendations(scopedBank, state.progress, 3).map((item) => ({
    knowledgePoint: item.point.name,
    attempted: item.stats.attempted,
    mastery: item.stats.mastery,
    wrongCount: item.wrongCount,
    reason: item.reason
  }));
  const reasonCounts = {};
  Object.values(state.progress.wrong).forEach((wrong) => {
    if (selectedChapters.includes(wrong.chapter) && wrong.reason) reasonCounts[wrong.reason] = (reasonCounts[wrong.reason] || 0) + 1;
  });
  return {
    scope: `第 ${selectedChapters.join('、')} 章`,
    recommendations,
    mistakeReasons: reasonCounts,
    recentSessions: state.progress.sessions.slice(0, 5).map((session) => ({ accuracy: session.accuracy, total: session.total, durationSeconds: session.durationSeconds })),
    note: '只包含匿名学习统计，不包含真实身份。'
  };
}

function renderLearningDiagnosis() {
  const summary = learningDiagnosisSummary();
  return `<section class="panel diagnosis-panel"><div class="panel-heading"><div><h2>学情分析</h2><p class="browser-subtitle">根据当前出题范围自动诊断；不连接 API 也能使用。</p></div><span class="tag green">LOCAL FIRST</span></div><div class="panel-body"><div class="diagnosis-local"><strong>优先补救</strong>${summary.recommendations.length ? `<ol>${summary.recommendations.map((item) => `<li><span>${escapeHtml(item.knowledgePoint)}</span><small>${item.attempted ? `掌握度 ${item.mastery}%` : '尚未练习'}${item.wrongCount ? ` · ${item.wrongCount} 道错题` : ''}</small></li>`).join('')}</ol>` : '<p>请先选择至少一个章节。</p>'}</div><div class="diagnosis-actions"><button class="btn btn-primary btn-small" data-action="analyze-learning" ${state.diagnosisBusy ? 'disabled' : ''}>${state.diagnosisBusy ? 'AI 正在分析…' : 'API 深度分析'}</button><span class="muted">仅发送上述匿名统计；点击后才会请求 API。</span></div>${state.diagnosisError ? `<div class="form-error" role="alert">${escapeHtml(state.diagnosisError)}</div>` : ''}${state.diagnosisAnalysis ? `<div class="diagnosis-result"><strong>AI 学习建议</strong><p>${escapeHtml(state.diagnosisAnalysis).replace(/\n/g, '<br>')}</p><small>AI 分析仅供参考，请结合微课与教材核对。</small></div>` : ''}</div></section>`;
}

function renderGenerator() {
  const settings = state.generatorSettings || { apiKey: '', endpoint: 'https://api.openai.com/v1/chat/completions', model: '' };
  const selection = state.generatorSelection;
  const checked = (list, value) => list.includes(value) ? ' checked' : '';
  const currentQuestion = state.generatedSet[state.generatorIndex];
  return `<div class="page">
    ${pageHeading('CUSTOM QUESTION LAB', '定制套题', '使用自己的 API Key，按章节、题型、难度与数量生成练习。密钥仅保存在当前浏览器，生成的题目统一标记为“AI 生成、未验证”。', 'OPTIONAL · BYOK')}
    ${renderLearningDiagnosis()}
    <div class="generator-layout">
      <section class="panel generator-settings"><div class="panel-heading"><div><h2>API 与出题条件</h2><p class="browser-subtitle">兼容 OpenAI Chat Completions 格式；浏览器直连可能受 CORS 限制。</p></div><span class="tag">LOCAL KEY</span></div><div class="panel-body">
        <div class="field"><label for="generator-key">API Key</label><div class="password-field"><input id="generator-key" type="password" data-generator-setting="apiKey" value="${escapeHtml(settings.apiKey)}" placeholder="sk-..." autocomplete="off" spellcheck="false" aria-describedby="generator-key-help"><button class="password-toggle" type="button" data-action="toggle-api-key" aria-controls="generator-key" aria-pressed="false" aria-label="显示 API Key">显示</button></div><p class="field-help" id="generator-key-help">仅保存在当前浏览器，不会上传到本站服务器；请勿分享给他人。</p></div>
        <div class="field"><label for="generator-endpoint">API 服务地址</label><input id="generator-endpoint" type="url" data-generator-setting="endpoint" value="${escapeHtml(settings.endpoint)}" placeholder="https://api.openai.com/v1/chat/completions"></div>
        <div class="field"><label for="generator-model">模型名称</label><input id="generator-model" data-generator-setting="model" value="${escapeHtml(settings.model)}" placeholder="例如：gpt-4o-mini"></div>
        <div class="generator-field-group"><label>章节（可多选）</label><div class="checkbox-grid">${state.chapters.map((chapter) => `<label class="check-item"><input type="checkbox" data-generator-selection="chapterIds" value="${chapter.id}"${checked(selection.chapterIds, chapter.id)}><span>第 ${chapter.id} 章 ${chapter.title.replace('Boss 关：', '')}</span></label>`).join('')}</div></div>
        <div class="generator-field-group"><label>题型（可多选）</label><div class="checkbox-grid">${Object.entries(QUESTION_TYPE_LABELS).map(([type, label]) => `<label class="check-item"><input type="checkbox" data-generator-selection="types" value="${type}"${checked(selection.types, type)}><span>${label}</span></label>`).join('')}</div></div>
        <div class="generator-field-group"><label>难度（可多选）</label><div class="checkbox-grid">${['初级', '中级', '高级'].map((difficulty) => `<label class="check-item"><input type="checkbox" data-generator-selection="difficulties" value="${difficulty}"${checked(selection.difficulties, difficulty)}><span>${difficulty}</span></label>`).join('')}</div></div>
        <div class="field"><label for="generator-count">题目数量（1–50）</label><input id="generator-count" type="number" min="1" max="50" data-generator-setting="count" value="${selection.count}"></div>
        ${state.generatorError ? `<div class="form-error" role="alert">${escapeHtml(state.generatorError)}</div>` : ''}
        <div class="generator-actions"><button class="btn" data-action="save-generator-settings">保存设置</button><button class="btn btn-primary" data-action="generate-set" ${state.generatorBusy ? 'disabled' : ''}>${state.generatorBusy ? '正在生成，请稍候…' : '生成套题 ' + icon('spark')}</button></div>
        <p class="summary-note">直连模式通过 Authorization 头发送密钥；若站点配置了 Server Function 中转端点，则请求发往该中转服务。不要将密钥分享给他人。</p>
      </div></section>
      <section class="generator-workspace">${state.generatedSet.length ? (state.generatorReport ? `<section class="panel practice-report"><div class="report-mark">${icon('trophy')}</div><p class="eyebrow">AI SET COMPLETE</p><h2>定制套题练习完成</h2><p>共 ${state.generatorReport.total} 题，答对 ${state.generatorReport.correct} 题。错题已加入错题本，建议结合章节解析复核。</p><div class="report-metrics"><div><strong>${state.generatorReport.accuracy}%</strong><span>正确率</span></div><div><strong>${state.generatorReport.correct}/${state.generatorReport.total}</strong><span>答对题数</span></div><div><strong>未验证</strong><span>内容状态</span></div></div><div class="question-actions"><a class="btn" href="#/mistakes">查看错题本</a><button class="btn btn-primary" data-action="clear-generated">重新生成</button></div></section>` : `<div class="generator-progress"><span>题目 ${state.generatorIndex + 1} / ${state.generatedSet.length}</span><span class="progress-track"><span class="progress-fill" style="width:${(state.generatorIndex + 1) / state.generatedSet.length * 100}%"></span></span></div>${renderQuestionCard(currentQuestion, 'generator')}`) : `<section class="panel generator-empty"><div class="empty-icon">${icon('spark')}</div><p class="eyebrow">READY WHEN YOU ARE</p><h2>生成你的第一套定制练习题</h2><p>核心题库无需 Key 即可使用。此功能只用于拓展练习，生成内容请结合教材与官方文档核对。</p><ol><li>填写 API Key、服务地址与模型</li><li>选择章节、题型、难度和数量</li><li>点击生成，完成后直接作答</li></ol></section>`}</section>
    </div>
  </div>`;
}

function renderAuditCode(auditCase, selected, result) {
  return `<pre class="code-block selectable-code"><code>${auditCase.code.split('\n').map((line, index) => {
    const lineNumber = index + 1;
    const classes = [
      selected.includes(lineNumber) ? 'marked' : '',
      result && auditCase.bugLines.includes(lineNumber) ? 'bug-line' : '',
      result && selected.includes(lineNumber) && !auditCase.bugLines.includes(lineNumber) ? 'false-line' : '',
      result && !selected.includes(lineNumber) && auditCase.bugLines.includes(lineNumber) ? 'missed-line' : ''
    ].filter(Boolean).join(' ');
    return `<span class="code-line${classes ? ` ${classes}` : ''}"><span class="line-number" data-action="toggle-audit-line" data-case="${auditCase.id}" data-line="${lineNumber}" role="button" tabindex="${result ? '-1' : '0'}" aria-disabled="${Boolean(result)}" aria-label="标记第 ${lineNumber} 行">${lineNumber}</span><span class="line-code">${highlightSolidity(line) || ' '}</span></span>`;
  }).join('')}</code></pre>`;
}

function renderAudit() {
  const beginner = state.audit === 'beginner';
  const auditCase = auditCases.find((item) => item.level === state.audit);
  const selected = state.auditDrafts[auditCase.id] || [];
  const result = state.auditResults[auditCase.id];
  return `<div class="page">
    ${pageHeading('AUDIT TRAINING', '审计训练', '在完整合约中追踪资产、权限与外部调用。点击代码行标记漏洞，提交后查看风险原理与修复建议。', `${result ? `SCORE ${result.score}` : `${selected.length} LINES MARKED`}`)}
    <div class="audit-tabs" role="tablist" aria-label="审计难度"><button class="tab-btn${beginner ? ' active' : ''}" data-audit="beginner" role="tab" aria-selected="${beginner}">初级 · 单点漏洞</button><button class="tab-btn${!beginner ? ' active' : ''}" data-audit="advanced" role="tab" aria-selected="${!beginner}">进阶 · 组合漏洞</button></div>
    <div class="audit-case-heading"><div><p class="eyebrow">CASE ${beginner ? '001' : '002'} / ${auditCase.difficulty}</p><h2>${auditCase.title}</h2><p>${auditCase.subtitle}</p></div><span class="tag ${result ? result.correct ? 'green' : 'amber' : ''}">${result ? result.correct ? '定位准确' : '继续打磨' : '等待审计'}</span></div>
    <div class="audit-layout">
      <section class="panel audit-workspace"><div class="code-header"><span class="code-file">Case_00${beginner ? '1' : '2'}.sol</span><span class="code-lang">${auditCase.level.toUpperCase()} · CLICK LINE NUMBERS</span></div><div class="audit-code">${renderAuditCode(auditCase, selected, result)}</div><div class="audit-submit-bar"><div><strong>已标记 ${selected.length} 行</strong><span>${result ? `正确漏洞位于第 ${auditCase.bugLines.join('、')} 行` : '点击行号选择，再次点击可取消'}</span></div>${result ? `<button class="btn" data-action="retry-audit" data-case="${auditCase.id}">重新审计 ${icon('refresh')}</button>` : `<button class="btn btn-primary" data-action="submit-audit" data-case="${auditCase.id}" ${selected.length ? '' : 'disabled'}>提交审计 ${icon('arrow')}</button>`}</div></section>
      <aside class="panel audit-brief"><div class="panel-heading"><h3>试炼简报</h3><span class="mono">BRIEFING</span></div><div class="panel-body">
        <dl class="audit-specs"><div class="audit-spec"><dt>难度</dt><dd>${auditCase.difficulty}</dd></div><div class="audit-spec"><dt>漏洞数</dt><dd>${auditCase.bugLines.length} 个核心漏洞</dd></div><div class="audit-spec"><dt>训练目标</dt><dd>${auditCase.objectives.join('；')}</dd></div><div class="audit-spec"><dt>历史最佳</dt><dd>${state.progress?.audits?.[auditCase.id]?.bestScore ?? '—'}${state.progress?.audits?.[auditCase.id] ? ' 分' : ''}</dd></div></dl>
        <div class="audit-tip">审计提示：不要只看代码“看起来对不对”，还要追踪状态变化的顺序，以及外部调用发生时协议处于什么状态。</div>
      </div></aside>
    </div>
    ${result ? `<section class="audit-findings"><div class="section-head"><div><p class="eyebrow">AUDIT REPORT</p><h2>漏洞解析与修复</h2></div><span class="heading-badge">${result.correct ? 'ALL ISSUES FOUND' : `${result.found}/${auditCase.bugLines.length} ISSUES FOUND`}</span></div><div class="finding-grid">${auditCase.findings.map((finding) => `<article class="panel finding-card"><div class="finding-head"><span class="tag amber">${finding.severity}</span><span class="mono">LINE ${finding.line}</span></div><h3>${finding.title}</h3><p>${finding.description}</p><div class="finding-fix"><strong>修复建议</strong><p>${finding.fix}</p></div></article>`).join('')}</div></section>` : ''}
  </div>`;
}

function renderMistakes() {
  const progress = state.progress || loadProgress();
  const allWrong = getWrongQuestions({ ...state.bank, questions: allQuestions() }, progress);
  const wrongQuestions = getWrongQuestions({ ...state.bank, questions: allQuestions() }, progress, state.mistakeChapter);
  const wrongChapters = new Set(allWrong.map((question) => question.chapter));
  const pageSize = 5;
  const totalPages = Math.max(1, Math.ceil(wrongQuestions.length / pageSize));
  state.mistakePage = Math.min(state.mistakePage, totalPages);
  const start = (state.mistakePage - 1) * pageSize;
  const pageQuestions = wrongQuestions.slice(start, start + pageSize);
  const activeQuestion = pageQuestions.find((question) => question.id === state.mistakeQuestionId) || pageQuestions[0];
  state.mistakeQuestionId = activeQuestion?.id || null;

  return `<div class="page">
    ${pageHeading('MISTAKE BOOK', '错题本', '答错的题会自动收录，重做答对后自动移除。按章节集中突破，比盲目刷新题更有效。', `${allWrong.length} RECORDS`)}
    <div class="mistake-stats"><div class="panel mistake-stat"><span>待巩固</span><strong>${allWrong.length}</strong><small>道错题</small></div><div class="panel mistake-stat"><span>涉及章节</span><strong>${wrongChapters.size}</strong><small>个章节</small></div><div class="panel mistake-stat"><span>累计练习</span><strong>${Object.values(progress.questions).reduce((sum, item) => sum + item.attempts, 0)}</strong><small>次作答</small></div></div>
    ${activeQuestion ? `<div class="mistake-layout"><div>${renderQuestionCard(activeQuestion, 'mistakes')}</div><aside class="panel mistake-list-panel"><div class="panel-heading"><h3>待巩固题目</h3><span class="mono">${wrongQuestions.length}</span></div><div class="field"><label for="mistake-chapter">筛选章节</label><select id="mistake-chapter" data-mistake-chapter><option value="all">全部章节</option>${state.chapters.map((chapter) => `<option value="${chapter.id}"${String(chapter.id) === state.mistakeChapter ? ' selected' : ''}>第 ${chapter.id} 章 · ${chapter.title}</option>`).join('')}</select></div><div class="mistake-question-list">${pageQuestions.map((question) => `<button class="mistake-question-item${question.id === activeQuestion.id ? ' active' : ''}" data-mistake-question="${question.id}"><span class="mono">CH.0${question.chapter}</span><strong>${inlineMarkup(question.question)}</strong><small>${QUESTION_TYPE_LABELS[question.type]} · ${question.difficulty}</small></button>`).join('')}</div>${totalPages > 1 ? `<div class="pagination-bar"><button class="page-btn" data-mistake-page="${state.mistakePage - 1}" ${state.mistakePage === 1 ? 'disabled' : ''}>←</button><span>${state.mistakePage} / ${totalPages}</span><button class="page-btn" data-mistake-page="${state.mistakePage + 1}" ${state.mistakePage === totalPages ? 'disabled' : ''}>→</button></div>` : ''}</aside></div>` : `<section class="panel"><div class="empty-state"><div class="empty-icon">${icon('note')}</div><p class="eyebrow">${allWrong.length ? 'CHAPTER CLEAR' : 'NO RECORDS YET'}</p><h2>${allWrong.length ? '这个章节没有待巩固错题' : '错题本还是空的'}</h2><p>${allWrong.length ? '切换章节继续巩固，或者去刷题中心挑战新的题目。' : '练习中答错的题会自动收录到这里。先完成一组练习，再来看看哪些知识点需要加强。'}</p><a class="btn btn-primary" href="#/practice">去刷题中心 ${icon('arrow')}</a></div></section>`}
  </div>`;
}

function renderProfile() {
  const progress = state.progress || loadProgress();
  const dashboard = getDashboard(state.bank, progress);
  const chapterStats = dashboard.chapterStats;
  const totalAttempted = dashboard.totalAttempted;
  const totalCorrect = dashboard.totalCorrect;
  const totalMastery = dashboard.totalMastery;
  const completedChapters = dashboard.completedChapters;
  const wrongCount = dashboard.wrongCount;
  const selectedChapter = state.chapters.find((chapter) => chapter.id === state.profileChapter) || state.chapters[0];
  const ringLength = 2 * Math.PI * 52;

  return `<div class="page">
    ${pageHeading('YOUR DOJO', '个人主页', '每一次练习都会留下痕迹。这里汇总你的章节进度、知识点熟练度与错题，让下一步修行更有方向。', 'LOCAL LEARNING RECORD')}
    ${renderLearningRecommendations()}
    <div class="profile-layout">
      <aside class="profile-card">
        <div class="avatar">${icon('user')}<span class="avatar-status"></span></div>
        <h2>${escapeHtml(dashboard.identity?.alias || '匿名修行者')}</h2><div class="wallet-address">${escapeHtml(dashboard.identity?.wallet || '本地匿名身份')}</div>
        <p class="profile-bio">不收集真实姓名与学校<br/>只记录你的每一次进步</p>
        <span class="profile-placeholder">ANONYMOUS LEARNING PROFILE</span>
        <div class="profile-side-links"><a href="#/practice"><span>${icon('code')}继续刷题</span><span>↗</span></a><a href="#/mistakes"><span>${icon('note')}错题本</span><span>${wrongCount}</span></a><a href="#/space"><span>${icon('users')}学习空间</span><span>↗</span></a></div>
      </aside>
      <div class="profile-main">
        <section class="panel progress-overview">
          <div class="progress-ring"><svg viewBox="0 0 120 120" aria-hidden="true"><circle class="ring-track" cx="60" cy="60" r="52"/><circle class="ring-value" cx="60" cy="60" r="52" stroke-dasharray="${ringLength}" stroke-dashoffset="${ringLength * (1 - totalMastery / 100)}"/></svg><div><strong>${totalMastery}<small>%</small></strong><span>总掌握度</span></div></div>
          <div class="progress-overview-copy"><p class="eyebrow">LEARNING OVERVIEW</p><h2>${totalAttempted ? '修行正在积累' : '你的修行，从第一题开始'}</h2><p>${totalAttempted ? `已练习 ${totalAttempted} 题，答对 ${totalCorrect} 题。保持节奏，薄弱点会逐渐清晰。` : '目前还没有练习记录。完成题目后，章节掌握度、知识点熟练度和错题本会自动汇总到这里。'}</p><a class="btn btn-primary btn-small" href="#/practice">开始练习 ${icon('arrow')}</a></div>
          <div class="overview-metrics"><div><strong>${completedChapters}<small>/8</small></strong><span>完成章节</span></div><div><strong>${progress.streak}<small>天</small></strong><span>连续学习</span></div><div><strong>${wrongCount}<small>题</small></strong><span>待巩固错题</span></div></div>
        </section>

        <section class="panel badge-panel"><div class="panel-heading"><div><h2>修行徽章</h2><p class="browser-subtitle">持续练习与完成章节，都会留下里程碑。</p></div><span class="mono">${dashboard.badges.length} / 7 UNLOCKED</span></div><div class="panel-body badge-grid">${dashboard.badges.map((badge) => `<div class="badge-item unlocked"><span>${icon(badge.icon)}</span><strong>${badge.name}</strong><small>${badge.description}</small></div>`).join('') || '<p class="muted">完成第一道题，即可解锁“初入道场”。</p>'}</div></section>

        <section class="panel mastery-panel">
          <div class="panel-heading"><div><h2>熟练度分析</h2><p class="browser-subtitle">按章节或知识点查看你的掌握情况。</p></div><div class="profile-view-tabs"><button class="tab-btn${state.profileView === 'chapter' ? ' active' : ''}" data-profile-view="chapter">按章节</button><button class="tab-btn${state.profileView === 'knowledge' ? ' active' : ''}" data-profile-view="knowledge">按知识点</button></div></div>
          <div class="panel-body">
            ${state.profileView === 'chapter' ? `<div class="mastery-list">${chapterStats.map(({ chapter, attempted, total, mastery }) => `<a class="mastery-row" href="#/chapter/${chapter.id}"><span class="mastery-name"><span class="mono">0${chapter.id}</span>${chapter.title}</span><span class="progress-track"><span class="progress-fill" style="width:${mastery}%"></span></span><span class="mastery-value">${attempted ? `${mastery}%` : '—'}<small>${attempted}/${total}</small></span></a>`).join('')}</div>` : `<div class="knowledge-chapter-tabs">${state.chapters.map((chapter) => `<button class="knowledge-chapter-tab${chapter.id === selectedChapter.id ? ' active' : ''}" data-profile-chapter="${chapter.id}">0${chapter.id} ${chapter.title.replace('Boss 关：', '')}</button>`).join('')}</div><div class="knowledge-mastery-list">${selectedChapter.knowledgePoints.map((point) => {
              const stats = knowledgePointProgress(point.id, progress, state.bank);
              return `<div class="knowledge-mastery-row"><div class="knowledge-mastery-head"><div><span class="mono">${point.id.toUpperCase()}</span><h3>${point.name}</h3><p>${point.description}</p></div><strong>${stats.attempted ? `${stats.mastery}%` : '—'}</strong></div><div class="progress-track"><span class="progress-fill" style="width:${stats.mastery}%"></span></div><div class="knowledge-mastery-foot"><span>${stats.attempted ? `已练习 ${stats.attempted} / ${stats.total} 题` : '尚未练习'}</span><a href="#/chapter/${selectedChapter.id}?point=${encodeURIComponent(point.id)}">${progress.learnedKnowledgePoints?.[point.id] ? '复习这一点' : '学这一点'} ↗</a></div></div>`;
            }).join('')}</div>`}
          </div>
        </section>

        <section class="panel mistake-summary"><div class="mistake-summary-icon">${icon('note')}</div><div><p class="eyebrow">MISTAKE BOOK</p><h3>错题本</h3><p>${wrongCount ? `有 ${wrongCount} 道题等待巩固，重做答对后会自动移出错题本。` : '暂无错题。练习中答错的题会自动收录到这里。'}</p></div><a class="btn btn-small" href="#/mistakes">查看错题本 ${icon('arrow')}</a></section>
      </div>
    </div>
  </div>`;
}

function renderSpace() {
  const progress = state.progress || loadProgress();
  const dashboard = getDashboard(state.bank, progress);
  const spaces = listMySpaces();
  if (!spaces.some((space) => space.code === state.spaceCode)) state.spaceCode = spaces[0]?.code || '';
  const space = state.spaceCode ? getSpace(state.spaceCode) : null;
  const self = progress.identity;
  const members = space ? [...space.members.map((member) => ({ ...member }))] : [];
  if (space && self && !members.some((member) => member.id === self.id)) {
    members.push({ ...self, completedChapters: dashboard.completedChapters, mastery: dashboard.totalMastery, streak: dashboard.streak });
  } else if (space && self) {
    const member = members.find((item) => item.id === self.id);
    Object.assign(member, { alias: self.alias, avatar: self.avatar, wallet: self.wallet, completedChapters: dashboard.completedChapters, mastery: dashboard.totalMastery, streak: dashboard.streak });
  }
  const sortedMembers = [...members].sort((a, b) => state.sort === 'chapters' ? b.completedChapters - a.completedChapters : state.sort === 'streak' ? b.streak - a.streak : b.mastery - a.mastery);

  return `<div class="page">
    ${pageHeading('LEARNING SPACE', '学习空间', '和同学一起修行，用匿名排行榜互相督促。这里只认代号与钱包式编号，不显示真名和学校。', state.spaceMessage || (space ? 'LOCAL SPACE ACTIVE' : 'CREATE OR JOIN'))}
    <section class="space-banner"><div><h2>一个人走得快，一群人走得远。</h2><p>创建学习空间或输入邀请码，和同学分享彼此的修行进度。</p></div><div class="space-actions"><input class="space-code-input" data-space-invite value="${escapeHtml(state.inviteCode)}" placeholder="DOJO-XXXX" aria-label="邀请码"><button class="btn" data-action="join-space">加入空间</button><button class="btn btn-primary" data-action="create-space">创建空间 ${icon('arrow')}</button></div></section>
    ${spaces.length > 1 ? `<div class="my-spaces">${spaces.map((item) => `<button class="tag${item.code === state.spaceCode ? ' green' : ''}" data-space-code="${item.code}">${escapeHtml(item.name)} · ${item.code}</button>`).join('')}</div>` : ''}
    ${space ? `<section class="panel space-panel"><div class="space-panel-head"><div><p class="eyebrow">YOUR LEARNING SPACE</p><h2>${escapeHtml(space.name)}</h2><p>邀请码 <button class="inline-code" data-action="copy-space-code">${space.code} 复制</button> · ${space.members.length} 位成员</p></div><button class="btn btn-small" data-action="sync-space">${icon('refresh')} 同步空间</button></div>
      <div class="leaderboard-toolbar"><h3>匿名排行榜</h3><div class="sort-tabs"><button class="sort-tab${state.sort === 'mastery' ? ' active' : ''}" data-sort="mastery">按掌握度</button><button class="sort-tab${state.sort === 'chapters' ? ' active' : ''}" data-sort="chapters">按完成进度</button><button class="sort-tab${state.sort === 'streak' ? ' active' : ''}" data-sort="streak">按连续天数</button></div></div>
      <div class="leaderboard-header"><span>RANK</span><span>MEMBER</span><span>MASTERY</span><span>CHAPTERS</span><span style="text-align:right">CHEER</span></div>
      ${sortedMembers.map((member, index) => `<div class="leaderboard-row"><span class="rank">${String(index + 1).padStart(2, '0')}</span><div class="member"><span class="member-avatar">${escapeHtml(member.avatar)}</span><div><strong>${escapeHtml(member.alias)}${member.id === self?.id ? '（你）' : ''}</strong><small>${escapeHtml(member.wallet || '匿名成员')}${member.isDemo ? ' · 模拟学员' : ''}</small></div></div><div class="leaderboard-progress"><span class="progress-track"><span class="progress-fill" style="width:${member.mastery}%"></span></span><span>${member.mastery}%</span></div><span class="leaderboard-number">${member.completedChapters}/8</span><button class="encourage" data-action="cheer" data-member="${escapeHtml(member.id)}" ${member.id === self?.id ? 'disabled' : ''}>鼓励一下${space.cheers[member.id] ? ` · ${space.cheers[member.id]}` : ''}</button></div>`).join('')}
      <div class="space-note">${icon('shield')} 当前使用浏览器本地存储；模拟学员仅用于演示。配置远端 API 后可同步真实空间数据。</div>
    </section>` : `<section class="panel"><div class="empty-state"><div class="empty-icon">${icon('users')}</div><p class="eyebrow">YOUR SPACE AWAITS</p><h2>创建或加入一个学习空间</h2><p>创建后会生成邀请码，并自动加入 5 位模拟学员。邀请同学输入同一邀请码，即可在本地演示排行榜。</p><button class="btn btn-primary" data-action="create-space">创建我的空间 ${icon('arrow')}</button></div></section>`}
  </div>`;
}

function renderNotFound(title = '页面走丢了', description = '这条修行路线似乎还不存在，返回地图重新出发吧。') {
  return `<div class="page"><section class="panel"><div class="empty-state"><div class="empty-icon">${icon('compass' in iconPaths ? 'compass' : 'target')}</div><h1>${title}</h1><p>${description}</p><a class="btn btn-primary" href="#/">返回修行地图 ${icon('arrow')}</a></div></section></div>`;
}

function render() {
  let content = '';
  const { page, id } = state.route;
  if (page === 'home') content = renderHome();
  else if (page === 'chapter') content = renderChapter(id);
  else if (page === 'practice') content = renderPractice();
  else if (page === 'generator') content = renderGenerator();
  else if (page === 'audit') content = renderAudit();
  else if (page === 'mistakes') content = renderMistakes();
  else if (page === 'profile') content = renderProfile();
  else if (page === 'space') content = renderSpace();
  else content = renderNotFound();

  state.ambientCleanup?.();
  document.body.innerHTML = `${headerTemplate()}<main id="app" tabindex="-1">${content}</main>${footerTemplate()}${ambientTemplate()}<div class="noise" aria-hidden="true"></div>`;
  document.title = '智能合约道场';
  updateNav();
  bindShell();
  bindMap();
  initAmbient();
}

function updateNav() {
  const current = state.route.page === 'chapter' ? 'home' : state.route.page;
  document.querySelectorAll('[data-nav]').forEach((link) => {
    const active = link.dataset.nav === current;
    link.classList.toggle('active', active);
    if (active) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });
}

function bindShell() {
  const toggle = document.querySelector('.menu-toggle');
  const nav = document.querySelector('.main-nav');
  toggle.addEventListener('click', () => {
    const open = nav.classList.toggle('open');
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? '关闭导航' : '打开导航');
  });
  nav.addEventListener('click', (event) => {
    if (event.target.closest('a')) {
      nav.classList.remove('open');
      toggle.setAttribute('aria-expanded', 'false');
      toggle.setAttribute('aria-label', '打开导航');
    }
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && nav.classList.contains('open')) {
      nav.classList.remove('open');
      toggle.setAttribute('aria-expanded', 'false');
      toggle.setAttribute('aria-label', '打开导航');
      toggle.focus();
    }
  });
}

function bindMap() {
  const stage = document.querySelector('[data-map-stage]');
  const canvas = document.querySelector('.map-canvas');
  if (!stage || !canvas) return;
  stage.addEventListener('pointermove', (event) => {
    const rect = stage.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width - 0.5;
    const y = (event.clientY - rect.top) / rect.height - 0.5;
    canvas.style.setProperty('--map-rotate-x', `${12 - y * 7}deg`);
    canvas.style.setProperty('--map-rotate-y', `${-4 + x * 8}deg`);
    canvas.style.setProperty('--map-shift-x', `${x * 7}px`);
    canvas.style.setProperty('--map-shift-y', `${y * 5}px`);
  });
  stage.addEventListener('pointerleave', () => {
    canvas.style.setProperty('--map-rotate-x', '12deg');
    canvas.style.setProperty('--map-rotate-y', '-4deg');
    canvas.style.setProperty('--map-shift-x', '0px');
    canvas.style.setProperty('--map-shift-y', '0px');
  });
}

function pickRandomQuestion() {
  const pool = filteredQuestions();
  if (!pool.length) {
    state.practice.questionId = null;
    return;
  }
  const sessionIds = state.practiceSession?.questionIds.filter((id) => !state.answerResults[id]) || [];
  const sessionPool = pool.filter((question) => sessionIds.includes(question.id));
  const candidates = sessionPool.length ? sessionPool : pool.length > 1 ? pool.filter((question) => question.id !== state.practice.questionId) : pool;
  state.practice.questionId = candidates[Math.floor(Math.random() * candidates.length)].id;
}

function updatePracticeWorkspace() {
  const pool = filteredQuestions();
  if (!pool.some((question) => question.id === state.practice.questionId)) pickRandomQuestion();
  const question = pool.find((item) => item.id === state.practice.questionId);
  const workspace = document.querySelector('#practice-workspace');
  if (workspace) workspace.innerHTML = state.practiceReport ? renderPracticeReport() : renderQuestionCard(question);
  const browser = document.querySelector('.question-browser');
  if (browser) browser.outerHTML = renderQuestionBrowser(pool);
  const badge = document.querySelector('.heading-badge');
  if (badge) badge.textContent = `${state.practiceSession?.answers.length || 0} / ${state.practiceSession?.questionIds.length || 0} SESSION`;
}

document.addEventListener('click', (event) => {
  const mapNode = event.target.closest('[data-map-chapter]');
  if (mapNode) {
    state.selectedChapter = Number(mapNode.dataset.mapChapter);
    render();
    document.querySelector(`[data-map-chapter="${state.selectedChapter}"]`)?.focus({ preventScroll: true });
    return;
  }
  const previewQuestion = event.target.closest('[data-preview-question]');
  if (previewQuestion) {
    state.practice.questionId = previewQuestion.dataset.previewQuestion;
    if (state.practiceSession && !state.practiceSession.questionIds.includes(state.practice.questionId)) {
      state.practiceSession.questionIds.push(state.practice.questionId);
    }
    updatePracticeWorkspace();
    document.querySelector('.question-card')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    return;
  }
  const pageButton = event.target.closest('[data-page]');
  if (pageButton && !pageButton.disabled) {
    state.practice.page = Number(pageButton.dataset.page);
    updatePracticeWorkspace();
    document.querySelector('.question-browser')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    return;
  }
  const randomButton = event.target.closest('[data-action="randomize"]');
  if (randomButton) {
    if (state.practiceReport) startPracticeSession();
    else pickRandomQuestion();
    updatePracticeWorkspace();
    return;
  }
  const optionButton = event.target.closest('[data-action="select-option"]');
  if (optionButton && !optionButton.disabled) {
    state.answerDrafts[optionButton.dataset.question] = Number(optionButton.dataset.option);
    if (state.route.page === 'practice') updatePracticeWorkspace();
    else render();
    return;
  }
  const lineButton = event.target.closest('[data-action="toggle-bug-line"]');
  if (lineButton && lineButton.getAttribute('aria-disabled') !== 'true') {
    const questionId = lineButton.dataset.question;
    const line = Number(lineButton.dataset.line);
    const draft = questionDraft(allQuestions().find((question) => question.id === questionId));
    state.answerDrafts[questionId] = draft.includes(line) ? draft.filter((item) => item !== line) : [...draft, line].sort((a, b) => a - b);
    if (state.route.page === 'practice') updatePracticeWorkspace();
    else render();
    return;
  }
  const knowledgePointButton = event.target.closest('[data-knowledge-point]');
  if (knowledgePointButton) {
    state.knowledgePlayers[Number(knowledgePointButton.dataset.knowledgeChapter)] = knowledgePointButton.dataset.knowledgePoint;
    render();
    document.querySelector('.micro-lesson-panel')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    return;
  }
  const knowledgePractice = event.target.closest('[data-knowledge-practice]');
  if (knowledgePractice) {
    const chapterId = Number(knowledgePractice.dataset.knowledgeChapter);
    state.chapterPlayers[chapterId] = knowledgePractice.dataset.knowledgePractice;
    render();
    document.querySelector('.chapter-practice')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    return;
  }
  const markLearned = event.target.closest('[data-action="mark-learned"]');
  if (markLearned && !markLearned.disabled) {
    state.progress = markKnowledgeLearned(markLearned.dataset.point, markLearned.dataset.chapter);
    render();
    return;
  }
  const revealSelfTest = event.target.closest('[data-action="reveal-self-test"]');
  if (revealSelfTest) {
    state.revealedSelfTests[revealSelfTest.dataset.point] = true;
    render();
    return;
  }
  const hintButton = event.target.closest('[data-action="show-hint"]');
  if (hintButton && !hintButton.disabled) {
    const questionId = hintButton.dataset.question;
    const stage = Number(hintButton.dataset.nextStage);
    state.hintLevels[questionId] = stage;
    state.progress = recordHint(questionId, stage);
    if (state.route.page === 'practice') updatePracticeWorkspace();
    else render();
    return;
  }
  const chapterQuestion = event.target.closest('[data-chapter-question]');
  if (chapterQuestion) {
    state.chapterPlayers[Number(chapterQuestion.dataset.chapter)] = chapterQuestion.dataset.chapterQuestion;
    render();
    document.querySelector('.chapter-practice')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    return;
  }
  const mistakeQuestion = event.target.closest('[data-mistake-question]');
  if (mistakeQuestion) {
    if (state.mistakeQuestionId) delete state.answerResults[state.mistakeQuestionId];
    state.mistakeQuestionId = mistakeQuestion.dataset.mistakeQuestion;
    render();
    return;
  }
  const mistakePage = event.target.closest('[data-mistake-page]');
  if (mistakePage && !mistakePage.disabled) {
    state.mistakePage = Number(mistakePage.dataset.mistakePage);
    state.mistakeQuestionId = null;
    render();
    return;
  }
  const submitButton = event.target.closest('[data-action="submit-answer"]');
  if (submitButton && !submitButton.disabled) {
    submitCurrentAnswer(submitButton.dataset.question, submitButton.dataset.context);
    if (state.route.page === 'practice') updatePracticeWorkspace();
    else render();
    return;
  }
  const nextButton = event.target.closest('[data-action="next-question"]');
  if (nextButton) {
    goToNextQuestion(nextButton.dataset.context);
    return;
  }
  const newSessionButton = event.target.closest('[data-action="new-session"]');
  if (newSessionButton) {
    startPracticeSession();
    updatePracticeWorkspace();
    return;
  }
  const analyzeButton = event.target.closest('[data-action="analyze-learning"]');
  if (analyzeButton && !analyzeButton.disabled) {
    state.diagnosisBusy = true;
    state.diagnosisError = '';
    state.diagnosisAnalysis = '';
    render();
    requestLearningAnalysis(state.generatorSettings, learningDiagnosisSummary())
      .then((analysis) => { state.diagnosisAnalysis = analysis; })
      .catch((error) => { state.diagnosisError = error.message; })
      .finally(() => { state.diagnosisBusy = false; render(); });
    return;
  }
  const apiKeyToggle = event.target.closest('[data-action="toggle-api-key"]');
  if (apiKeyToggle) {
    const input = document.querySelector('#generator-key');
    const show = input.type === 'password';
    input.type = show ? 'text' : 'password';
    apiKeyToggle.textContent = show ? '隐藏' : '显示';
    apiKeyToggle.setAttribute('aria-pressed', String(show));
    apiKeyToggle.setAttribute('aria-label', show ? '隐藏 API Key' : '显示 API Key');
    return;
  }
  const saveGeneratorSettings = event.target.closest('[data-action="save-generator-settings"]');
  if (saveGeneratorSettings) {
    try {
      state.generatorSettings = saveByokSettings(state.generatorSettings);
      state.generatorError = '';
    } catch (error) {
      state.generatorError = error.message;
    }
    render();
    return;
  }
  const generateButton = event.target.closest('[data-action="generate-set"]');
  if (generateButton && !generateButton.disabled) {
    state.generatorBusy = true;
    state.generatorError = '';
    render();
    generateQuestionSet({ ...state.generatorSelection, settings: state.generatorSettings })
      .then((set) => {
        state.generatedSet = set;
        state.generatorIndex = 0;
        state.generatorAnswers = [];
        state.generatorReport = null;
        state.answerResults = {};
      })
      .catch((error) => { state.generatorError = error.message; })
      .finally(() => {
        state.generatorBusy = false;
        render();
      });
    return;
  }
  const clearGeneratedButton = event.target.closest('[data-action="clear-generated"]');
  if (clearGeneratedButton) {
    clearGeneratedSet();
    state.generatedSet = [];
    state.generatorReport = null;
    state.generatorAnswers = [];
    render();
    return;
  }
  const resetButton = event.target.closest('[data-action="reset-filters"]');
  if (resetButton) {
    state.practice = { chapter: 'all', type: 'all', difficulty: 'all', questionId: null, page: 1, pageSize: 6 };
    state.practiceSession = null;
    render();
    return;
  }
  const auditTab = event.target.closest('[data-audit]');
  if (auditTab) {
    state.audit = auditTab.dataset.audit;
    render();
    return;
  }
  const auditLine = event.target.closest('[data-action="toggle-audit-line"]');
  if (auditLine && auditLine.getAttribute('aria-disabled') !== 'true') {
    const caseId = auditLine.dataset.case;
    const line = Number(auditLine.dataset.line);
    const selected = state.auditDrafts[caseId] || [];
    state.auditDrafts[caseId] = selected.includes(line) ? selected.filter((item) => item !== line) : [...selected, line].sort((a, b) => a - b);
    render();
    return;
  }
  const submitAudit = event.target.closest('[data-action="submit-audit"]');
  if (submitAudit && !submitAudit.disabled) {
    const auditCase = auditCases.find((item) => item.id === submitAudit.dataset.case);
    const selected = [...(state.auditDrafts[auditCase.id] || [])].sort((a, b) => a - b);
    const expected = [...auditCase.bugLines].sort((a, b) => a - b);
    const found = selected.filter((line) => expected.includes(line)).length;
    const union = new Set([...selected, ...expected]).size;
    const correct = selected.length === expected.length && selected.every((line, index) => line === expected[index]);
    const score = Math.round(found / union * 100);
    state.auditResults[auditCase.id] = { correct, score, found, selected };
    state.progress = recordAudit(auditCase.id, correct, selected, score, state.bank);
    render();
    return;
  }
  const retryAudit = event.target.closest('[data-action="retry-audit"]');
  if (retryAudit) {
    state.auditDrafts[retryAudit.dataset.case] = [];
    delete state.auditResults[retryAudit.dataset.case];
    render();
    return;
  }
  const profileView = event.target.closest('[data-profile-view]');
  if (profileView) {
    state.profileView = profileView.dataset.profileView;
    render();
    return;
  }
  const profileChapter = event.target.closest('[data-profile-chapter]');
  if (profileChapter) {
    state.profileChapter = Number(profileChapter.dataset.profileChapter);
    render();
    return;
  }
  const sortTab = event.target.closest('[data-sort]');
  if (sortTab) {
    state.sort = sortTab.dataset.sort;
    if (state.route.page === 'space') render();
    else document.querySelectorAll('[data-sort]').forEach((button) => button.classList.toggle('active', button === sortTab));
    return;
  }
  const spaceCodeButton = event.target.closest('[data-space-code]');
  if (spaceCodeButton) {
    state.spaceCode = spaceCodeButton.dataset.spaceCode;
    state.spaceMessage = '';
    render();
    return;
  }
  const createSpaceButton = event.target.closest('[data-action="create-space"]');
  if (createSpaceButton) {
    const space = createSpace(progressIdentity());
    state.spaceCode = space.code;
    state.spaceMessage = `空间已创建 · ${space.code}`;
    render();
    return;
  }
  const joinSpaceButton = event.target.closest('[data-action="join-space"]');
  if (joinSpaceButton) {
    try {
      const space = joinSpace(state.inviteCode, progressIdentity());
      state.spaceCode = space.code;
      state.inviteCode = '';
      state.spaceMessage = `已加入 ${space.code}`;
    } catch (error) {
      state.spaceMessage = error.message;
    }
    render();
    return;
  }
  const copyCodeButton = event.target.closest('[data-action="copy-space-code"]');
  if (copyCodeButton) {
    navigator.clipboard?.writeText(state.spaceCode).then(() => {
      state.spaceMessage = '邀请码已复制';
      render();
    }).catch(() => {
      state.spaceMessage = `邀请码：${state.spaceCode}`;
      render();
    });
    return;
  }
  const cheerButton = event.target.closest('[data-action="cheer"]');
  if (cheerButton && !cheerButton.disabled) {
    cheerMember(state.spaceCode, cheerButton.dataset.member);
    state.spaceMessage = '已送出鼓励';
    render();
    return;
  }
  const syncButton = event.target.closest('[data-action="sync-space"]');
  if (syncButton) {
    state.spaceMessage = '正在同步…';
    render();
    syncSpace(state.spaceCode).then(() => {
      state.spaceMessage = window.SOLIDITY_DOJO_SPACE_API ? '同步完成' : '当前为本地模式，数据已保存在浏览器';
      render();
    }).catch((error) => {
      state.spaceMessage = error.message;
      render();
    });
    return;
  }
});

document.addEventListener('input', (event) => {
  const input = event.target.closest('[data-answer-input]');
  if (input) state.answerDrafts[input.dataset.answerInput] = input.value;
  const spaceInput = event.target.closest('[data-space-invite]');
  if (spaceInput) state.inviteCode = spaceInput.value;
  const generatorInput = event.target.closest('[data-generator-setting]');
  if (generatorInput) {
    if (generatorInput.dataset.generatorSetting === 'count') state.generatorSelection.count = Number(generatorInput.value);
    else state.generatorSettings[generatorInput.dataset.generatorSetting] = generatorInput.value;
  }
});

document.addEventListener('keydown', (event) => {
  const line = event.target.closest('.line-number[data-action]');
  if (line && (event.key === 'Enter' || event.key === ' ')) {
    event.preventDefault();
    line.click();
  }
  const input = event.target.closest('[data-answer-input]');
  if (input && event.key === 'Enter') {
    event.preventDefault();
    document.querySelector('[data-action="submit-answer"]')?.click();
  }
});

document.addEventListener('change', (event) => {
  const mistakeReason = event.target.closest('[data-mistake-reason]');
  if (mistakeReason && mistakeReason.value) {
    state.progress = recordMistakeReason(mistakeReason.dataset.mistakeReason, mistakeReason.value);
    return;
  }
  const generatorSelection = event.target.closest('[data-generator-selection]');
  if (generatorSelection) {
    const key = generatorSelection.dataset.generatorSelection;
    const value = key === 'chapterIds' ? Number(generatorSelection.value) : generatorSelection.value;
    const current = state.generatorSelection[key];
    state.generatorSelection[key] = generatorSelection.checked ? [...current, value] : current.filter((item) => item !== value);
    state.diagnosisAnalysis = '';
    state.diagnosisError = '';
    return;
  }
  const mistakeChapter = event.target.closest('[data-mistake-chapter]');
  if (mistakeChapter) {
    state.mistakeChapter = mistakeChapter.value;
    state.mistakePage = 1;
    state.mistakeQuestionId = null;
    render();
    return;
  }
  const filter = event.target.closest('[data-filter]');
  if (!filter) return;
  state.practice[filter.dataset.filter] = filter.value;
  state.practice.page = 1;
  startPracticeSession();
  updatePracticeWorkspace();
});

window.addEventListener('hashchange', () => {
  state.route = parseRoute();
  if (state.route.page === 'practice') applyPracticeParams();
  render();
  window.scrollTo({ top: 0, behavior: 'instant' });
});

async function boot() {
  try {
    const { questionBank } = await import('./data/questions.js');
    state.bank = questionBank;
    state.progress = ensureIdentity(loadProgress());
    try {
      state.generatorSettings = loadByokSettings();
      state.generatedSet = loadGeneratedSet();
    } catch (error) {
      state.generatorError = error.message;
      state.generatorSettings = { apiKey: '', endpoint: 'https://api.openai.com/v1/chat/completions', model: '' };
    }
    state.chapters = questionBank.chapters.map((chapter) => ({
      ...chapter,
      questionCount: questionBank.questions.filter((question) => question.chapter === chapter.id).length
    }));
    if (state.route.page === 'practice') {
      applyPracticeParams();
      if (state.route.params.get('question')) state.practice.questionId = state.route.params.get('question');
    }
    render();
  } catch (error) {
    app.innerHTML = `<section class="error-panel"><p class="eyebrow">LOAD ERROR</p><h1>题库暂时无法读取</h1><p>${escapeHtml(error.message)}。请通过本地静态服务器打开项目，并确认 questions.json 存在。</p><button class="btn" onclick="location.reload()">重新加载</button></section>`;
  }
}

boot();
