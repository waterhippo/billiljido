import type { AiItem } from '@/lib/ai';
import type { Item } from '@/lib/data';
import { PriceStrip } from './price-strip';
import { entityUrl, questionUrl, shopUrl } from '@/lib/links';

/** 살 사람을 위한 목록. 순서는 AI 답에 나온 횟수이고 판매량이나 품질이 아니다 */
const TREND = { new: '이번 주에 새로 나옴', up: '지난 3주보다 자주 나옴', down: '지난 3주보다 덜 나옴' };
export function BuyList({ item, data, panel, all, hidden, onMore }: { item: Item; data: AiItem; panel: number; all: boolean; hidden: boolean; onMore: () => void }) {
  const { of, list } = data.picks, limit = all ? Infinity : 5;
  return (
    <div hidden={hidden}>
      {data.price && <><h3 className="list-title">AI가 말한 가격대</h3><PriceStrip price={data.price} /></>}
      <h3 className="list-title">이번 주 AI가 추천한 {item.name} 브랜드·제품</h3>
      <p className="muted">최근 4주 답 {of}개에 많이 나온 순서이고, 매주 일요일에 새로 잽니다. 판매량이나 품질 순위가 아닙니다.</p>
      {list.length === 0 && <p className="empty">이번 주 답에는 이름이 나온 제품이 없습니다.</p>}
      <ol className="picks">{list.map((p, i) => (
        <li key={p.slug} hidden={i >= limit}>
          <div className="place-head"><h4>{p.name}</h4>{p.why?.price && <b className="fee">{p.why.price}</b>}</div>
          <p className="count"><span className="meter" aria-hidden>{Array.from({ length: panel }, (_, n) => <i key={n} className={n < p.ai ? 'on' : undefined} />)}</span>AI {panel}곳 중 {p.ai}곳이 추천{p.trend && <b className={p.trend}>{TREND[p.trend]}</b>}</p>
          <p className="muted">4주 답 {of}개 중 {p.month}개, 이번 주 {p.now}개</p>
          {p.why && <p>{p.why.text} <a className="muted" href={questionUrl(p.why.slug)}>{p.why.model}의 답</a></p>}
          <p className="pick-links"><a href={shopUrl(p.name)} target="_blank" rel="noreferrer">지금 가격 보기</a><a href={entityUrl(p.slug)} target="_blank" rel="noreferrer">GenRank 기록</a></p>
        </li>
      ))}</ol>
      {!all && list.length > 5 && <button type="button" className="Button_btn Button_md Button_outline more" onClick={onMore}>{list.length - 5}개 더 보기</button>}
      {data.tips.length > 0 && <div className="tips"><h3 className="list-title">사기 전에 따져 볼 것</h3>
        <dl>{data.tips.map((t) => <div key={t.title}><dt>{t.title}</dt><dd>{t.text} <a className="muted" href={questionUrl(t.slug)}>{t.model}의 답</a></dd></div>)}</dl></div>}
    </div>
  );
}
