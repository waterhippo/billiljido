'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { PLACES, SITE, findItem, findPlace, findRegion, fullName, km, mapUrl, placesFor, regionsFor, sourceUrl, type Place } from '@/lib/data';
import type { Lead } from '@/lib/genrank';
import { josa } from '@/lib/ko.mjs';
import { questionUrl } from '@/lib/links';
import { LEVEL_TEXT } from '@/lib/match.mjs';
import { closeness, findCombos, itemsOfRegion, regionsWith, versusOf, type Combo, type PlanItem, type Topic } from '@/lib/plan';
import { feesText } from '@/lib/receipt.mjs';
import { readPlan, today, writePlan, type Choice, type Saved } from '@/lib/saved';
import { feeText, won } from '@/lib/verdict.mjs';
import { ChatRoom, Ours } from './chat-room';
import { Evidence } from './evidence';
import { KoreaMap } from './korea-map';
import { Receipt, paperOf, type Line } from './receipt';
import { Source } from './source';
import { Speech } from './speech';
import { Spread } from './spread';
import { Versus } from './versus';
import { VisitDay } from './visit-day';

const CHOICES: [Choice, string][] = [['borrow', '빌릴래요'], ['buy', '살래요'], ['skip', '필요 없어요']];
const FAR = 60; // km. 이보다 먼 곳은 권하지 않는다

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
 * 글 하나의 상세와 만들기. 둘은 같은 저장 내용을 본다.
 * 상세: AI 답 → 사면·빌리면 → 어디서(지도) → 물건마다 정하기 → 만들기로. 만들기: 영수증 → 릴스 영상·게시물 그림 → 달력
 */
export function Planner({ topic, items, start, week, stale, lead: main, leads = [], pick, view = 'detail' }: { view?: 'detail' | 'make'; leads?: Lead[]; pick?: string; topic: Topic; items: PlanItem[]; start: string; week: string; stale: boolean; lead: Lead }) {
  const first: Saved = { choice: Object.fromEntries(items.map((i) => [i.key, topic.later.includes(i.key) ? 'skip' : 'borrow'])), favor: {}, region: start, combo: null, date: week };
  const [plan, setPlan] = useState(first), [lead, setLead] = useState(() => leads.find((l) => l.slug === pick) ?? main);
  const [touched, setTouched] = useState(false); // 지역을 직접 골랐는지
  const [wide, setWide] = useState(false); // 지도를 전국으로 넓혔는지
  const [note, setNote] = useState(''), [all, setAll] = useState(false), [toast, setToast] = useState<{ id: number; text: string } | null>(null);
  useEffect(() => {
    const old = readPlan(topic.key);
    if (old && findRegion(old.region)) { setPlan({ ...first, ...old, choice: { ...first.choice, ...old.choice } }); setTouched(true); }
    else setPlan((p) => ({ ...p, date: today() }));
    // 피드에서 누른 질문(#질문)이 있으면 그 질문으로 말을 연다
    const picked = leads.find((l) => `#${l.slug}` === location.hash);
    if (picked) setLead(picked);
    // 예전 주소(#record, #receipt, #share)는 만들기로 데려간다
    if (view === 'detail' && ['#record', '#receipt', '#share'].includes(location.hash)) location.replace(`${topic.path}/make`);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function save(next: Partial<Saved>) { setPlan((p) => { const n = { ...p, ...next, date: today() }; writePlan(topic.key, n); return n; }); }
  const need = items.filter((i) => plan.choice[i.key] !== 'skip').map((i) => i.key), region = findRegion(plan.region)!;
  const near = closeness(items, plan.favor);
  const here = PLACES.filter((p) => p.regions.includes(region.key));
  const { singles, pairs } = findCombos(here, need, near.score);
  const combo = [...singles, ...pairs].find((c) => c.id === plan.combo) ?? singles[0] ?? null;
  const missing = combo?.missing ?? need, name = (k: string) => findItem(k)!.name;
  /** 고른 곳에 없는 물건은 빌리기로 정한 것으로 치지 않는다 */
  const choiceOf = (k: string): Choice => (plan.choice[k] === 'borrow' && !combo?.assign[k] ? 'buy' : plan.choice[k]);
  const lines: Line[] = items.map((i) => ({ key: i.key, name: name(i.key), choice: choiceOf(i.key), place: combo?.assign[i.key] ? findPlace(combo.assign[i.key])! : null, price: i.price?.median ?? null }));
  // 물건이 하나면 지도에 빌려주는 곳의 수를, 여럿이면 빌릴 수 있는 준비물의 수를 적는다
  const one = items.length === 1, unit = one ? '곳' : '개';
  const has = (r: { key: string }) => (one ? placesFor(items[0].key, r.key).length : itemsOfRegion(r.key, need).length);
  const inSido = (s: string) => (one ? placesFor(items[0].key).filter((x) => x.regions.some((r) => findRegion(r)!.sido === s)).length : Math.max(0, ...spots.filter((r) => r.sido === s).map(has)));
  const spots = regionsWith(need), others = [...pairs, ...singles].filter((c) => c.id !== combo?.id);
  const where = combo ? `${fullName(region)} ${combo.places.map((p) => p.name).join(', ')}` : fullName(region);
  const found = !need.length ? '준비할 물건이 없어요.' : combo ? (one ? `${where}에 있어요.` : `${where}에 준비물 ${need.length}개 중 ${combo.solved.length}개가 있어요.`) : `${fullName(region)}에는 빌려주는 곳이 없어요.`;
  const said = `AI 답 ${lead.answers}개 중 ${lead.said}개가 ${lead.say}`;
  const versus = versusOf(items, combo?.solved ?? [], combo?.fees ?? null, combo ? combo.places.map((x) => x.name).join(', ') : '');
  const tail = lead === main ? '' : `#${lead.slug}`; // 만들기와 상세를 오갈 때 같은 질문을 잇는다
  const paper = paperOf(lines, topic.name, plan.date, week, lead);
  const picked = paper.groups.filter((g) => g.name.startsWith('빌릴래요') || g.name === '살래요').flatMap((g) => g.rows.map(([a, b]): [string, string] => [a, g.name === '살래요' ? '살래요' : b]));
  const story = { hook: topic.hook, ask: lead.text, said, found, source: `출처: GenRank.com ${lead.week} 주${lead.week !== week ? `, ${week} 주` : ''} 측정, 공공데이터포털`, url: `${SITE.replace(/^https?:\/\//, '')}${topic.path}`,
    headline: paper.headline, rows: picked, sums: paper.sums };

  function choose(key: string, v: Choice) {
    const choice = { ...plan.choice, [key]: v }, keys = items.filter((i) => choice[i.key] !== 'skip').map((i) => i.key);
    if (keys.length === need.length) return save({ choice });
    // 준비물이 늘거나 줄면 위쪽의 금액과 지도가 바뀐다. 보이지 않는 곳이라 알려 준다
    const c = findCombos(here, keys, near.score).singles[0], fees = c && feesText(c.fees);
    save({ choice, combo: null });
    setToast({ id: Date.now(), text: !keys.length ? '준비할 물건이 없어요' : c ? `${keys.length}개 중 ${c.solved.length}개를 빌릴 수 있어요${fees ? `, ${fees}` : ''}` : `${fullName(region)}에는 빌릴 곳이 없어요` });
  }
  function locate() {
    if (!navigator.geolocation) return setNote('이 브라우저에서는 위치를 알 수 없어요. 지역을 직접 골라 주세요.');
    setNote('가까운 지역을 찾고 있어요.');
    navigator.geolocation.getCurrentPosition(({ coords }) => {
      const me = { lat: coords.latitude, lon: coords.longitude }, r = [...spots].sort((a, b) => km(me, a) - km(me, b))[0];
      if (!r) return setNote('빌릴 수 있는 지역이 없어요.');
      const d = Math.round(km(me, r));
      if (d > FAR) return setNote(`가장 가까운 지역도 약 ${d}km 떨어져 있어요. 자료에 있는 지역이 아직 ${regionsWith(items.map((i) => i.key)).length}곳뿐이에요.`);
      pickRegion(r.key); setNote(`가장 가까운 ${fullName(r)} 결과예요. 약 ${Math.max(1, d)}km 떨어져 있어요.`);
    }, () => setNote('위치를 확인하지 못했어요. 지역을 직접 골라 주세요.'), { timeout: 8000, maximumAge: 600000 });
  }
  function pickRegion(key: string) { setWide(false); setTouched(true); setAll(false); setNote(''); save({ region: key, combo: null }); }

  if (view === 'make') return (
    <div className="detail make">
      <Link className="crumb" href={topic.path + tail}>{topic.hook}</Link>
      <div className="ex-title"><h1>사지 않은 영수증</h1><p>고른 그대로 만들었어요. 저장하거나 바로 올려 보세요.</p></div>
      <Receipt paper={paper} date={plan.date} />
      <section aria-labelledby="spread"><h2 id="spread">릴스와 게시물로 올려요</h2><Spread date={plan.date} story={story} /></section>
      {combo && lines.some((l) => l.choice === 'borrow') && <section aria-labelledby="visit"><h2 id="visit">빌리러 갈 날을 정해요</h2>
        <VisitDay title={`${topic.name} 빌리러 가기`} url={story.url} visits={combo.places.map((x: Place) => ({ name: x.name, addr: x.addr, phone: x.phone, hours: x.hours, items: lines.filter((l) => l.choice === 'borrow' && l.place?.id === x.id).map((l) => l.name) })).filter((v) => v.items.length)} /></section>}
    </div>
  );
  return (
    <div className="detail plan">
      <div className="ex-title"><h1>{topic.hook}</h1></div>
      <ChatRoom week={lead.week} href={questionUrl(lead.slug)}>
        <p className="ask">{lead.text}</p>
        {lead.quotes.map((q) => <Speech key={q.model} model={q.model}>{q.text}</Speech>)}
        <p className="room-count">{said}</p>
        <Ours>{topic.bridge} <b>{found}</b></Ours>
      </ChatRoom>

      {need.length > 0 && <section aria-labelledby="cost"><h2 id="cost">사면 얼마, 빌리면 얼마?</h2><Versus {...versus} /></section>}

      {need.length > 0 && <section className="spots" aria-labelledby="where">
        <h2 id="where">어디서 빌리나요?</h2>
        <p className="muted" role="status">{note || (touched ? `숫자는 ${one ? '빌려주는 곳' : '빌릴 수 있는 준비물'} 수예요.` : `${josa(fullName(region), '을', '를')} 예로 골라 뒀어요. 사는 지역으로 바꿔 보세요.`)}</p>
        <KoreaMap unit={unit} regions={spots} count={has} sum={inSido} sido={wide ? null : region.sido} region={region.key}
          onSido={(s) => pickRegion([...spots].filter((r) => r.sido === s).sort((x, y) => has(y) - has(x))[0].key)} onRegion={pickRegion} onReset={() => setWide(true)} />
        <div className="where"><span className="Input_selectWrap"><select className="Input_select ds-key" aria-label="지역" value={region.key} onChange={(e) => pickRegion(e.target.value)}>
          {!spots.some((r) => r.key === region.key) && <option value={region.key}>{fullName(region)} (0{unit})</option>}
          {spots.map((r) => <option key={r.key} value={r.key}>{fullName(r)} ({has(r)}{unit})</option>)}
        </select><svg className="Input_selectChevron" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="m6 9 6 6 6-6" /></svg></span>
          <button type="button" className="toggle ds-key" onClick={locate}>내 주변</button></div>
        {combo ? <Spot combo={combo} /> : <h3>{fullName(region)}에는 빌려주는 곳이 없어요</h3>}
        {missing.length > 0 && <section><h3>{combo ? '여기에 없는 물건' : '가까운 다른 지역'}</h3>
          <ul className="lines">{missing.map((k) => {
            const close = regionsFor(k).filter((r) => r.key !== region.key && km(region, r) <= FAR).sort((x, y) => km(region, x) - km(region, y)).slice(0, 2), same = here.some((x) => x.items[k]);
            return <li key={k}><b>{name(k)}</b> {same ? <Link href={`/${k}/${region.key}`}>{fullName(region)}의 다른 곳</Link> : close.length ? close.map((r) => <Link key={r.key} href={`/${k}/${r.key}`}>{fullName(r)}</Link>) : <Link href={`/${k}`}>전국 지도에서 찾기</Link>}</li>;
          })}</ul></section>}
        {others.length > 0 && <section><h3>다른 곳도 있어요</h3>
          <div className="folds">{others.slice(0, all ? undefined : 3).map((c) => (
            <details key={c.id} name="combo"><summary><b>{c.places.map((x) => x.name).join(' + ')}</b><span>{one ? feesText(c.fees) ?? '전화로 확인' : `${c.solved.length}개`}</span></summary>
              <Goods combo={c} near={near} />
              <div className="ds-actions"><button type="button" className="Button_btn Button_md Button_outline" onClick={() => { save({ combo: c.id }); document.querySelector('.spots')?.scrollIntoView({ block: 'start', behavior: 'smooth' }); }}>{c.places.length > 1 ? '이 두 곳으로 바꾸기' : '이곳으로 바꾸기'}</button></div></details>))}</div>
          {!all && others.length > 3 && <button type="button" className="Button_btn Button_md Button_outline more" onClick={() => setAll(true)}>{others.length - 3}곳 더 보기</button>}</section>}
      </section>}

      <section id="decide" aria-labelledby="decide-h">
        <h2 id="decide-h">그래서, 빌릴까요 살까요?</h2>
        <p className="muted">{one ? '고른 대로 영수증에 적혀요.' : '빌릴지도가 고른 준비물이에요. 이미 있으면 ‘필요 없어요’를 누르세요.'}</p>
        {items.map((i) => {
          const spot = combo?.assign[i.key] ? findPlace(combo.assign[i.key])! : null, now = choiceOf(i.key);
          return (
            <article key={i.key} className="need" data-choice={now}>
              <h3>{name(i.key)}</h3>
              {now !== 'skip' && <>
                {!one && <p>{spot ? <>빌리면 <b>{feeText(spot.items[i.key].fee)}</b></> : `${fullName(region)}에는 빌릴 곳이 없어요`}{i.price && <>, 사면 <b>{won(i.price.median)}</b>쯤</>}</p>}
                {spot && <p className="muted">{stockText(near, spot, i.key)}</p>}
              </>}
              <Pick label={`${name(i.key)} 어떻게 할지`} options={spot || now === 'skip' ? CHOICES : CHOICES.slice(1)} value={now} onPick={(v) => choose(i.key, v)} />
              <details className="folds plain"><summary><b>AI가 추천한 {name(i.key)} 보기</b></summary>
                <Evidence data={i} week={week} region={region.key} favor={plan.favor[i.key]} onFavor={(x) => { const { [i.key]: old, ...rest } = plan.favor; save({ favor: old === x ? rest : { ...rest, [i.key]: x }, combo: null }); }} /></details>
            </article>
          );
        })}
        <Link className="Button_btn Button_lg Button_primary make-go" href={`${topic.path}/make${tail}`}>사지 않은 영수증 만들기</Link>
      </section>
      <Source week={week} stale={stale} category={findItem(items[0].key)!.category} />
      <div className="toast-host" role="status">{toast && <div key={toast.id} className="ds-toast" onAnimationEnd={() => setToast(null)}><b>{toast.text}</b></div>}</div>
    </div>
  );
}

type Near = ReturnType<typeof closeness>;
/** 그곳에 등록된 실제 이름과, AI가 말한 제품에 얼마나 가까운지 */
function stockText(near: Near, p: Place, k: string) {
  const hit = near.at(p.id, k), { models } = p.items[k];
  if (hit) return `${hit.model}, ${hit.product.level === 'tip' ? LEVEL_TEXT.tip : `${josa(hit.product.name, '과', '와')} ${LEVEL_TEXT[hit.level]}`}`;
  return models.length ? `${models.slice(0, 2).join(', ')}${models.length > 2 ? ` 외 ${models.length - 2}가지` : ''}` : '종류는 전화로 확인하세요';
}
const Goods = ({ combo, near }: { combo: Combo; near: Near }) => (
  <ul className="goods">{combo.solved.map((k) => { const p = findPlace(combo.assign[k])!; return <li key={k}><b>{findItem(k)!.name}</b><span>{feeText(p.items[k].fee)}</span><p>{stockText(near, p, k)}</p></li>; })}</ul>
);
/** 고른 대여처: 이름, 전화와 길 찾기, 가기 전에 확인할 것 */
const Spot = ({ combo }: { combo: Combo }) => (
  <div className="spot">{combo.places.map((p: Place) => {
    const map = mapUrl(p), { unknown, year } = combo.fees;
    return (
      <div key={p.id}>
        <h3>{p.name}</h3>
        {(p.addr || p.hours || p.note) && <p className="muted">{[p.addr, p.hours, p.note].filter(Boolean).join('. ')}</p>}
        <div className="ds-actions">
          {p.phone && <a className="Button_btn Button_md Button_outline" href={`tel:${p.phone}`}>전화 {p.phone}</a>}
          {map && <a className="Button_btn Button_md Button_outline" href={map} target="_blank" rel="noreferrer">길 찾기</a>}
          {p.web && <a className="Button_btn Button_md Button_outline" href={p.web} target="_blank" rel="noreferrer">인터넷으로 예약하기</a>}
        </div>
        <p className="muted">가기 전에 확인하세요: 지금 남아 있는지, {p.days ? `${p.days}일 동안 빌릴 수 있는지` : '며칠 빌릴 수 있는지'}, {p.who ? `빌릴 수 있는 사람(${p.who})인지` : '사는 곳 제한이 있는지'}{unknown.some((k) => combo.assign[k] === p.id) && ', 요금은 얼마인지'}. <a href={sourceUrl(p.src)} target="_blank" rel="noreferrer">{p.asOf} 보유 목록</a></p>
        {year.filter((y) => y.place === p.id).map((y) => <p className="muted" key={y.key}>{josa(findItem(y.key)!.name, '은', '는')} 한 번 요금 대신 연회비 {won(y.fee)}이에요.</p>)}
      </div>
    );
  })}</div>
);
