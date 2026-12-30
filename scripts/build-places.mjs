// 공공데이터 CSV와 공유누리 자료(data/rental/eshare.json) → data/app/places.json. 물건을 찾지 못한 행과 대여소를 알 수 없는 파일은 넣지 않는다.
import fs from 'node:fs';
import { ITEMS, itemOf } from '../lib/items.mjs';
import { REGIONS } from '../lib/regions.mjs';
import { roadOf } from '../lib/eshare.mjs';
import { partOf } from '../lib/parts.mjs';
const DIR = 'data/rental/raw';
const files = fs.readdirSync(DIR);
function rows(id) {
  const b = fs.readFileSync(`${DIR}/${files.find((f) => f.startsWith(id + '_'))}`);
  let t = new TextDecoder('utf-8').decode(b);
  if (t.includes('\ufffd')) t = new TextDecoder('euc-kr').decode(b);
  const out = []; let r = [], c = '', q = false;
  for (let i = 0; i < t.length; i++) {
    const h = t[i];
    if (q) { if (h === '"') { if (t[i + 1] === '"') { c += '"'; i++; } else q = false; } else c += h; }
    else if (h === '"') q = true;
    else if (h === ',') { r.push(c.trim()); c = ''; }
    else if (h === '\n') { r.push(c.trim()); out.push(r); r = []; c = ''; }
    else c += h;
  }
  if (c || r.length) { r.push(c.trim()); out.push(r); }
  return out.slice(1).filter((x) => x.some(Boolean));
}
const places = [];
const FREE = { per: [0, 0] };
/** stock: [{name, qty, fee}]. 낱개 공구(part)는 공구 세트의 parts에 적는다: 공구마다 공유누리 자원 번호, 파일에서 온 것은 빈 글자 */
function add(p, stock) {
  const items = {};
  for (const s of stock) {
    const part = s.part ?? (s.key || itemOf(s.name) ? null : partOf(s.name));
    const k = s.key ?? itemOf(s.name) ?? (part && 'tool-set');
    if (!k) continue;
    const it = (items[k] ??= { models: [], qty: 0, counted: true, fee: null });
    if (part) { (it.parts ??= {})[part] ||= s.no ?? ''; const f = s.fee ?? p.fee ?? null; if (f?.per) it.pfee = it.pfee ? { per: [Math.min(it.pfee.per[0], f.per[0]), Math.max(it.pfee.per[1], f.per[1])] } : f; continue; }
    if (s.name && !it.models.includes(s.name)) it.models.push(s.name);
    if (s.qty == null) it.counted = false; else it.qty += s.qty;
    const fee = s.fee ?? p.fee ?? null;
    if (fee?.per) it.fee = it.fee?.per ? { per: [Math.min(it.fee.per[0], fee.per[0]), Math.max(it.fee.per[1], fee.per[1])] } : fee;
    else if (fee) it.fee = fee;
  }
  if (!Object.keys(items).length) return;
  for (const it of Object.values(items)) { if (!it.counted) it.qty = null; delete it.counted; }
  const { fee, ...rest } = p;
  places.push({ id: `p${places.length + 1}`, ...rest, items });
}
const split = (s, re) => s.split(re).map((x) => x.trim()).filter(Boolean).map((name) => ({ name }));
const group = (list, i) => Object.entries(Object.groupBy(list, (r) => r[i]));
const last = (r) => r.at(-1);

// 광주
{
  const r = rows('15168882');
  add({ regions: ['gwangju-gwangsan'], name: '광산공유센터', q: '광주 광산공유센터', src: '15168882', asOf: last(r[0]) },
    r.map((x) => ({ name: x[2], qty: +x[3], fee: { per: [+x[4], +x[4]] } })));
  for (const [c, list] of group(rows('15134778').map((x) => x.with(3, x[3].replace('물품배달', '배달'))), 3)) {
    const deliver = c.includes('배달');
    add({ regions: ['gwangju-seo'], name: deliver ? '서구 공유물품 배달' : `${c} 공유센터`, q: deliver ? null : `광주 서구 ${c}동 공유센터`.replace(/(서로|동천|서창)동/, '$1'),
      phone: list[0][4], who: '광주 서구 주민', src: '15134778' }, list.map((x) => ({ name: x[1], qty: +x[2] || 0 })));
  }
  add({ regions: ['gwangju-seo', 'gwangju-gwangsan', 'gwangju-nam'], name: '광주공유센터', q: '광주공유센터', src: '15073986' },
    rows('15073986').filter((x) => /자치행정과/.test(x[0]) && /용품|공구|기계/.test(x[1])).map((x) => ({ name: x[2] })));
  for (const x of rows('15139078'))
    add({ regions: ['gwangju-nam'], name: x[1], addr: x[2], phone: x[3], hours: x[4].replaceAll('+', '·'), src: '15139078', asOf: last(x) }, [{ key: 'toy', name: null, qty: +x[6].match(/\((\d+)개/)[1] }]);
}
// 대구: 동 이름만 있고 정확한 장소와 전화번호는 파일에 없다
for (const [id, region, gu] of [['15135984', 'daegu-dalseo', '달서구'], ['15132049', 'daegu-seo', '서구']])
  for (const [dong, list] of group(rows(id), 0))
    add({ regions: [region], name: `${dong} 공구 대여`, q: `대구 ${gu} ${dong} 행정복지센터`, note: `정확한 장소는 ${gu}청에 확인하세요.`, src: id },
      list.map((x) => ({ name: x[2] ? `${x[1]} ${x[2]}` : x[1], qty: +x[3] || 0 })));
// 서울
for (const x of rows('15089899'))
  add({ regions: ['seoul-yangcheon'], name: x[1], addr: x[2], phone: x[12], hours: x[8], days: parseInt(x[11]), fee: FREE, src: '15089899', asOf: last(x) }, split(x[7], '/'));
for (const x of rows('15120722'))
  add({ regions: ['seoul-dongdaemun'], name: x[0], addr: x[5], phone: x[4], hours: x[8], days: parseInt(x[6]), fee: /무료/.test(x[3]) ? FREE : null, src: '15120722', asOf: last(x) }, split(x[7], '+'));
for (const x of rows('15098015'))
  add({ regions: ['seoul-seongbuk'], name: x[0], addr: x[1], phone: x[3], hours: x[5], days: 3, fee: { per: [1000, 2000] }, src: '15098015', asOf: last(x) },
    [{ key: 'tool-set', name: '가정용 공구세트' }, { key: 'drill', name: '드릴' }]);
for (const x of rows('15089904')) {
  const closed = /공사중/.test(x[1]);
  add({ regions: ['seoul-yangcheon'], name: x[1].replace(/\(공사중.*\)/, '').trim(), addr: x[2], phone: x[11], hours: x[6], days: 14, fee: { year: 10000 },
    ...(closed && { note: '공사 중이라고 안내된 곳이에요. 가기 전에 문을 열었는지 확인하세요.' }), src: '15089904', asOf: last(x) }, [{ key: 'toy', name: null }]);
}
{
  const count = (list) => [{ key: 'toy', name: null, qty: list.length }];
  const g = rows('3075788');
  add({ regions: ['seoul-gwanak'], name: `관악구 장난감도서관 ${g[0][1]}`, addr: g[0][5], phone: g[0][6], src: '3075788', asOf: last(g[0]) }, count(g));
  const y = rows('3077909');
  add({ regions: ['seoul-yongsan'], name: '용산구 장난감나라', addr: y[0][5], phone: y[0][7], src: '3077909' }, count(y));
  for (const [n, list] of group(rows('15038516'), 5)) add({ regions: ['seoul-guro'], name: n, q: `구로구 ${n}`, src: '15038516', asOf: last(list[0]) }, count(list));
  const s = rows('15044150');
  add({ regions: ['seoul-seongbuk'], name: '성북구청 장난감도서관', addr: s[0][2], phone: s[0][1], fee: { year: 10000 }, src: '15044150' }, count(s));
}
// 인천, 경기, 대전, 전남, 경북
for (const x of rows('15090847')) add({ regions: ['incheon-namdong'], name: `도담도담 장난감월드 ${x[1]}`, addr: x[3], phone: x[9], hours: `${x[5].replaceAll('+', '·')} ${x[7]}~${x[8]}`, src: '15090847', asOf: last(x) }, [{ key: 'toy', name: null }]);
for (const x of rows('15117131')) add({ regions: ['incheon-gyeyang'], name: `도담도담 장난감월드 ${x[1]}`, addr: x[2], phone: x[3], src: '15117131', asOf: last(x) }, [{ key: 'toy', name: null }]);
for (const x of rows('15017162')) add({ regions: ['gyeonggi-gwacheon'], name: x[1], addr: x[2], phone: x[9], hours: `${x[6]} ${x[7].slice(0, 5)}~${x[8].slice(0, 5)}`, days: 3, who: x[5], fee: FREE, web: x[10], src: '15017162', asOf: last(x).match(/^\d{4}-/) ? last(x) : undefined }, split(x[3], ','));
for (const x of rows('15127372')) add({ regions: ['gyeonggi-suwon'], name: x[1], addr: x[2], phone: x[11], hours: x[6].replaceAll('+', ', '), days: 14, fee: { year: 10000 }, src: '15127372', asOf: last(x) }, [{ key: 'toy', name: null }]);
for (const x of rows('15098556')) add({ regions: ['gyeonggi-yangju'], name: `양주시 ${x[2]}`, addr: x[3], phone: x[4], hours: `${x[6].replaceAll('+', '·')} ${x[7]}~${x[8]}`, days: +x[12], who: x[9], fee: { year: +x[10] }, src: '15098556', asOf: x[15] }, [{ key: 'toy', name: null, qty: +x[5] }]);
for (const x of rows('15113108')) { const y = x[12].match(/(\d+)원/); add({ regions: ['daejeon-seo'], name: x[2], addr: x[4], phone: x[16], hours: `${x[9]} ${x[10]}`, fee: y ? { year: +y[1] } : null, src: '15113108', asOf: last(x) }, [{ key: 'toy', name: null, qty: +x[15] }]); }
for (const x of rows('15174318')) add({ regions: ['jeonnam-gwangyang'], name: x[1], addr: x[2], phone: x[4], hours: `평일 ${x[5]}~${x[6]}, 주말 ${x[7]}~${x[8]}`, src: '15174318', asOf: last(x) }, [{ key: 'toy', name: null }]);
{
  const r = rows('15134508');
  add({ regions: ['gyeongbuk-cheongdo'], name: '청도군 보건소', addr: '경상북도 청도군 보건소 3층', q: '청도군 보건소', phone: r[0][6].split(',')[0], days: 30, who: '회원 가입 후, 48개월 미만 자녀', fee: FREE, src: '15134508', asOf: last(r[0]) }, r.map((x) => ({ name: x[0], qty: +x[1] })));
}
for (const x of rows('15147156')) {
  if (/출산용품/.test(x[1])) continue; // 장난감이 있는지 파일로 알 수 없다
  const region = REGIONS.find((g) => g.sido === '경북' && (x[2] + ' ' + x[1]).includes(g.name.slice(0, 2)));
  if (!region) throw new Error('지역 없음: ' + x[2]);
  add({ regions: [region.key], name: x[1], addr: x[2], phone: x[4], src: '15147156' }, [{ key: 'toy', name: null }]);
}
// 공유누리: 같은 지역에서 주소나 전화가 같으면 한 곳으로 묶고, 파일에 이미 있는 곳이면 예약 주소와 없던 물건만 더한다
{
  const regionOf = (r) => REGIONS.find((g) => g.sido === r.sido && g.name === r.area)?.key;
  const flat = (s) => s.replace(/[\s·.]|제(?=\d)|주민센터|행정복지센터|공유센터|물품|광주/g, '');
  const OFFICE = /동\s?(?:주민|행정복지)센터$|장난감도서관$/; // 한 지역에 이름이 하나뿐인 곳
  const groups = [], unknown = new Set();
  for (const r of JSON.parse(fs.readFileSync('data/rental/eshare.json', 'utf8')).rows) {
    const region = regionOf(r), road = roadOf(r.addr);
    if (!region) { unknown.add(`${r.sido} ${r.area}`); continue; } // 지도에 없는 새 지역은 건너뛰고 아래에 알린다
    const hits = groups.filter((g) => g.region === region && (g.roads.has(road) || (r.phone && g.phones.has(r.phone)) || (OFFICE.test(r.place) && g.names.has(flat(r.place)))));
    const g = hits[0] ?? { region, roads: new Set(), phones: new Set(), names: new Set(), rows: [] };
    if (!hits.length) groups.push(g);
    for (const h of hits.slice(1)) { h.roads.forEach((x) => g.roads.add(x)); h.phones.forEach((x) => g.phones.add(x)); h.names.forEach((x) => g.names.add(x)); g.rows.push(...h.rows); groups.splice(groups.indexOf(h), 1); }
    g.roads.add(road); g.names.add(flat(r.place)); if (r.phone) g.phones.add(r.phone); g.rows.push(r);
  }
  const most = (list) => { const c = Map.groupBy(list.filter(Boolean), (x) => x); return [...c].sort((a, b) => b[1].length - a[1].length)[0]?.[0]; };
  const files = [...places];
  let merged = 0;
  for (const g of groups) {
    const name = most(g.rows.map((r) => r.place));
    const same = files.find((p) => p.regions.includes(g.region) && ((p.phone && g.phones.has(p.phone)) || (p.addr && g.roads.has(roadOf(p.addr))) || (flat(name) ? flat(p.name) === flat(name) : p.name === name)));
    const n = places.length;
    add({ id: `e${g.rows[0].no.toLowerCase()}`, regions: [g.region], name, addr: most(g.rows.map((r) => r.addr)), phone: most(g.rows.map((r) => r.phone)), hours: most(g.rows.map((r) => r.hours)), days: most(g.rows.map((r) => r.days)),
      src: 'eshare', asOf: g.rows.map((r) => r.upd).sort()[0] }, g.rows.map((r) => ({ key: r.item, name: r.model, fee: r.fee, part: r.part, no: r.no })));
    const made = places[n];
    const [lat, lon] = most(g.rows.map((r) => `${r.lat},${r.lon}`)).split(',').map(Number);
    if (lat > 33 && lat < 39 && lon > 124 && lon < 132) Object.assign(made, { lat, lon });
    // 예약 번호와 조건은 그 물건의 자원에서만 가져온다. 다른 물건의 조건을 섞지 않는다
    for (const [k, it] of Object.entries(made.items)) {
      const own = g.rows.filter((r) => r.item === k).sort((a, b) => Number(!!a.part) - Number(!!b.part)), days = most(own.map((r) => r.days)), sums = [...new Set(own.map((r) => r.deposit).filter(Boolean))];
      Object.assign(it, { web: own[0].no, shots: own, ...(days && { days }), ...(own.some((r) => r.id) && { id: 1 }), ...(own.some((r) => r.live) && { live: 1 }), ...(sums.length === 1 && { deposit: sums[0] }) });
    }
    if (!same) continue;
    merged++; places.length = n;
    for (const [k, it] of Object.entries(made.items)) { if (same.items[k]) { const { models, qty, fee, parts, ...own } = it; Object.assign(same.items[k], own, parts && { parts: { ...same.items[k].parts, ...parts } }); same.items[k].fee ??= fee; } else same.items[k] = it; }
    for (const k of ['addr', 'phone', 'hours', 'days', 'lat', 'lon']) same[k] ??= made[k];
  }
  if (unknown.size) console.warn('건너뛴 지역. lib/regions.mjs와 지도에 더하세요:', [...unknown].join(', '));
  console.log('공유누리', groups.length + '곳, 파일과 같은 곳', merged);
}
for (const p of places) for (const it of Object.values(p.items)) { it.models = it.models.filter(Boolean).sort().slice(0, 24);
  // 세트 없이 낱개 공구만 있는 곳은 낱개 요금을 쓰고 개수는 세지 않는다
  if (it.parts && !it.models.length) { it.fee = it.pfee ?? null; it.qty = null; } delete it.pfee;
  // 사진은 이름이 같은 자원 것만 붙인다. 띄어쓰기, 말의 순서, 몇 인용인지만 다르면 같은 이름으로 본다. 이름이 없는 장난감은 건물 사진이 섞여 있어 쓰지 않는다
  const same = (x) => [...x.normalize('NFKC').toLowerCase().replace(/[\d~-]+인용/g, '').replace(/[\s,()[\]]/g, '')].sort().join(''), { shots = [] } = it; delete it.shots;
  const pics = it.models.flatMap((m, i) => { const r = shots.find((x) => x.photo && x.model && same(x.model) === same(m)); return r ? [[i, [r.photo, r.no]]] : []; }).slice(0, 8);
  if (pics.length) it.photos = Object.fromEntries(pics);
}
// 행에 기준일이 없으면 파일 수정일을 쓴다
const sources = JSON.parse(fs.readFileSync('data/rental/sources.json', 'utf8'));
for (const p of places) if (!/^20\d\d-\d\d-\d\d$/.test(p.asOf ?? '')) p.asOf = sources.find((s) => s.id === p.src).mod;
fs.writeFileSync('data/app/places.json', JSON.stringify(places));
console.log('대여소', places.length, '지역', new Set(places.flatMap((p) => p.regions)).size, fs.statSync('data/app/places.json').size, 'bytes');
for (const i of ITEMS) { const ps = places.filter((p) => p.items[i.key]); console.log(i.key, ps.length + '곳', new Set(ps.flatMap((p) => p.regions)).size + '지역', [...new Set(ps.flatMap((p) => p.items[i.key].models))].slice(0, 14).join(' | ')); }
