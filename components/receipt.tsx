'use client';
import { useState } from 'react';
import { dateText, placeName, sourceName, weekText, type Place } from '@/lib/data';
import type { Lead } from '@/lib/genrank';
import { drawReceipt, type Paper } from '@/lib/receipt-image';
import { feesText, rangeText, receiptOf } from '@/lib/receipt.mjs';
import { saidText } from '@/lib/said';
import { feeText, won } from '@/lib/verdict.mjs';

export type Line = { key: string; name: string; choice: string; place: Place | null; price: number | null };
const plain = (s: string) => s.replaceAll('\u00a0', ' ');

/** 화면의 영수증과 저장하는 그림이 같은 내용을 쓴다 */
export function paperOf(items: Line[], situation: string, date: string, week: string, lead: Lead): Paper {
  const r = receiptOf({ items });
  const price = (i: Line): [string, string] => [i.name, i.price ? `AI가 말한 가격 ${won(i.price)}쯤` : '사는 가격은 아직 몰라요'];
  const groups: Paper['groups'] = [
    ...r.places.map((p: Place) => ({ name: `빌릴래요, ${placeName(p)}`, rows: r.borrow.filter((i: Line) => i.place!.id === p.id).map((i: Line): [string, string] => [i.name, feeText(p.items[i.key].fee)]) })),
    { name: '살래요', rows: r.buy.map(price) }, { name: '아직 못 찾았어요', rows: r.lost.map(price) }, { name: '필요 없어요', rows: r.skip.map((i: Line): [string, string] => [i.name, '']) },
  ].filter((g) => g.rows.length);
  const sums: Paper['sums'] = [], fees = feesText(r.fees);
  if (fees) sums.push([r.fees.known.length < r.borrow.length ? `${r.borrow.length}개 중 요금을 아는 ${r.fees.known.length}개` : `${r.borrow.length > 1 ? `${r.borrow.length}개 모두 ` : ''}한 번씩 빌리면`, fees]);
  if (r.diff.range) sums.push([r.compared.length < r.borrow.length ? `예상 차이 (${r.borrow.length}개 중 ${r.compared.length}개만 비교)` : '예상 차이', rangeText(r.diff.range)]);
  return {
    title: '사지 않은 영수증', sub: `${situation}, ${plain(dateText(date))}`, headline: r.headline, groups, sums,
    notes: [
      ...(r.diff.range ? [`예상 차이는 ${r.compared.join(', ')}만 견준 값이에요. AI 답에 적힌 가격의 가운데값에서 한 번 빌리는 요금을 뺐고, 실제 가격은 다를 수 있어요.`] : []),
      ...[...Map.groupBy(r.left as { name: string; text: string }[], (l) => l.text)].map(([text, list]) => `${list.map((l) => l.name).join(', ')}: ${text}. 그래서 견주지 않았어요.`),
      ...(r.borrow.length ? ['빌리기 전 계획이에요. 물건이 남아 있는지 전화로 확인하세요.'] : []),
    ],
    // 무엇을 보고 정했는지: 질문과 측정 주, 대여 목록의 파일 번호와 기준일
    proof: [`GenRank.com 질문 “${lead.text}” ${plain(weekText(lead.week))}, ${saidText(lead)}`,
      ...r.places.map((p: Place) => `${p.name} 보유 목록: ${sourceName(p.src)}, ${p.asOf} 기준`)],
    source: `출처: GenRank.com ${plain(weekText(week))}, 공공데이터포털, 공유누리`,
  };
}

export function Receipt({ paper, date }: { paper: Paper; date: string }) {
  const [note, setNote] = useState('');
  async function save() {
    try {
      const f = new File([await drawReceipt(paper)], `빌릴지도-영수증-${date}.png`, { type: 'image/png' }), url = URL.createObjectURL(f), a = document.createElement('a');
      a.href = url; a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(url), 4000);
      setNote('영수증을 그림으로 저장했어요.');
    } catch { setNote('그림을 만들지 못했어요. 화면을 캡처해 주세요.'); }
  }
  return (
    <>
      <div className="receipt">
        <h1>{paper.title}</h1><p className="muted">{paper.sub}</p><p className="receipt-head">{paper.headline}</p>
        {paper.groups.map((g) => <section key={g.name}><h3>{g.name}</h3><dl>{g.rows.map(([a, b]) => <div key={a}><dt>{a}</dt><dd>{b}</dd></div>)}</dl></section>)}
        {paper.sums.length > 0 && <section className="receipt-sum"><dl>{paper.sums.map(([a, b]) => <div key={a}><dt>{a}</dt><dd>{b}</dd></div>)}</dl></section>}
        {paper.notes.length > 0 && <section>{paper.notes.map((n) => <p className="muted" key={n}>{n}</p>)}</section>}
        <section><h3>근거</h3>{paper.proof.map((n) => <p className="muted" key={n}>{n}</p>)}<p className="receipt-source">{paper.source}</p></section>
      </div>
      <button type="button" className="Button_btn Button_md Button_outline more" onClick={save}>영수증 그림으로 저장</button>
      <p className="muted" role="status">{note}</p>
    </>
  );
}
