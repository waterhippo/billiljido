import type { AiItem } from '@/lib/ai';
import type { Item } from '@/lib/data';
import { PriceStrip } from './price-strip';
import { Speech } from './speech';
import { entityUrl, questionUrl, shopUrl } from '@/lib/links';

/** 살 사람을 위한 도움말: 가격대, 고르는 기준, 살펴볼 제품. 순위를 매기지 않는다 */
export function BuyList({ item, data, all, onMore }: { item: Item; data: AiItem; all: boolean; onMore: () => void }) {
  const list = data.picks, limit = all ? Infinity : 5;
  const asked = data.questions.filter((q) => data.tips.some((t) => t.slug === q.slug));
  return (
    <>
      {data.price && <section><h3>얼마쯤 할까요?</h3><PriceStrip price={data.price} /></section>}
      {asked.length > 0 && <section><h3>어떤 걸 고를까요?</h3>
        {asked.map((q) => <div className="chat" key={q.slug}>
          <p className="ask">{q.text}</p>
          {data.tips.filter((t) => t.slug === q.slug).map((t) => <Speech key={t.title} model={t.model}><strong>{t.title}</strong>{t.text}</Speech>)}
          <a className="more-link" href={questionUrl(q.slug)} target="_blank" rel="noreferrer">GenRank.com에서 전체 답 보기</a>
        </div>)}</section>}
      <section><h3>살펴볼 만한 제품</h3>
        {list.length === 0 ? <p>이번 주에는 AI가 말한 제품이 없어요.</p> : <p className="muted">AI에게 {item.name} 추천을 물었을 때 자주 나온 브랜드와 제품이에요. 판매량이나 품질 순위는&nbsp;아니에요.</p>}
        <div className="folds">{list.map((p, i) => {
          const rent = data.same.find((s) => s.slug === p.slug);
          return (
            <details key={p.slug} name="pick" hidden={i >= limit}>
              <summary><b>{p.name}</b><span>{p.why?.price ?? (rent && '빌릴 수\u00a0있어요')}</span></summary>
              {p.why && <Speech model={p.why.model}>{p.why.text}</Speech>}
              {p.month != null && <p className="muted">최근 4주 AI 답에 {p.month}번 나왔고, 이번 주에는 답 {p.now}개에 나왔어요.</p>}
              {rent && <p>사기&nbsp;전에 빌려서 써 보세요. {rent.where}에서 빌릴 수&nbsp;있어요.</p>}
              <div className="ds-actions"><a className="Button_btn Button_md Button_primary" href={shopUrl(p.name)} target="_blank" rel="noreferrer">지금 가격 보기</a>
                <a className="Button_btn Button_md Button_outline" href={entityUrl(p.slug)} target="_blank" rel="noreferrer">GenRank.com 보기</a></div>
            </details>
          );
        })}</div>
        {!all && list.length > 5 && <button type="button" className="Button_btn Button_md Button_outline more" onClick={onMore}>{list.length - 5}개 더 보기</button>}
      </section>
    </>
  );
}
