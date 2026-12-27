import type { CSSProperties } from 'react';
import { findRegion, type Region } from '@/lib/data';
import { AREAS, REST } from '@/lib/korea.mjs';

const BOX = { x: 105, y: -2, w: 140, h: 220 };
// 전국 화면에서 시도 이름을 놓는 자리. 수도권은 겹치지 않게 벌린다
const LABEL: Record<string, [number, number]> = {
  서울: [151, 31], 인천: [122, 49], 경기: [166, 52], 대전: [164, 91], 광주: [142, 133], 전남: [170, 152], 대구: [199, 114], 경북: [208, 86],
};
// 지도 밖으로 나가는 울릉은 동해 쪽 빈자리에 이름만 둔다
const ULLEUNG = 'gyeongbuk-ulleung';
const at = (key: string) => (key === ULLEUNG ? [222, 62] : AREAS[key].c);
const short = (n: string) => (n.length > 2 ? n.replace(/[시군구]$/, '') : n);

/** 고른 시도에서 대여처가 있는 지역이 모두 들어오게 맞춘다 */
function zoom(list: Region[]) {
  const b = list.filter((r) => r.key !== ULLEUNG).map((r) => AREAS[r.key].box);
  if (!b.length) return { z: 1, tx: 0, ty: 0 };
  const [x0, y0, x1, y1] = [Math.min(...b.map((v) => v[0])), Math.min(...b.map((v) => v[1])), Math.max(...b.map((v) => v[2])), Math.max(...b.map((v) => v[3]))];
  const z = Math.min((BOX.w * 1.05) / (x1 - x0), (BOX.h * 0.84) / (y1 - y0), 16);
  return { z, tx: BOX.x + BOX.w / 2 - ((x0 + x1) / 2) * z, ty: BOX.y + BOX.h / 2 - ((y0 + y1) / 2) * z };
}

export function KoreaMap({ regions, count, sido, region, onSido, onRegion, onReset }: {
  regions: Region[]; count: (r: Region) => number; sido: string | null; region: string | null;
  onSido: (s: string) => void; onRegion: (key: string) => void; onReset: () => void;
}) {
  const inside = sido ? regions.filter((r) => r.sido === sido) : [];
  const { z, tx, ty } = zoom(inside);
  const place = ([x, y]: number[]): CSSProperties => ({
    left: `${((x * z + tx - BOX.x) / BOX.w) * 100}%`, top: `${((y * z + ty - BOX.y) / BOX.h) * 100}%`,
  });
  const sum = (s: string) => regions.filter((r) => r.sido === s).reduce((n, r) => n + count(r), 0);
  const active = [...new Set(regions.map((r) => r.sido))];
  const on = new Set(regions.map((r) => r.key));
  return (
    <div className="map" role="group" aria-label={sido ? `${sido} 지도` : '전국 지도'}>
      <div className="map-in">
        <svg viewBox={`${BOX.x} ${BOX.y} ${BOX.w} ${BOX.h}`} aria-hidden>
          <g className="map-g" style={{ transform: `translate(${tx}px, ${ty}px) scale(${z})` }}>
            {Object.entries(REST).map(([s, d]) => <path key={s} d={d} className={`land${active.includes(s) ? ' near' : ''}`} onClick={active.includes(s) && s !== sido ? () => onSido(s) : undefined} />)}
            {Object.entries(AREAS).map(([k, a]) => (
              <path key={k} d={a.d} className={`land${on.has(k) ? ' has' : active.includes(findRegion(k)!.sido) ? ' near' : ''}${k === region ? ' now' : ''}`} onClick={on.has(k) ? () => onRegion(k) : undefined} />
            ))}
          </g>
        </svg>
        {!sido && active.map((s) => (
          <button key={s} type="button" className="pin" style={place(LABEL[s])} onClick={() => onSido(s)} aria-label={`${s} ${sum(s)}곳`}><b>{s}</b> {sum(s)}</button>
        ))}
        {/* 지역이 많으면 서로 가리지 않게 이름만 적는다 */}
        {inside.map((r) => (
          <button key={r.key} type="button" className={`pin${inside.length > 9 ? ' tight' : ''}`} style={place(at(r.key))} aria-pressed={r.key === region} onClick={() => onRegion(r.key)} aria-label={`${r.sido} ${r.name} ${count(r)}곳`}><b>{short(r.name)}</b>{inside.length <= 9 && ` ${count(r)}`}</button>
        ))}
      </div>
      {sido && <button type="button" className="map-back" onClick={onReset}>전국 보기</button>}
      {!regions.length && <p className="map-none">조건에 맞는 곳이 없습니다</p>}
    </div>
  );
}
