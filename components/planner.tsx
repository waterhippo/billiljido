'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { ESHARE_URL, PLACES, SITE, bookUrl, findItem, findPlace, findRegion, fullName, km, mapUrl, photoOf, placeName, placesFor, regionsFor, sourceUrl, weekText, type Place } from '@/lib/data';
import { findPart } from '@/lib/parts.mjs';
import type { Lead } from '@/lib/genrank';
import { josa } from '@/lib/ko.mjs';
import { questionUrl } from '@/lib/links';
import { LEVEL_TEXT } from '@/lib/match.mjs';
import { bringText } from '@/lib/bring';
import { closeness, costOf, findCombos, itemsOfRegion, regionsWith, type Combo, type Match, type PlanItem, type Topic } from '@/lib/plan';
import { feesText, rangeText } from '@/lib/receipt.mjs';
import { saidText } from '@/lib/said';
import { readPlan, today, writePlan, type Choice, type Saved } from '@/lib/saved';
import { feeText, won } from '@/lib/verdict.mjs';
import { isNear, kmText, locate, setRegion, useMe, useRegion } from '@/lib/where';
import { ChatRoom, Ours } from './chat-room';
import { Evidence } from './evidence';
import { KoreaMap } from './korea-map';
import { Matching } from './matching';
import { Receipt, paperOf, type Line } from './receipt';
import { Source } from './source';
import { Speech } from './speech';
import { Spread } from './spread';
import { Thumb } from './thumb';
import { Versus } from './versus';
import { VisitDay } from './visit-day';

const CHOICES: [Choice, string][] = [['borrow', '빌릴래요'], ['buy', '살래요'], ['skip', '필요 없어요']];
/** 이 지역에 없는 물건은 산다고 대신 정하지 않고 못 찾았다고 둔다 */
const LOST: [Choice, string][] = [['borrow', '못 찾았어요'], ...CHOICES.slice(1)];

/** 셋 중 하나를 고르는 스위치. 왼쪽으로 갈 때는 물방울의 왼쪽 끝이 먼저 간다 */
function Pick<T extends string>({ label, options, value, onPick }: { label: string; options: [T, string][]; value: T; onPick: (v: T) => void }) {
  const [back, setBack] = useState(false), at = (v: T) => options.findIndex(([k]) => k === v);
  return (
    <div className="pick ds-segment" role="group" aria-label={label} data-dir={back ? 'back' : undefined}>
      {options.map(([k, name]) => <button key={k} type="button" aria-pressed={k === value} onClick={() => { setBack(at(k) < at(value)); onPick(k); }}>{name}</button>)}
    </div>
  );
}

/**
 * 질문 하나의 상세와 만들기. 둘은 같은 저장 내용을 본다.
 * 상세: AI 답 → 물건마다 정하기 → 지도와 빌릴 곳 → 합친 값. 만들기: 영수증 → 릴스 영상·게시물 그림 → 달력
 * preview: PC 첫 화면에 미리 펼쳐 둔 상세. 휴대폰에서는 보이지 않는다
 */
export function Planner({ topic, items: whole, by, start, week, stale, lead: main, leads = [], pick, match = null, preview = false, view = 'detail' }: { view?: 'detail' | 'make'; preview?: boolean; match?: Match | null; leads?: Lead[]; pick?: string; topic: Topic; items: PlanItem[]; /** 질문마다 그 질문의 답만으로 만든 준비물 */ by?: Record<string, PlanItem[]>; start: string; week: string; stale: boolean; lead: Lead }) {
  const first: Saved = { choice: Object.fromEntries(whole.map((i) => [i.key, topic.later.includes(i.key) ? 'skip' : 'borrow'])), favor: {}, combo: null, date: week };
  const [plan, setPlan] = useState(first), [lead, setLead] = useState(() => leads.find((l) => l.slug === pick) ?? main);
  // 물건 질문이 여럿이면 지금 질문의 답만으로 만든 준비물을 쓴다
  const items = by?.[lead.slug] ?? whole;
  const chosen = useRegion(), me = useMe();
  const [wide, setWide] = useState(false); // 지도를 전국으로 넓혔는지
  const [note, setNote] = useState(''), [all, setAll] = useState(false);
  useEffect(() => {
    const old = readPlan(topic.key);
    if (old) setPlan({ ...first, ...old, choice: { ...first.choice, ...old.choice } });
    else setPlan((p) => ({ ...p, date: today() }));
    // 만들기에서 #질문으로 돌아오면 그 질문으로 말을 연다
    const picked = leads.find((l) => `#${l.slug}` === location.hash);
    if (picked) setLead(picked);
    // 예전 주소(#record, #receipt, #share)는 만들기로 데려간다
    if (view === 'detail' && ['#record', '#receipt', '#share'].includes(location.hash)) location.replace(`${topic.path}/make`);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function save(next: Partial<Saved>) { setPlan((p) => { const n = { ...p, ...next, date: today() }; writePlan(topic.key, n); return n; }); }
  const need = items.filter((i) => plan.choice[i.key] === 'borrow').map((i) => i.key), region = findRegion(chosen ?? start)!;
  const near = closeness(items, plan.favor), here = PLACES.filter((p) => p.regions.includes(region.key));
  const { singles, pairs } = findCombos(here, need, near.score);
  const combo = [...singles, ...pairs].find((c) => c.id === plan.combo) ?? singles[0] ?? null;
  const missing = combo?.missing ?? need, name = (k: string) => findItem(k)!.name, one = items.length === 1;
  const lines: Line[] = items.map((i) => ({ key: i.key, name: name(i.key), choice: plan.choice[i.key], place: combo?.assign[i.key] ? findPlace(combo.assign[i.key])! : null, price: i.price?.median ?? null }));
  const borrow = lines.filter((l) => l.choice === 'borrow' && l.place), prices = Object.fromEntries(lines.map((l) => [l.key, l.price]));
  const cost = costOf(borrow.map((l) => l.key), prices, (k) => findPlace(combo!.assign[k])!);
  // 물건이 하나면 지도에 빌려주는 곳의 수를, 여럿이면 빌릴 수 있는 준비물의 수를 적는다
  const unit = one ? '곳' : '개', spots = regionsWith(need), others = [...pairs, ...singles].filter((c) => c.id !== combo?.id);
  const has = (r: { key: string }) => (one ? placesFor(items[0].key, r.key).length : itemsOfRegion(r.key, need).length);
  const inSido = (s: string) => (one ? placesFor(items[0].key).filter((x) => x.regions.some((r) => findRegion(r)!.sido === s)).length : Math.max(0, ...spots.filter((r) => r.sido === s).map(has)));
  const where = combo ? `${fullName(region)} ${combo.places.map((p) => p.name).join(', ')}` : fullName(region);
  const found = !need.length ? (lines.some((l) => l.choice === 'buy') ? '모두 사기로 했어요.' : '준비할 물건이 없어요.') : combo ? (need.length === 1 ? `${josa(name(need[0]), '은', '는')} ${where}에 있어요.` : `${where}에 준비물 ${need.length}개 ${combo.solved.length === need.length ? '모두' : `중 ${combo.solved.length}개가`} 있어요.`) : `${fullName(region)}에는 빌려주는 곳이 없어요.`;
  const photos = lines.some((l) => l.choice === 'borrow' && l.place && photoOf(l.place.items[l.key], shownName(near, l.place, l.key)));
  const said = saidText(lead), tail = lead === main ? '' : `#${lead.slug}`; // 만들기와 상세를 오갈 때 같은 질문을 잇는다
  function pickRegion(key: string) { setWide(false); setAll(false); setNote(''); setRegion(key); save({ combo: null }); }

  if (view === 'make') {
    const paper = paperOf(lines, topic.name, plan.date, week, lead);
    const picked = paper.groups.filter((g) => g.name.startsWith('빌릴래요') || g.name === '살래요').flatMap((g) => g.rows.map(([a, b]): [string, string] => [a, g.name === '살래요' ? '살래요' : b]));
    const story = { hook: topic.hook, ask: lead.text, said, found, source: `출처: GenRank.com ${lead.week} 주${lead.week !== week ? `, ${week} 주` : ''} 측정, 공공데이터포털, 공유누리`, url: `${SITE.replace(/^https?:\/\//, '')}${topic.path}`,
      headline: paper.headline, rows: picked, sums: paper.sums };
    return (
      <div className="detail make">
        <Link className="crumb" href={topic.path + tail}>준비물 다시 고르기</Link>
        <Receipt paper={paper} date={plan.date} />
        {borrow.length > 0 && <section aria-labelledby="visit"><h2 id="visit">빌리러 갈 날을 정해요</h2>
          <VisitDay title={`${topic.name} 빌리러 가기`} url={`${SITE}${topic.path}`} visits={combo!.places.map((x: Place) => {
            const mine = borrow.filter((l) => l.place!.id === x.id);
            return { name: x.name, addr: x.addr, phone: x.phone, hours: x.hours, items: mine.map((l) => l.name), bring: bringText(x, mine.map((l) => l.key)), book: mine.flatMap((l) => x.items[l.key].web ? [`${l.name} ${bookUrl(x.items[l.key].web!)}`] : []) };
          }).filter((v) => v.items.length)} /></section>}
        <section aria-labelledby="spread"><h2 id="spread">릴스와 게시물로 올려요</h2><Spread date={plan.date} story={story} /></section>
      </div>
    );
  }
  const Title = preview ? 'h2' : 'h1', at = match && findPlace(match.place)!;
  return (
    <div className={preview ? 'detail plan preview' : 'detail plan'}>
      {/* 목록은 뒤에 그대로 있다. 보던 자리는 목록이 스스로 되돌린다 */}
      <Link className="crumb to-list" href="/" scroll={false}>질문 목록</Link>
      <Title className="plan-title">{lead.text}</Title>
      <ChatRoom week={lead.week} href={questionUrl(lead.slug)}>
        <p className="room-count">{said}</p>
        {lead.quotes.slice(0, 1).map((q) => <Speech key={q.model} model={q.model}>{q.text}</Speech>)}
        {lead.quotes.length > 1 && <details className="folds plain"><summary><b>AI 답 더 보기</b></summary>{lead.quotes.slice(1).map((q) => <Speech key={q.model} model={q.model}>{q.text}</Speech>)}</details>}
        <Ours>{topic.bridge} <b>{one ? '빌릴지 살지 정하면 돼요.' : `준비물 ${items.length}가지를 아래에 정리했어요.`}</b></Ours>
      </ChatRoom>

      {/* 위에서 아래로 한 번만 읽는다: 고르기 → 지도와 빌릴 곳 → 합친 값 → 다음. 고르지 않아도 모두 채워져 있다 */}
      <section className="decide" aria-labelledby="decide-h">
        <h2 id="decide-h">빌릴까요, 살까요?</h2>
        <p className="muted">{josa(fullName(region), '을', '를')} 기준으로 찾아 뒀어요.{!one && ' 필요 없는 것만 빼 보세요.'}</p>
        <ul className="needs">{items.map((i) => {
          const now = plan.choice[i.key], given = combo?.assign[i.key] ? findPlace(combo.assign[i.key])! : null, spot = now === 'borrow' ? given : given ?? placesFor(i.key, region.key)[0] ?? null;
          const stock = spot?.items[i.key], shown = spot ? shownName(near, spot, i.key) : undefined;
          // 추천한 곳에는 없지만 같은 지역의 다른 곳에는 있는 물건을 "못 찾았다"고 적지 않는다
          const other = spot ? null : here.find((x) => x.items[i.key]) ?? null;
          return (
            <li key={i.key} className="need" data-choice={now}>
              <Thumb item={i.key} stock={stock} shown={shown} />
              <div className="need-text">
                <h3>{name(i.key)}</h3>
                {now !== 'skip' && <p>{stock ? <>빌리면 <b>{feeText(stock.fee)}</b></> : other ? <>추천한 곳에는 없어요. <b>{other.name}</b>에 있어요</> : '이 지역에서는 못 찾았어요'}{i.price && <span>사면 약 {won(i.price.median)}</span>}</p>}
                {now === 'borrow' && spot && <p className="muted">{stockText(near, spot, i.key)}</p>}
              </div>
              <Pick label={`${name(i.key)} 어떻게 할지`} options={spot || other ? CHOICES : LOST} value={now} onPick={(v) => save({ choice: { ...plan.choice, [i.key]: v } })} />
              {now !== 'skip' && i.parts && <Parts data={i.parts} answers={i.answers} first={spot} places={here} region={fullName(region)} shown={lead.quotes.map((q) => q.text)} week={week} />}
              {now !== 'skip' && <details className="folds plain"><summary><b>AI가 말한 {name(i.key)} 보기</b></summary>
                <Evidence data={i} week={week} region={region.key} favor={plan.favor[i.key]} spot={combo?.assign[i.key]} onFavor={(x) => { const { [i.key]: old, ...rest } = plan.favor; save({ favor: old === x ? rest : { ...rest, [i.key]: x }, combo: null }); }} /></details>}
            </li>
          );
        })}</ul>
        {photos && <p className="muted">사진: <a href={ESHARE_URL} target="_blank" rel="noreferrer">공유누리</a>. 누르면 원문을 볼 수 있어요.</p>}
      </section>

      <div className="flow">
        {match && at && plan.choice[match.item] === 'borrow' && <section aria-labelledby="match"><h2 id="match">AI가 말한 {name(match.item)} {match.rows.length}가지가 {fullName(findRegion(at.regions[0])!)} 한 곳에 있어요</h2>
          <Matching rows={match.rows} place={at.name} />
          <p className="muted">AI 답 {match.answers}개와 {placeName(at)}의 보유 목록을 맞대어 봤어요.</p></section>}

        {need.length > 0 && <section className="spots" aria-labelledby="where">
          <h2 id="where">어디서 빌리나요?</h2>
          <p className="muted" role="status">{note || (chosen ? '지도에서 다른 지역을 누르면 바로 바뀌어요.' : `${josa(fullName(region), '을', '를')} 예로 골라 뒀어요. 사는 곳을 지도에서 눌러 보세요.`)}</p>
          <div className="spots-in">
            <KoreaMap unit={unit} regions={spots} count={has} sum={inSido} sido={wide ? null : region.sido} region={region.key}
              onSido={(s) => pickRegion([...spots].filter((r) => r.sido === s).sort((x, y) => has(y) - has(x))[0].key)} onRegion={pickRegion} onReset={() => setWide(true)}
              onNear={() => locate(spots, need, setNote, pickRegion)} />
            {combo ? <Spot combo={combo} me={me} region={fullName(region)} total={need.length > 1 ? need.length : 0} /> : <h3 className="spot-none">{fullName(region)}에는 빌려주는 곳이 없어요</h3>}
          </div>
          {missing.length > 0 && <section><h3>{combo ? '여기에 없는 물건' : '가까운 다른 지역'}</h3>
            <ul className="lines">{missing.map((k) => {
              const close = regionsFor(k).filter((r) => r.key !== region.key && isNear(km(region, r))).sort((x, y) => km(region, x) - km(region, y)).slice(0, 2), same = here.some((x) => x.items[k]);
              return <li key={k}><b>{name(k)}</b> {same ? <Link href={`/${k}/${region.key}`}>{fullName(region)}의 다른 곳</Link> : close.length ? close.map((r) => <Link key={r.key} href={`/${k}/${r.key}`}>{fullName(r)}</Link>) : <Link href={`/${k}`}>전국 지도에서 찾기</Link>}</li>;
            })}</ul></section>}
          {others.length > 0 && <section><h3>{fullName(region)}의 다른 곳</h3>
            <div className="folds">{others.slice(0, all ? undefined : 3).map((c) => (
              <details key={c.id} name="combo"><summary><b>{c.places.map((x) => x.name).join(' + ')}</b><span>{need.length === 1 ? feesText(c.fees) ?? '전화로 확인' : `${c.solved.length}개`}</span></summary>
                <Goods combo={c} near={near} />
                <div className="ds-actions"><button type="button" className="Button_btn Button_md Button_outline" onClick={() => { save({ combo: c.id }); document.querySelector('.spot')?.scrollIntoView({ block: 'center', behavior: 'smooth' }); }}>{c.places.length > 1 ? '이 두 곳으로 바꾸기' : '이곳으로 바꾸기'}</button></div></details>))}</div>
            {!all && others.length > 3 && <button type="button" className="Button_btn Button_md Button_outline more" onClick={() => setAll(true)}>{others.length - 3}곳 더 보기</button>}</section>}
        </section>}

        {(borrow.length > 1 || cost.range) && <section aria-labelledby="sum"><h2 id="sum">{cost.range && cost.range[0] > 0 ? `빌리면 ${rangeText(cost.range)} 덜 들어요` : '빌리면 얼마인가요?'}</h2><Versus cost={cost} /></section>}
        {/* 다 고른 뒤, 빌릴 곳을 볼 때부터 따라온다. 고르는 동안에는 물건을 가리지 않는다 */}
        <div className="make-go"><Link className="Button_btn Button_lg Button_primary" href={`${topic.path}/make${tail}`}>{borrow.length ? `빌릴 물건 ${borrow.length}개로 영수증 만들기` : '영수증 만들기'}</Link></div>
      </div>
      <Source week={week} stale={stale} category={findItem(items[0].key)!.category} />
    </div>
  );
}

/**
 * 공구 세트 풀어 보기: AI 답이 세트에 든 공구로 말한 것을 이 지역에서 낱개로 빌릴 수 있는지. 고른 곳이 먼저, 없으면 같은 지역의 다른 곳.
 * 공구마다 공유누리 원문으로 간다. shown: 위에서 이미 보여 준 AI 문장은 다시 적지 않는다
 */
function Parts({ data, answers, first, places, region, shown, week }: { data: NonNullable<PlanItem['parts']>; answers: number; first: Place | null; places: Place[]; region: string; shown: string[]; week: string }) {
  const has = (p: Place | null, k: string) => p?.items['tool-set']?.parts?.[k] != null;
  const rows = data.parts.map((p) => { const at = has(first, p.key) ? first : places.find((x) => has(x, p.key)) ?? null; return { ...p, name: findPart(p.key)!.name, at, no: at?.items['tool-set'].parts![p.key] }; });
  const have = rows.filter((r) => r.at).length, spots = new Set(rows.flatMap((r) => (r.at ? [r.at.id] : []))), place = spots.size === 1 ? rows.find((r) => r.at)!.at!.name : region;
  return (
    <details className="folds plain parts" open>
      <summary><b>공구 세트 풀어 보기</b></summary>
      <p>AI 답 {answers}개가 세트에 든 공구로 말한 {rows.length}가지 중 {have ? <><b>{have}가지</b>는 {place}에서 낱개로 빌려요.</> : <>낱개로 빌려주는 곳은 {region}에서 못 찾았어요.</>}</p>
      {data.quote && !shown.some((s) => s.includes(data.quote!.text)) && <Speech model={data.quote.model}>{data.quote.text} <a href={questionUrl(data.quote.slug)} target="_blank" rel="noreferrer">전체 답 보기</a></Speech>}
      <ul className="goods">{rows.map((r) => <li key={r.key} data-have={!!r.at}><b>{r.name} <small>답 {r.answers}개</small></b>
        <span>{!r.at ? '못 찾았어요' : r.no ? <a href={bookUrl(r.no)} target="_blank" rel="noreferrer">{r.at.name}</a> : r.at.name}</span></li>)}</ul>
      <p className="source">출처: <a href={questionUrl(data.quote?.slug ?? 'tool-kits-beginner-diyers-ko')} target="_blank" rel="noreferrer">GenRank.com</a> {weekText(week)}, 공유누리와 공공데이터포털 보유 목록. 밑줄 그은 곳은 공유누리 원문이 열려요.</p>
    </details>
  );
}

type Near = ReturnType<typeof closeness>;
/** 맨 앞에 적는 이름. AI가 말한 제품이 먼저, 그다음은 사진이 있는 것 */
const shownName = (near: Near, p: Place, k: string): string | undefined => near.at(p.id, k)?.model ?? p.items[k].models[Number(Object.keys(p.items[k].photos ?? {})[0] ?? 0)];
/** 그곳에 등록된 실제 이름과, AI가 말한 제품에 얼마나 가까운지 */
function stockText(near: Near, p: Place, k: string) {
  const hit = near.at(p.id, k), { models } = p.items[k];
  if (hit) return `${hit.model}, ${hit.product.level === 'tip' ? LEVEL_TEXT.tip : `${josa(hit.product.name, '과', '와')} ${LEVEL_TEXT[hit.level]}`}`;
  if (p.items[k].parts && !models.length) return `세트는 없고 낱개 공구 ${Object.keys(p.items[k].parts!).length}가지가 있어요`;
  const first = shownName(near, p, k), rest = models.filter((m) => m !== first);
  return first ? `${[first, ...rest.slice(0, 1)].join(', ')}${rest.length > 1 ? ` 외 ${rest.length - 1}가지` : ''}` : '종류는 전화로 확인하세요';
}
const Goods = ({ combo, near }: { combo: Combo; near: Near }) => (
  <ul className="goods">{combo.solved.map((k) => { const p = findPlace(combo.assign[k])!; return <li key={k}><b>{findItem(k)!.name}</b><span>{feeText(p.items[k].fee)}</span><p>{stockText(near, p, k)}</p></li>; })}</ul>
);
/** 고른 대여처: 이름, 전화와 길 찾기, 챙길 것과 확인할 것 */
const Spot = ({ combo, me, total, region }: { region: string; combo: Combo; me: { lat: number; lon: number } | null; total: number }) => (
  <div className="spot">{combo.places.map((p: Place) => {
    const map = mapUrl(p), { unknown, year } = combo.fees, keys = combo.solved.filter((k) => combo.assign[k] === p.id), own = keys.map((k) => p.items[k]);
    const bring = bringText(p, keys), days = [...new Set(own.map((s) => s.days ?? p.days).filter(Boolean))], live = own.some((s) => s.live);
    const check = ['지금 남아 있는지', unknown.some((k) => keys.includes(k)) && '요금이 얼마인지', p.who ? `대상(${p.who})에 드는지` : live && '사는 곳 조건에 맞는지'].filter(Boolean).join(', ');
    return (
      <div key={p.id}>
        <h3><small>{region}</small>{p.name}{total > 0 && <small>{total}개 중 {keys.length}개</small>}</h3>
        <dl className="spot-info">
          {(p.addr || me) && <div><dt>주소</dt><dd>{p.addr ?? '전화로 확인'}{me && p.lat != null && <span> 직선으로 {kmText(km(me, { lat: p.lat, lon: p.lon! }))}</span>}</dd></div>}
          {p.hours && <div><dt>여는 시간</dt><dd>{p.hours}</dd></div>}
          {days.length > 0 && <div><dt>대여 기간</dt><dd>{days.length === 1 ? `${days[0]}일` : keys.filter((k) => p.items[k].days ?? p.days).map((k) => `${findItem(k)!.name} ${p.items[k].days ?? p.days}일`).join(', ')}</dd></div>}
          {bring && <div><dt>챙길 것</dt><dd>{bring}</dd></div>}
          <div><dt>확인할 것</dt><dd>{check}</dd></div>
          {year.filter((y) => y.place === p.id).map((y) => <div key={y.key}><dt>연회비</dt><dd>{findItem(y.key)!.name} {won(y.fee)}</dd></div>)}
          {p.note && <div><dt>알림</dt><dd>{p.note}</dd></div>}
        </dl>
        <div className="ds-actions">
          {p.phone && <a className="Button_btn Button_md Button_outline" href={`tel:${p.phone}`}>전화 {p.phone}</a>}
          {map && <a className="Button_btn Button_md Button_outline" href={map} target="_blank" rel="noreferrer">길 찾기</a>}
          {p.web && <a className="Button_btn Button_md Button_outline" href={p.web} target="_blank" rel="noreferrer">인터넷으로 예약하기</a>}
        </div>
        <p className="muted"><a href={sourceUrl(p.src)} target="_blank" rel="noreferrer">{p.asOf} 보유 목록</a>{p.asOf < '2026' && ', 바뀌었을 수 있어요'}</p>
      </div>
    );
  })}</div>
);
