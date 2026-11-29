const response = await fetch(new URL('../questions.json', import.meta.url), { cache: 'no-cache' });

if (!response.ok) {
  throw new Error(`题库加载失败（${response.status}）`);
}

const bank = await response.json();

if (!Array.isArray(bank.chapters) || !Array.isArray(bank.questions)) {
  throw new Error('题库格式不正确');
}

export const questionBank = bank;

export const questionTypeLabels = {
  choice: '选择题',
  judgment: '判断题',
  fill: '代码填空',
  'spot-bug': '找漏洞'
};

export const difficultyLabels = ['初级', '中级', '高级'];

export function questionsForChapter(chapterId) {
  return questionBank.questions.filter((question) => question.chapter === Number(chapterId));
}
