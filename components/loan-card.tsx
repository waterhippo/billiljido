'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { returnIcs, won } from '@/lib/verdict.mjs';
import { readLoans, today, writeLoans, type Loan } from './loans';

export function LoanCard() {
  const [loans, setLoans] = useState<Loan[] | null>(null);
  useEffect(() => setLoans(readLoans()), []);
  if (!loans) return <p role="status">대출카드를 펴고 있습니다.</p>;
  if (!loans.length) return <section className="loan empty"><p>아직 적힌 물건이 없습니다.</p><Link className="Button_btn Button_lg Button_primary" href="/">빌릴 물건 찾기</Link></section>;
  const set = (l: Loan[]) => { setLoans(l); writeLoans(l); };
  const saved = loans.reduce((s, l) => s + (l.price && l.cost != null ? Math.max(0, l.price - l.cost) : 0), 0);
  const now = today();
  const left = (due: string) => Math.round((Date.parse(due) - Date.parse(now)) / 86400000);
  function calendar(l: Loan) {
    const url = URL.createObjectURL(new Blob([returnIcs(l)], { type: 'text/calendar' }));
    const a = Object.assign(document.createElement('a'), { href: url, download: `${l.item} 반납.ics` });
    a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  return (
    <section className="loan" aria-label="대출 기록">
      <p className="why">사지 않고 빌린 물건 {loans.length}개{saved > 0 && `, 아낀 돈 약 ${won(saved)}`}</p>
      <ul className="records">{loans.map((l) => {
        const d = left(l.due);
        return (
          <li key={l.id} className={l.done ? 'done' : ''}>
            <div><h2>{l.item}</h2><p>{l.place}</p>
              <p className="muted">{l.done ? '돌려줌' : !l.due ? '반납일을 적어 주세요' : d < 0 ? `${-d}일 지났습니다` : d === 0 ? '오늘 반납입니다' : `${d}일 남았습니다`}</p>
              {!l.done && <label className="due">반납일 <input type="date" className="date" value={l.due} onChange={(e) => set(loans.map((x) => (x.id === l.id ? { ...x, due: e.target.value } : x)))} /></label>}</div>
            <div className="pair">
              {!l.done && l.due && <button type="button" className="Button_btn Button_md Button_outline" onClick={() => calendar(l)}>달력에 넣기</button>}
              {!l.done && l.phone && <a className="Button_btn Button_md Button_outline" href={`tel:${l.phone}`}>전화</a>}
              <button type="button" className="Button_btn Button_md Button_ghost" onClick={() => set(loans.map((x) => (x.id === l.id ? { ...x, done: !x.done } : x)))}>{l.done ? '반납 취소' : '반납했어요'}</button>
              {l.done && <button type="button" className="Button_btn Button_md Button_ghost" onClick={() => set(loans.filter((x) => x.id !== l.id))}>지우기</button>}
            </div>
          </li>
        );
      })}</ul>
    </section>
  );
}
