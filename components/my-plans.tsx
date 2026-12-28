'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { dateText, findItem, findRegion, fullName } from '@/lib/data';
import { readPlan, removePlan, type Saved } from '@/lib/saved';
import { SITUATIONS } from '@/lib/situations.mjs';

/** 상황마다 저장된 준비물을 모아 보고 이어서 정한다 */
export function MyPlans() {
  const [plans, setPlans] = useState<Record<string, Saved> | null>(null);
  const load = () => setPlans(Object.fromEntries(SITUATIONS.flatMap((s) => { const p = readPlan(s.key); return p && findRegion(p.region) ? [[s.key, p]] : []; })));
  useEffect(load, []);
  if (!plans) return <p className="muted">불러오고 있어요.</p>;
  const list = SITUATIONS.filter((s) => plans[s.key]);
  if (!list.length) return <div className="empty"><p>아직 정한 준비물이 없어요. 하고 싶은 일을 고르면 여기에 모여요.</p><Link className="Button_btn Button_md Button_primary" href="/">상황 고르기</Link></div>;
  return (
    <>{list.map((s) => {
      const p = plans[s.key], names = (test: (k: string) => boolean) => s.items.filter(test).map((k) => findItem(k)!.name).join(', ');
      const need = (k: string) => p.want[k] === 'need';
      const rows = [['빌릴래요', names((k) => need(k) && p.choice[k] === 'borrow')], ['살래요', names((k) => need(k) && p.choice[k] === 'buy')], ['고민 중', names((k) => need(k) && (p.choice[k] ?? 'think') === 'think')], ['이미 있어요', names((k) => p.want[k] === 'have')]].filter(([, v]) => v);
      return (
        <section key={s.key}><h2>{s.name}</h2><p className="muted">{dateText(p.date)}, {fullName(findRegion(p.region)!)}</p>
          <dl className="mine">{rows.map(([a, b]) => <div key={a}><dt>{a}</dt><dd>{b}</dd></div>)}</dl>
          <div className="ds-actions"><Link className="Button_btn Button_md Button_outline" href={`/plan/${s.key}#record`}>이어서 정하기</Link>
            <button type="button" className="Button_btn Button_md Button_outline" onClick={() => { removePlan(s.key); load(); }}>지우기</button></div></section>
      );
    })}</>
  );
}
