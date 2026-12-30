import { findItem, findPlace, findRegion, fullName, placeName, weekText } from '@/lib/data';
import { entityUrl, questionUrl, shopUrl } from '@/lib/links';
import { LEVEL_TEXT } from '@/lib/match.mjs';
import type { PlanItem, Product } from '@/lib/plan';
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

/** 한 물건의 근거: 답에 나온 제품과 등록된 이름, 가격, 고르는 기준, 물어본 질문 */
/** 눌러 둔 제품이 추천에 어떻게 반영됐는지 한 줄로 알린다. spot은 지금 이 물건을 빌리라고 추천한 곳 */
function Favored({ product, spot }: { product: Product; spot?: string }) {
  const place = spot ? findPlace(spot) : null;
  if (!place) return <p className="muted favored" role="status">눌러 뒀지만 지금 추천한 곳에는 이 물건이 없어요. 아래에서 다른 곳을 골라&nbsp;보세요.</p>;
  return <p className="muted favored" role="status">{product.hits.some((h) => h.place === spot)
    ? <>이 제품이 있는 곳을 먼저 골랐어요. 지금 추천: <b>{place.name}</b></>
    : <>눌러 뒀지만 추천은 바뀌지 않았어요. 지금 추천: <b>{place.name}</b> (이 제품은 없어요)</>}</p>;
}

export function Evidence({ data, week, region, favor, spot, onFavor }: { data: PlanItem; week: string; region?: string; favor?: string; spot?: string; onFavor?: (name: string) => void }) {
  const item = findItem(data.key)!, named = data.products.filter((p) => p.level !== 'tip'), tips = data.products.filter((p) => p.level === 'tip');
  // 브랜드만 같은 것은 세지 않는다. 이름이 같거나 다른 버전인 것만 찾았다고 적는다
  const same = named.filter((p) => p.level === 'name' || p.level === 'version'), here = region ? same.filter((p) => p.hits.some((h) => findPlace(h.place)!.regions.includes(region))).length : 0;
  /** 고른 지역에 이 제품을 가진 곳이 있어야 "먼저"가 뜻이 있다 */
  const lent = (p: Product) => !region || p.hits.some((h) => findPlace(h.place)!.regions.includes(region));
  return (
    <div className="evidence">
      {named.length > 0 ? <><h4>AI가 말한 이름, 대여 목록에도 있어요</h4>
        {same.length > 0 && <p className="muted">AI 답 {data.answers}개에 나온 이름 {data.named}개 중 <b>{same.length}개</b>를 대여 목록에서 찾았어요.{here > 0 && ` ${fullName(findRegion(region!)!)}에는 ${here}개가 있어요.`}</p>}
        <div className="folds">{named.slice(0, 6).map((p, i) => (
          <details key={`${p.name} ${i}`} open={i === 0}>
            <summary><b>{p.name} <small>답 {p.answers}개{p.slug && data.month[p.slug] != null && `, 최근 4주 ${data.month[p.slug]}번`}</small></b><span>{LEVEL_TEXT[p.level]}</span></summary>
            {p.why && <Speech model={p.why.model}>{p.why.text}</Speech>}
            <Found product={p} region={region} />
            {p.level === 'brand' && <p className="muted">같은 브랜드이지만, AI가 말한 바로 그 제품인지는 알 수&nbsp;없어요.</p>}
            {onFavor && !lent(p) && <p className="muted">{fullName(findRegion(region!)!)}에는 이 제품을 빌려주는 곳이 없어요.</p>}
            {onFavor && lent(p) && favor === p.name && <Favored product={p} spot={spot} />}
            <div className="ds-actions">
              {onFavor && lent(p) && <button type="button" className="toggle ds-key" aria-pressed={favor === p.name} onClick={() => onFavor(p.name)}>{favor === p.name ? '먼저 보기 풀기' : '이 제품 있는 곳 먼저'}</button>}
              {p.slug && <a className="Button_btn Button_md Button_outline" href={entityUrl(p.slug)} target="_blank" rel="noreferrer">GenRank.com 보기</a>}
            </div>
          </details>
        ))}</div></>
        : <p>AI가 말한 제품은 대여 목록에 없지만, 쓰임새가 같은 {item.name}{item.josa} 빌릴 수&nbsp;있어요.</p>}
      {tips.map((t) => <div key={t.name}><h4>AI가 말한 기준에 맞는 물건도 있어요</h4>
        <Speech model={t.why!.model}><strong>{t.name}</strong>{t.why!.text}</Speech><Found product={t} region={region} /></div>)}
      {data.price && <><h4>사면 얼마쯤 할까요?</h4><PriceStrip price={data.price} /></>}
      {data.absent.length > 0 && <details className="folds plain"><summary><b>대여 목록에 없는 추천 제품</b></summary>
        {data.absent.map((a) => <div key={a.name}><h4>{a.name}</h4><Speech model={a.why!.model}>{a.why!.text} <a href={shopUrl(a.name)} target="_blank" rel="noreferrer">지금 가격 보기</a></Speech></div>)}</details>}
      {data.mentions.map((m) => <div key={m.model}><h4>빌리는 방법을 말한 답도 있어요</h4><Speech model={m.model}>{m.quote} <a href={questionUrl(m.slug)} target="_blank" rel="noreferrer">전체 답 보기</a></Speech></div>)}
      <h4>AI에게 이렇게 물었어요</h4>
      <ul className="asked">{data.questions.map((q) => <li key={q.slug}><a href={questionUrl(q.slug)} target="_blank" rel="noreferrer">{q.text}</a></li>)}</ul>
      <p className="source">출처: GenRank.com {weekText(week)}, 답 {data.answers}개</p>
    </div>
  );
}
