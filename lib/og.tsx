import { ImageResponse } from 'next/og';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { AREAS, REST } from './korea.mjs';
import { REGIONS } from './regions.mjs';
/** 로고 파일을 그림 안에 넣을 수 있는 주소로 */
export const svgUri = async (name: 'logo' | 'symbol') => `data:image/svg+xml;base64,${(await readFile(join(process.cwd(), `public/brand/${name}.svg`))).toString('base64')}`;
export const size = { width: 1200, height: 630 };
/** 지도를 곁들인 공유 그림. 색은 디자인시스템 라이트 토큰 값(og 렌더러는 CSS 변수를 못 읽는다). */
export async function og(title: string, line: string, on: string[] = REGIONS.map((r) => r.key)) {
  const font = await readFile(join(process.cwd(), 'assets/Pretendard-Bold.otf'));
  const sidos = new Set(REGIONS.filter((r) => on.includes(r.key)).map((r) => r.sido));
  const tint = (s: string) => (sidos.has(s) ? '#dddcff' : '#e2e2ea');
  return new ImageResponse(
    <div style={{ width: '100%', height: '100%', display: 'flex', justifyContent: 'space-between', background: '#f7f7fa', padding: '64px 72px', fontFamily: 'P', color: '#1d1d25' }}>
      <div style={{ width: 720, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
        <img src={await svgUri('logo')} alt="" width={222} height={60} />
        <div style={{ display: 'flex', flexDirection: 'column', fontSize: 74, lineHeight: 1.25, letterSpacing: -2, wordBreak: 'keep-all' }}>{title.split('\n').map((t) => <div key={t}>{t}</div>)}</div>
        <div style={{ display: 'flex', flexDirection: 'column', fontSize: 28, lineHeight: 1.4, color: '#5b5b6b' }}>{line.split('\n').map((t) => <div key={t}>{t}</div>)}</div>
      </div>
      <svg width="320" height="502" viewBox="105 -2 140 220">
        {Object.entries(REST).map(([s, d]) => <path key={s} d={d} fill={tint(s)} />)}
        {REGIONS.map((r) => <path key={r.key} d={AREAS[r.key].d} fill={on.includes(r.key) ? '#8a86ff' : tint(r.sido)} />)}
        {on.length < 6 && on.map((k) => <circle key={k} cx={AREAS[k].c[0]} cy={AREAS[k].c[1]} r="4.5" fill="#6560ff" stroke="#1d1d25" strokeWidth="1.4" />)}
      </svg>
    </div>, { ...size, fonts: [{ name: 'P', data: font, weight: 700 }] });
}
