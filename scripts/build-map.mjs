// geoBoundaries 시군구 경계(CC BY 3.0)와 시도 경계(퍼블릭 도메인) → lib/korea.mjs
// 쓰는 법: https://www.geoboundaries.org/api/current/gbOpen/KOR/ADM2/ 와 ADM1/ 의 gjDownloadURL 파일을 받아
//         node scripts/build-map.mjs <ADM2.geojson> <ADM1.geojson>
import fs from 'node:fs';
import { REGIONS } from '../lib/regions.mjs';
const point = (lat, lon) => [175 + (lon - 127.75) * 38.5 * 0.809, 110 - (lat - 35.85) * 38.5];
const [features, provinces] = process.argv.slice(2, 4).map((f) => JSON.parse(fs.readFileSync(f, 'utf8')).features);
const SIDO = { 11: '서울', 26: '부산', 27: '대구', 28: '인천', 29: '광주', 30: '대전', 31: '울산', 41: '경기', 42: '강원', 43: '충북', 44: '충남', 45: '전북', 46: '전남', 47: '경북', 48: '경남', 49: '제주', 50: '세종' };
/** 더글러스-포이커. 화면에서 안 보이는 굴곡을 줄인다 */
function simplify(p, e) {
  if (p.length < 3) return p;
  const [a, b] = [p[0], p.at(-1)], len = Math.hypot(b[0] - a[0], b[1] - a[1]);
  let max = 0, at = 0;
  for (let i = 1; i < p.length - 1; i++) {
    const d = len ? Math.abs((b[0] - a[0]) * (a[1] - p[i][1]) - (a[0] - p[i][0]) * (b[1] - a[1])) / len : Math.hypot(p[i][0] - a[0], p[i][1] - a[1]);
    if (d > max) { max = d; at = i; }
  }
  return max > e ? [...simplify(p.slice(0, at + 1), e).slice(0, -1), ...simplify(p.slice(at), e)] : [a, b];
}
const cross = (r, f) => r.reduce((s, [x, y], i) => { const [u, v] = r[(i + 1) % r.length]; return s + f(x, y, u, v) * (x * v - u * y); }, 0);
const area = (r) => cross(r, () => 1) / 2;
const center = (r) => { const a = area(r) * 6; return [cross(r, (x, y, u) => x + u) / a, cross(r, (x, y, u, v) => y + v) / a]; };
const inside = ([x, y], r) => r.reduce((c, [a, b], i) => { const [u, v] = r[(i + 1) % r.length]; return (b > y) !== (v > y) && x < ((u - a) * (y - b)) / (v - b) + a ? !c : c; }, false);
const n = (v) => +v.toFixed(2);

const ringsOf = (f) => (f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates)
  .map((p) => p[0].slice(0, -1).map(([lon, lat]) => point(lat, lon))).sort((a, b) => Math.abs(area(b)) - Math.abs(area(a)));
const sidos = provinces.map((f) => ({ name: SIDO[f.properties.shapeISO.slice(3)], rings: ringsOf(f) }))
  .sort((a, b) => Math.abs(area(a.rings[0])) - Math.abs(area(b.rings[0]))); // 광역시를 감싼 도보다 광역시를 먼저 본다
const near = (c, s) => Math.min(...s.rings.flat().map(([x, y]) => Math.hypot(x - c[0], y - c[1])));
/** 시군구의 가운데가 들어 있는 시도. 섬처럼 어디에도 없으면 가장 가까운 시도 */
const sidoOf = (c) => (sidos.find((s) => s.rings.some((g) => inside(c, g))) ?? [...sidos].sort((a, b) => near(c, a) - near(c, b))[0]).name;
const AREAS = {}, REST = {};
for (const f of features) {
  const rings = ringsOf(f);
  const word = f.properties.shapeName.split('-')[0].toLowerCase();
  const region = REGIONS.find((r) => r.key.endsWith(`-${word}`) && rings.some((g) => inside(point(r.lat, r.lon), g)));
  const e = Math.min(region ? 0.12 : 0.18, Math.sqrt(Math.abs(area(rings[0]))) * (region ? 0.012 : 0.016)), fine = e < 0.06;
  const d = rings.filter((g) => Math.abs(area(g)) > 0.3).map((g) => simplify([...g, g[0]], e).slice(0, -1)).filter((g) => g.length > 2)
    .map((g) => 'M' + g.map((q) => q.map(region || fine ? n : (v) => +v.toFixed(1)).join(' ')).join('L') + 'Z').join('');
  if (!region) { const s = sidoOf(center(rings[0])); REST[s] = (REST[s] ?? '') + d; continue; }
  const xs = rings[0].map((q) => q[0]), ys = rings[0].map((q) => q[1]);
  AREAS[region.key] = { d, c: center(rings[0]).map(n), box: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)].map(n) };
}
const missing = REGIONS.filter((r) => !AREAS[r.key]).map((r) => r.key);
if (missing.length) throw new Error('경계를 찾지 못한 지역: ' + missing.join(', '));
fs.writeFileSync('lib/korea.mjs', `/** 시군구 경계. scripts/build-map.mjs가 geoBoundaries KOR ADM2(CC BY 3.0)로 만든 파일. 직접 고치지 않는다. */
/** 대여처가 있는 지역: 윤곽 d, 가운데 c, 범위 box
 * @type {Record<string, { d: string, c: number[], box: number[] }>} */
export const AREAS = ${JSON.stringify(AREAS).replaceAll('},"', '},\n"')};
/** 나머지 시군구를 시도별로 묶은 윤곽
 * @type {Record<string, string>} */
export const REST = ${JSON.stringify(REST).replaceAll('","', '",\n"')};
`);
console.log('지역', Object.keys(AREAS).length, fs.statSync('lib/korea.mjs').size, 'bytes');
