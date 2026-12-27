import type { AiItem } from '@/lib/ai';
import { weekText, type Item } from '@/lib/data';
import { categoryUrl, entityUrl, questionUrl } from '@/lib/links';
import { won } from '@/lib/verdict.mjs';

export type Total = { answers: number; mentions: number; panel: number };

/** 이번 주 답 전부를 점 하나씩으로. 색칠한 점이 빌리라고 한 답이다 */
export function AskedAi({ total, week }: { total: Total; week: string }) {
  return (
    <section className="asked" id="ai">
      <h2>AI에게 뭘 살지 물으면,<br />답 {total.answers}개 중 <em>{total.mentions}개만</em> 빌리라고 합니다</h2>
      <div className="dots" aria-hidden>{Array.from({ length: total.answers }, (_, i) => <i key={i} className={i < total.mentions ? 'on' : undefined} />)}</div>
      <p className="legend"><span><i className="on" /> 빌리는 방법을 말한 답 {total.mentions}개</span><span><i /> 빌리라는 말이 없던 답 {total.answers - total.mentions}개</span></p>
      <p>GenRank.com은 ChatGPT, Gemini, Claude, 네이버 같은 AI 서비스 {total.panel}곳에 매주 같은 질문을 하고 답을 모읍니다. 빌릴지도는 그 답에서 살 때 드는 값과 많이 추천한 제품을 읽고, AI가 빠뜨린 동네 대여처를 옆에 놓습니다.</p>
      <p className="muted">{weekText(week)}, 물건 12종의 추천 질문, 다음 측정이 끝나면 자동으로 바뀝니다. 출처: <a href="https://www.genrank.com/ko-kr">GenRank.com</a></p>
    </section>
  );
}

/** 고른 물건 하나를 영수증처럼 풀어 보여 준다 */
export function Evidence({ item, data, week, rent, low, where }: { item: Item; data: AiItem; week: string; rent: string; low: number | null; where: string }) {
  if (!data.answers) return <section className="proof"><h2>{item.name}, 이렇게 따져 봤습니다</h2><p>이번 측정에는 {item.name} 추천을 물은 답이 없습니다.</p></section>;
  const price = data.price?.median ?? null;
  return (
    <section className="proof">
      <h2>{item.name}, 이렇게 따져 봤습니다</h2>
      <div className="proof-grid">
        <dl className="receipt">
          <div><dt>AI 답에 적힌 값<small>{data.price ? `가격 ${data.price.count}개의 가운데값, 절반은 ${won(data.price.low)}~${won(data.price.high)}` : '적힌 가격이 5개가 안 됩니다'}</small></dt><dd>{price ? won(price) : '모름'}</dd></div>
          <div><dt>{where}에서 빌리는 값<small>공공 대여처 목록</small></dt><dd>{rent}</dd></div>
          {price != null && low != null && price > low && <div className="sum"><dt>한 번 빌려 쓰면</dt><dd>최대 {won(price - low)} 덜 씁니다</dd></div>}
          <p className="muted">{weekText(week)}, 출처: <a href={categoryUrl(item.category)}>GenRank.com</a></p>
        </dl>
        <div>
          <h3>{data.mentions.length ? `답 ${data.answers}개 중 ${data.mentions.length}개가 빌리라고 했습니다` : `답 ${data.answers}개 모두 빌리라는 말은 없었습니다`}</h3>
          {data.mentions.map((m, i) => (
            <figure key={i} className="quote"><blockquote>{m.quote}</blockquote>
              <figcaption>{m.model}의 답. <a href={questionUrl(m.slug)}>GenRank에서 원문 보기</a></figcaption></figure>
          ))}
          <h3>AI에게 물은 말</h3>
          <ul className="lines">{data.questions.map((q) => <li key={q.slug}><a href={questionUrl(q.slug)}>{q.text}</a> <span className="muted">답 {q.answers}개</span></li>)}</ul>
          {data.same.length > 0 && <><h3>AI가 추천한 이름인데, 빌릴 수도 있습니다</h3>
            <ul className="lines">{data.same.map((s) => <li key={s.slug}><a href={entityUrl(s.slug)}>{s.name}</a> <span className="muted">{s.where}, 목록 이름 “{s.model}”</span></li>)}</ul></>}
        </div>
      </div>
    </section>
  );
}
