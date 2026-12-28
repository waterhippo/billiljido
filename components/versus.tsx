/** 사면 얼마, 빌리면 얼마. 모르는 값은 모른다고 적는다 */
export function Versus({ buy, buyNote, rent, rentNote, bar }: { buy: string | null; buyNote: string; rent: string | null; rentNote: string; bar?: { buy: number; low: number; high: number } | null }) {
  // 빌리는 값 막대는 사는 값에 견준 길이. 너무 짧아도 보이게 한다
  const part = bar ? Math.min(100, Math.max(3, Math.round((bar.high / bar.buy) * 100))) : 0;
  return (
    <dl className="versus">
      <div><dt>사면</dt><dd>{buy ?? '가격을 몰라요'}</dd>{bar && <i className="gauge" aria-hidden><i style={{ width: '100%' }} /></i>}<small>{buyNote}</small></div>
      <div className="on"><dt>빌리면</dt><dd>{rent ?? '전화로 확인'}</dd>{bar && <i className="gauge" aria-hidden><i style={{ width: `${part}%` }} /></i>}<small>{rentNote}</small></div>
    </dl>
  );
}
