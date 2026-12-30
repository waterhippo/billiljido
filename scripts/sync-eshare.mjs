// 공유누리(eshare.go.kr) 물품 API → data/rental/eshare.json. 키는 .env.local의 ESHARE_API_KEY에서만 읽고 적지 않는다.
// ESHARE_RELAY_URL과 ESHARE_RELAY_KEY가 있으면 공유누리를 직접 부르지 않고 서울에서 도는 중계 경로(app/api/eshare)를 거친다. GitHub Actions가 이렇게 받는다.
// 쓰는 법: npm run eshare && npm run places. 전체 목록 약 165번 + 상세 약 200번을 부른다(하루 한도 1,000번, 5,000번).
import fs from 'node:fs';
import { areaOf, bringOf, cleanName, daysOf, feeOf, hoursOf, keyOf, phoneOf, placeNameOf, toolOf } from '../lib/eshare.mjs';
import { partOf } from '../lib/parts.mjs';
import { itemOf } from '../lib/items.mjs';
if (!process.env.ESHARE_API_KEY && fs.existsSync('.env.local')) process.loadEnvFile('.env.local');
const relay = process.env.ESHARE_RELAY_URL?.trim(), relayKey = process.env.ESHARE_RELAY_KEY?.trim();
const key = process.env.ESHARE_API_KEY?.trim();
if (relay ? !relayKey : !key) throw new Error(relay ? 'ESHARE_RELAY_KEY가 없어요' : 'ESHARE_API_KEY가 없어요');
const OLDEST = '2024'; // 이보다 오래 손대지 않은 글은 넣지 않는다

async function call(path, body) {
  for (let i = 0; ; i++) {
    try {
      const r = relay
        ? await fetch(relay, { method: 'POST', headers: { 'content-type': 'application/json', 'x-relay-key': relayKey }, body: JSON.stringify({ path, body }), signal: AbortSignal.timeout(60000) })
        : await fetch(`https://www.eshare.go.kr/eshare-openapi/rsrc/${path}/${encodeURIComponent(key)}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(40000) });
      const j = await r.json();
      if (j.resultCode !== 'OK') throw new Error(`${r.status} ${j.resultCode}`);
      return j;
    } catch (e) { if (i === 2) throw new Error(`공유누리 ${path.split('/')[0]} 실패: ${e.name === 'Error' ? e.message : e.name}`); } // 주소에 키가 있어 주소는 적지 않는다
  }
}
async function each(jobs, run) { const out = []; await Promise.all(Array.from({ length: 5 }, async () => { while (jobs.length) out.push(...await run(jobs.shift())); })); return out; }

const first = await call('list/020000', { pageNo: 1, numOfRows: 100 });
const pages = Array.from({ length: Math.ceil(first.resultCount / 100) - 1 }, (_, i) => i + 2);
const list = [...first.data, ...await each(pages, async (p) => (await call('list/020000', { pageNo: p, numOfRows: 100 })).data)];
if (new Set(list.map((r) => r.rsrcNo)).size < first.resultCount * 0.98) throw new Error('목록을 다 받지 못했어요');
const ids = list.filter((r) => itemOf(r.rsrcNm) || itemOf(cleanName(r.rsrcNm)) || partOf(cleanName(r.rsrcNm)) || /장난감/.test(`${r.rsrcNm} ${r.daddr}`)).map((r) => r.rsrcNo);
const detail = await each(Array.from({ length: Math.ceil(ids.length / 20) }, (_, i) => ids.slice(i * 20, i * 20 + 20)), async (b) => (await call('detail', { rsrcNoList: b })).data);

const rows = detail.flatMap((r) => {
  const part = toolOf(r), item = keyOf(r) ?? (part && 'tool-set'), area = areaOf(r.addr ?? '');
  if (!item || !area || r.linkRsrcYn === 'Y' || r.usePsblYn !== 'Y' || r.delYn === 'Y' || r.rsrcAprvYn !== 'Y' || r.updYmd < OLDEST || /병무|병역|신체검사|경찰/.test(r.rsrcInstNm)) return [];
  const text = `${r.rsrcIntr ?? ''} ${r.atpn ?? ''} ${r.lcInf ?? ''}`;
  return [{ no: r.rsrcNo, item, ...(part && { part }), model: item === 'toy' ? null : cleanName(r.rsrcNm), sido: area.sido, area: area.name, place: placeNameOf(r, area), addr: r.addr.trim(), lat: +(+r.lat).toFixed(5), lon: +(+r.lot).toFixed(5),
    fee: feeOf(r), phone: phoneOf(text, area.sido), days: daysOf(text), hours: hoursOf(text), ...bringOf(text), photo: +(r.bnrImgFileUrl?.match(/\/Upv\/(\d+)\/fileDetail\.do\?file_sn=1$/)?.[1]) || undefined, upd: r.updYmd }];
}).sort((a, b) => (a.no < b.no ? -1 : 1));
if (rows.length < 300) throw new Error(`물건이 너무 적어요: ${rows.length}`);
const day = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Seoul' }).format(new Date());
fs.writeFileSync('data/rental/eshare.json', `{"day":"${day}","total":${first.resultCount},"rows":[\n${rows.map((r) => JSON.stringify(r)).join(',\n')}\n]}\n`);
console.log(`전체 ${first.resultCount}, 살펴본 것 ${ids.length}, 남긴 것 ${rows.length}`);
