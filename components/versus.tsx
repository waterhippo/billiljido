import { findItem } from '@/lib/data';
import type { Cost } from '@/lib/plan';
import { won } from '@/lib/verdict.mjs';

const span = ([a, b]: number[]) => (b === 0 ? '무료' : a === b ? won(a) : `${won(a)}~${won(b)}`);
/** 두 값을 다 아는 물건끼리만 견준다. 전부 빌리는 요금은 섞이지 않게 따로 적는다 */
export function Versus({ cost }: { cost: Cost }) {
  const { keys, total, buy, rent, range, all, partial, fees } = cost;
  // 막대는 사는 값에 견준 길이. 너무 짧아도 보이게 한다
  const part = range && rent[1] ? Math.min(100, Math.max(3, Math.round((rent[1] / buy) * 100))) : 0;
  return (
    <div className="versus">
      {range && <>
        <p>{total > 1 ? <><b>{keys.map((k) => findItem(k)!.name).join(', ')}</b>{keys.length < total ? `만 견줬어요. ${total}개 중 ${keys.length}개만 두 값을 모두 알아요.` : '를 모두 견줬어요.'}</> : '한 번 쓸 때를 견줬어요.'}</p>
        <dl>
          <div><dt>사면</dt><dd>약 {won(buy)}</dd><i className="gauge" aria-hidden><i style={{ width: '100%' }} /></i></div>
          <div className="on"><dt>빌리면</dt><dd>{span(rent)}</dd><i className="gauge" aria-hidden><i style={{ width: `${part}%` }} /></i></div>
        </dl>
        <p className="muted">사는 값은 AI 답에 적힌 가격의 가운데값이에요.</p>
      </>}
      {(!range || keys.length < total) && <p className="versus-all"><span>{total > 1 ? (partial && all ? `${total}개 중 요금을 아는 ${fees.known.length}개 빌리면` : `${total}개 모두 한 번씩 빌리면`) : '한 번 빌리면'}</span><b>{all ?? '전화로 확인'}</b></p>}
    </div>
  );
}
