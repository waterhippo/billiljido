import { mapUrl, sourceUrl, type Place } from '@/lib/data';
import { feeText } from '@/lib/verdict.mjs';

/** 접힌 곳도 첫 HTML에는 모두 들어 있다 */
export function PlaceList({ places, item, limit, saved, onSave }: { places: Place[]; item: string; limit: number; saved: string[]; onSave: (p: Place) => void }) {
  return (
    <ul className="places">{places.map((p, i) => {
      const s = p.items[item], map = mapUrl(p), old = p.asOf < '2026';
      return (
        <li key={p.id} hidden={i >= limit}>
          <div className="place-head"><h3>{p.name}</h3><b className="fee">{s.fee ? feeText(s.fee) : '요금 전화 확인'}</b></div>
          {s.models.length > 0 && <p>{s.models.slice(0, 6).join(', ')}{s.models.length > 6 && ` 외 ${s.models.length - 6}가지`}</p>}
          <p className="muted">{[s.qty && `${s.qty.toLocaleString('ko-KR')}개 보유`, p.days && `${p.days}일 대여`, p.hours, p.who && `대상 ${p.who}`].filter(Boolean).join(', ')}</p>
          {p.addr && <p className="muted">{p.addr}</p>}
          {p.note && <p className="muted">{p.note}</p>}
          <p className={old ? 'old' : 'muted'}><a href={sourceUrl(p.src)} target="_blank" rel="noreferrer">{p.asOf} 자료</a>{old && ', 방문 전 전화 확인'}</p>
          <div className="pair">
            {p.phone && <a className="Button_btn Button_md Button_primary" href={`tel:${p.phone}`}>전화 {p.phone}</a>}
            {map && <a className={`Button_btn Button_md ${p.phone ? 'Button_outline' : 'Button_primary'}`} href={map} target="_blank" rel="noreferrer">{p.phone ? '길 찾기' : '네이버 지도에서 찾기'}</a>}
            {!p.phone && !map && <a className="Button_btn Button_md Button_primary" href="https://www.eshare.go.kr" target="_blank" rel="noreferrer">공유누리에서 예약</a>}
            <button type="button" className="Button_btn Button_md Button_ghost" disabled={saved.includes(p.id)} onClick={() => onSave(p)}>{saved.includes(p.id) ? '적어 뒀습니다' : '대출카드에 적기'}</button>
          </div>
        </li>
      );
    })}</ul>
  );
}
