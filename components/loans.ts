export type Loan = { id: string; item: string; place: string; phone?: string; start: string; due: string; price: number | null; cost: number | null; done?: boolean };
const KEY = 'billiljido:loans';
/** 이 기기의 오늘 날짜 (YYYY-MM-DD) */
export const today = () => { const d = new Date(); return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); };
export function readLoans(): Loan[] {
  try { const v = JSON.parse(localStorage.getItem(KEY) ?? '[]'); return Array.isArray(v) ? v : []; } catch { return []; }
}
export function writeLoans(list: Loan[]) { try { localStorage.setItem(KEY, JSON.stringify(list)); } catch { /* 저장 공간을 막아 둔 브라우저 */ } }
export const saveLoan = (l: Omit<Loan, 'id'>) => writeLoans([{ ...l, id: `${Date.now()}` }, ...readLoans()]);
