/** 내 준비물. 이 브라우저에만 저장하고 어디에도 보내지 않는다 */
export type Want = 'need' | 'have' | 'skip';
export type Choice = 'borrow' | 'buy' | 'think';
export type Saved = { want: Record<string, Want>; choice: Record<string, Choice>; favor: Record<string, string>; region: string; combo: string | null; date: string };

const key = (situation: string) => `plan:${situation}`;
export function readPlan(situation: string): Saved | null {
  try {
    const v = JSON.parse(localStorage.getItem(key(situation)) ?? 'null');
    return v && typeof v.region === 'string' && v.want && v.choice && v.favor ? v : null;
  } catch { return null; }
}
export function writePlan(situation: string, plan: Saved) { try { localStorage.setItem(key(situation), JSON.stringify(plan)); } catch { /* 저장이 막힌 브라우저에서는 이번 화면에만 */ } }
export function removePlan(situation: string) { try { localStorage.removeItem(key(situation)); } catch { /* 위와 같다 */ } }
export function today() { const d = new Date(); return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((n) => String(n).padStart(2, '0')).join('-'); }
