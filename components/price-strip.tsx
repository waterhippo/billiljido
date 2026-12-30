import type { AiItem } from '@/lib/ai';
import { won } from '@/lib/verdict.mjs';

/** AI 답에 적힌 가격을 한 줄에 점으로. 띠는 가운데 절반, 세로선은 가운데값 */
export function PriceStrip({ price }: { price: NonNullable<AiItem['price']> }) {
  // 아주 비싼 한두 개 때문에 나머지가 뭉치지 않게 가운데 절반의 2.5배에서 자르고, 자른 수를 적는다
  const max = Math.min(price.list.at(-1)!, price.high * 2.5), inside = price.list.filter((n) => n <= max), cut = price.list.length - inside.length;
  const at = (n: number) => `${(n / max) * 100}%`;
  const mid = price.median / max;
  // 가까운 값은 한 칸에 모아 위로 쌓는다. 겹치면 몇 개인지 셀 수 없다
  const STEPS = 32, stacks = new Map<number, number>();
  const dots = inside.map((n) => { const col = Math.round((n / max) * STEPS), row = stacks.get(col) ?? 0; stacks.set(col, row + 1); return { n, col, row }; });
  const mean = (col: number) => { const g = dots.filter((d) => d.col === col); return g.reduce((s, d) => s + d.n, 0) / g.length; };
  const tall = Math.max(3, ...stacks.values()) * 11 + 6;
  return (
    <figure className="strip">
      <figcaption>AI가 알려 준 가격은 보통 <b>{won(price.low)}~{won(price.high)}</b>이에요</figcaption>
      <div className="strip-plot" style={{ height: tall + 26 }} aria-hidden>
        <span className="strip-mid" style={{ left: at(price.median), transform: `translateX(${mid < 0.2 ? '-10%' : mid > 0.8 ? '-90%' : '-50%'})` }}>중간 가격 {won(price.median)}</span>
        <i className="band" style={{ left: at(price.low), width: `${((price.high - price.low) / max) * 100}%` }} />
        <i className="line" style={{ left: at(price.median) }} />
        {dots.map((d, i) => <i key={i} className="pt" style={{ left: at(mean(d.col)), bottom: 4 + d.row * 11 }} title={won(d.n)} />)}
      </div>
      <div className="strip-axis" aria-hidden><span>0원</span><span>{won(Math.round(max))}</span></div>
      <p className="muted">점 하나가 AI가 말한 가격 하나예요. {price.from ? `AI 답 ${price.from}개에서 나온 ` : '모두 '}{price.count}개{cut > 0 ? `이고, 훨씬 비싼 ${cut}개는 그림에서 뺐어요` : '예요'}. 지금 가격은 다를 수 있으니 사기&nbsp;전에 확인하세요.</p>
    </figure>
  );
}
