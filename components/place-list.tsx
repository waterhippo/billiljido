import { bookUrl, mapUrl, sourceUrl, type Place } from '@/lib/data';
import { bringText } from '@/lib/bring';
import { feeText } from '@/lib/verdict.mjs';

/** 한 곳씩 펼쳐 본다. 접힌 곳도 첫 HTML에는 모두 들어 있다 */
export function PlaceList({ places, item, limit }: { places: Place[]; item: string; limit: number }) {
  return (
    <div className="folds">{places.map((p, i) => {
      const s = p.items[item], bring = bringText(p, [item]), days = s.days ?? p.days, map = mapUrl(p), old = p.asOf < '2026';
      return (
        <details key={p.id} name="place" open={i === 0} hidden={i >= limit}>
          <summary><b>{p.name}</b><span>{s.fee ? feeText(s.fee) : '요금은 전화로 확인'}</span></summary>
          {s.models.length > 0 && <p>{s.models.slice(0, 6).join(', ')}{s.models.length > 6 && ` 외 ${s.models.length - 6}가지`}</p>}
          <p className="muted">{[s.qty && `${s.qty.toLocaleString('ko-KR')}개`, days && `${days}일 동안 대여`, p.hours, p.who ? `대상: ${p.who}` : s.live && '사는 곳 조건 있음', bring && `챙길 것: ${bring}`].filter(Boolean).join(', ')}</p>
          {p.addr && <p className="muted">{p.addr}</p>}
          {p.note && <p className="muted">{p.note}</p>}
          <p className={old ? 'old' : 'muted'}><a href={sourceUrl(p.src)} target="_blank" rel="noreferrer">{p.asOf} 기준 정보</a>{old && `, 바뀌었을 수 있으니 ${p.phone ? '전화로' : '가기 전에'} 확인하세요`}</p>
          <div className="ds-actions">
            {p.phone && <a className="Button_btn Button_md Button_primary" href={`tel:${p.phone}`}>전화 {p.phone}</a>}
            {map && <a className={`Button_btn Button_md ${p.phone ? 'Button_outline' : 'Button_primary'}`} href={map} target="_blank" rel="noreferrer">길 찾기</a>}
            {p.web && <a className="Button_btn Button_md Button_outline" href={p.web} target="_blank" rel="noreferrer">인터넷으로 예약하기</a>}
            {s.web && <a className="Button_btn Button_md Button_outline" href={bookUrl(s.web)} target="_blank" rel="noreferrer">공유누리에서 보기</a>}
          </div>
        </details>
      );
    })}</div>
  );
}
