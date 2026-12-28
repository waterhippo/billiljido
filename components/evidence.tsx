import { findItem, findPlace, placeName } from '@/lib/data';
import { entityUrl, questionUrl, shopUrl } from '@/lib/links';
import { LEVEL_TEXT } from '@/lib/match.mjs';
import type { PlanItem, Product } from '@/lib/plan';
import { ChatRoom } from './chat-room';
import { PriceStrip } from './price-strip';
import { Speech } from './speech';

/** 고른 지역의 곳이 먼저. 같은 곳에 여러 모델이 있으면 모두 적는다 */
function Found({ product, region }: { product: Product; region?: string }) {
  const by = Map.groupBy(product.hits, (h) => h.place), inside = (id: string) => Number(!!region && findPlace(id)!.regions.includes(region));
  const list = [...by].sort(([a], [b]) => inside(b) - inside(a));
  return (
    <ul className="found">{list.slice(0, 4).map(([id, hits]) => <li key={id}><b>{hits.slice(0, 3).map((h) => h.model).join(', ')}{hits.length > 3 && ` 외 ${hits.length - 3}가지`}</b><span>{placeName(findPlace(id)!)}</span></li>)}
      {list.length > 4 && <li><span>이 밖에 {list.length - 4}곳에 더 있어요</span></li>}</ul>
  );
}

/** 한 물건의 근거: 실제 질문, 답에 나온 제품, 등록된 이름, 가격, 고르는 기준 */
export function Evidence({ data, week, region, favor, onFavor }: { data: PlanItem; week: string; region?: string; favor?: string; onFavor?: (name: string) => void }) {
  const item = findItem(data.key)!, named = data.products.filter((p) => p.level !== 'tip'), tips = data.products.filter((p) => p.level === 'tip');
  return (
    <div className="evidence">
      <ChatRoom week={week} href={questionUrl(data.questions[0].slug)}>
        {data.questions.map((q) => <p className="ask" key={q.slug}><a href={questionUrl(q.slug)} target="_blank" rel="noreferrer">{q.text}</a></p>)}
        {named[0]?.why && <Speech model={named[0].why.model}><strong>{named[0].name}</strong>{named[0].why.text}</Speech>}
        <p className="room-count">AI 답 {data.answers}개를 모았어요. 질문을 누르면 전체 답을 볼 수&nbsp;있어요.</p>
      </ChatRoom>
      {named.length > 0 ? <><h4>답에 나온 이름을 대여 목록에서 찾았어요</h4>
        <div className="folds">{named.slice(0, 6).map((p, i) => (
          <details key={p.name} open={i === 0}>
            <summary><b>{p.name} <small>답 {p.answers}개</small></b><span>{LEVEL_TEXT[p.level]}</span></summary>
            {p.why && <Speech model={p.why.model}>{p.why.text}</Speech>}
            <Found product={p} region={region} />
            {p.level === 'brand' && <p className="muted">같은 브랜드이지만, AI가 말한 바로 그 제품인지는 알 수&nbsp;없어요.</p>}
            <div className="ds-actions">
              {onFavor && <button type="button" className="toggle ds-key" aria-pressed={favor === p.name} onClick={() => onFavor(p.name)}>이 제품 있는 곳 먼저</button>}
              {p.slug && <a className="Button_btn Button_md Button_outline" href={entityUrl(p.slug)} target="_blank" rel="noreferrer">GenRank.com 보기</a>}
            </div>
          </details>
        ))}</div></>
        : <p>AI가 말한 제품은 대여 목록에 없지만, 쓰임새가 같은 {item.name}{item.josa} 빌릴 수&nbsp;있어요.</p>}
      {tips.map((t) => <div key={t.name}><h4>AI가 말한 기준에 맞는 물건도 있어요</h4>
        <Speech model={t.why!.model}><strong>{t.name}</strong>{t.why!.text}</Speech><Found product={t} region={region} /></div>)}
      {data.price && <><h4>사면 얼마쯤 할까요?</h4><PriceStrip price={data.price} /></>}
      {!data.price && <p className="muted">이번 주 답에는 믿고 셈할 만큼 가격이 적혀 있지&nbsp;않아서, 사는 가격은 비워&nbsp;뒀어요.</p>}
      {data.absent.length > 0 && <details className="folds plain"><summary><b>대여 목록에 없는 추천 제품</b></summary>
        {data.absent.map((a) => <div key={a.slug}><h4>{a.name}</h4><Speech model={a.why!.model}>{a.why!.text} <a href={shopUrl(a.name)} target="_blank" rel="noreferrer">지금 가격 보기</a></Speech></div>)}</details>}
      {data.mentions.map((m) => <div key={m.model}><h4>빌리는 방법을 말한 답도 있어요</h4><Speech model={m.model}>{m.quote} <a href={questionUrl(m.slug)} target="_blank" rel="noreferrer">전체 답 보기</a></Speech></div>)}
    </div>
  );
}
