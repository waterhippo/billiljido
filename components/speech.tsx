import type { ReactNode } from 'react';

const AI: [RegExp, string, string][] = [
  [/claude/i, 'Claude', 'claude'], [/gemini/i, 'Gemini', 'gemini'], [/gpt/i, 'ChatGPT', 'chatgpt'], [/google/i, '구글 AI 개요', 'google'],
  [/naver.*briefing/i, '네이버 AI 브리핑', 'naver-briefing'], [/naver/i, '네이버 AI탭', 'naver'],
];
/** AI가 한 말 하나. 로고와 이름을 붙인 말풍선. 모르는 서비스는 첫 글자를 쓴다 */
export function Speech({ model, children }: { model: string; children: ReactNode }) {
  const [, name, logo] = AI.find(([r]) => r.test(model)) ?? [null, model, ''];
  return (
    <div className="speech">
      {logo ? <img className="face" src={`/ai-logos/${logo}.svg`} alt="" width={32} height={32} /> : <span className="face" aria-hidden>{name[0]}</span>}
      <b>{name}</b><p>{children}</p>
    </div>
  );
}
