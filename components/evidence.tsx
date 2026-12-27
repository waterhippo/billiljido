import type { AiItem } from '@/lib/ai';
import { weekText, type Item } from '@/lib/data';
import { categoryUrl, entityUrl, questionUrl } from '@/lib/links';
import { won } from '@/lib/verdict.mjs';

export type Total = { answers: number; mentions: number; panel: number };
const AI: [string, string][] = [['claude', 'Claude'], ['gemini', 'Gemini'], ['gpt', 'ChatGPT'], ['google-ai-overview', '구글 AI 개요'], ['naver-ai-mode', '네이버 AI탭'], ['naver-ai-overview', '네이버 AI 브리핑']];
const aiName = (id: string) => AI.find(([k]) => id.includes(k))?.[1] ?? id.split('/').pop()!;
/** 쇼핑몰식 긴 이름은 앞부분만 */
const brief = (n: string) => (n.length > 22 ? `${n.slice(0, 21).trim()}…` : n);

type Rent = { place: string; where: string; fee: string; days?: number } | null;

/** 질문 하나와 AI들의 답을 대화창으로, 옆에는 살지 빌릴지 정하는 숫자 */
export function Evidence({ item, data, total, week, rent, low, best, turn, onBuy }: {
  item: Item; data: AiItem; total: Total; week: string; rent: string; low: number | null; best: Rent; turn: number | null; onBuy: () => void;
}) {
  const price = data.price?.median ?? null, chat = data.chat, top = data.picks.list.slice(0, 5);
  const borrow = chat?.replies.filter((r) => r.borrow).length ?? 0;
  return (
    <section className="proof" id="ai">
      <h2>{top[0] ? <>AI가 가장 많이 추천한 {item.name}, <em>{top[0].name}</em></> : <>{item.name}, AI에게 먼저 물어봤습니다</>}</h2>
      <p className="muted">{weekText(week)}, 출처: <a href={categoryUrl(item.category)}>GenRank.com</a>. 매주 AI 서비스 {total.panel}곳에 같은 질문을 하고 모은 답입니다.{top[0] && ` 가장 많이 추천한 제품은 최근 4주 답 ${data.picks.of}개로 셌습니다.`}</p>
      <div className="proof-grid">
        <div className="chat">
          {chat ? <>
            <p className="ask">{chat.text}</p>
            {chat.replies.map((r) => (
              <div key={r.ai} className="reply"><b>{aiName(r.ai)}</b>
                <p>{r.names.length ? <>{r.names.map(brief).join(', ')}{r.more > 0 && ` 외 ${r.more}개`}</> : '이름을 말한 제품이 없습니다'}{r.borrow && <strong>빌리는 방법도 말함</strong>}</p></div>
            ))}
            <div className="reply ours"><b>빌릴지도</b>
              <p>{best ? <>{best.where} {best.place}에서 빌릴 수 있어요. <strong>{best.fee}</strong>{best.days ? `, ${best.days}일 동안 쓸 수 있습니다.` : '.'}</> : '고른 조건으로 빌릴 수 있는 곳은 아직 못 찾았습니다.'}</p></div>
            <p className="muted">AI 답에서 추천한 이름만 옮겼습니다. <a href={questionUrl(chat.slug)}>GenRank에서 답 전체 보기</a></p>
          </> : <p>이번 측정에는 {item.name} 추천을 물은 답이 없습니다.</p>}
        </div>

        <div className="facts">
          <h3>빌릴까, 살까</h3>
          <dl className="versus">
            <div className="us"><dt>빌리면</dt><dd>{rent}</dd></div>
            <div><dt>사면</dt><dd>{price ? won(price) : '값 모름'}</dd></div>
          </dl>
          <p>{turn ? <>한 번 요금이 가장 비싼 물건으로 쳐도, <b>{turn}번</b>은 빌려야 사는 값과 같아집니다.</>
            : price != null && low === 0 ? <>무료로 빌리면 <b>{won(price)}</b>을 아낍니다. 매달 쓴다면 사는 편이 편합니다.</>
            : '요금이나 사는 값을 몰라 몇 번부터 사는 게 이득인지는 계산하지 못했습니다.'}
            {chat && ` 이 질문에 답한 AI ${chat.replies.length}곳 가운데 빌리는 방법을 말한 곳은 ${borrow ? `${borrow}곳입니다.` : '없습니다.'}`}</p>

          {top.length > 0 && <>
            <h3>산다면, AI가 많이 추천한 제품</h3>
            <ol className="bars">{top.map((p) => (
              <li key={p.slug}>
                <a href={entityUrl(p.slug)}>{p.name}</a><span>{Math.round((p.month / data.picks.of) * 100)}% <small>{data.picks.of}개 중 {p.month}개</small></span>
                <i aria-hidden><i style={{ width: `${(p.month / data.picks.of) * 100}%` }} /></i></li>
            ))}</ol>
            <p className="muted">막대 전체가 최근 4주 동안 받은 답 {data.picks.of}개이고, 칠한 만큼이 그 제품을 추천한 답입니다. 판매량이나 품질 순위가 아닙니다.</p>
            <button type="button" className="Button_btn Button_md Button_outline" onClick={onBuy}>가격대와 고르는 기준 보기</button>
          </>}
        </div>
      </div>

      {(data.mentions.length > 0 || data.same.length > 0) && <div className="proof-more">
        {data.mentions.length > 0 && <div><h3>빌리라고 한 답</h3>
          {data.mentions.map((m, i) => (
            <figure key={i} className="quote"><blockquote>{m.quote}</blockquote>
              <figcaption>{m.model}의 답. <a href={questionUrl(m.slug)}>GenRank에서 원문 보기</a></figcaption></figure>
          ))}</div>}
        {data.same.length > 0 && <div><h3>AI가 추천한 이름인데, 빌릴 수도 있습니다</h3>
          <ul className="lines">{data.same.map((s) => <li key={s.slug}><a href={entityUrl(s.slug)}>{s.name}</a> <span className="muted">{s.where}, 목록 이름 “{s.model}”</span></li>)}</ul></div>}
      </div>}
      <p className="muted total">이번 주 물건 12종의 답 {total.answers}개를 다 읽어 보니 빌리는 방법을 말한 답은 {total.mentions}개였습니다.</p>
    </section>
  );
}
