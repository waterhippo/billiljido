'use client';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { PLACES, SITE, findItem, findPlace, findRegion, fullName, km, mapUrl, regionsFor, sourceUrl, type Place } from '@/lib/data';
import type { Lead } from '@/lib/genrank';
import { josa } from '@/lib/ko.mjs';
import { questionUrl } from '@/lib/links';
import { LEVEL_TEXT } from '@/lib/match.mjs';
import { closeness, findCombos, itemsOfRegion, regionsWith, versusOf, type Combo, type PlanItem, type Topic } from '@/lib/plan';
import { feesText } from '@/lib/receipt.mjs';
import { readPlan, today, writePlan, type Choice, type Saved, type Want } from '@/lib/saved';
import { feeText, won } from '@/lib/verdict.mjs';
import { ChatRoom, GenRankMark, Ours } from './chat-room';
import { Evidence } from './evidence';
import { KoreaMap } from './korea-map';
import { Receipt, paperOf, type Line } from './receipt';
import { holdBars } from './scroll-bars';
import { Source } from './source';
import { Speech } from './speech';
import { Spread } from './spread';
import { Versus } from './versus';
import { VisitDay } from './visit-day';

const WANTS: [Want, string][] = [['need', '필요해요'], ['have', '있어요'], ['skip', '필요 없어요']];
const CHOICES: [Choice, string][] = [['borrow', '빌릴래요'], ['buy', '살래요'], ['think', '고민 중']];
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
 * 상세: AI 답 → 사면·빌리면 → 준비물 → 지도와 빌릴 곳 → 정하기 → 만들기로. 만들기: 영수증 → 릴스 영상·게시물 그림
 */
export function Planner({ topic, items, start, week, stale, lead: main, leads = [], pick, view = 'detail' }: { view?: 'detail' | 'make'; leads?: Lead[]; pick?: string; topic: Topic; items: PlanItem[]; start: string; week: string; stale: boolean; lead: Lead }) {
  const first: Saved = { want: Object.fromEntries(items.map((i) => [i.key, topic.later.some((l) => l === i.key) ? 'skip' : 'need'])), choice: {}, favor: {}, region: start, combo: null, date: week };
  const [plan, setPlan] = useState(first), [lead, setLead] = useState(() => leads.find((l) => l.slug === pick) ?? main);
  const [touched, setTouched] = useState(false); // 지역을 직접 골랐는지
  const [wide, setWide] = useState(false); // 지도를 전국으로 넓혔는지
  const [note, setNote] = useState(''), [all, setAll] = useState(false), [toast, setToast] = useState<{ id: number; text: string } | null>(null);
  const sharer = useRef<(() => void) | null>(null);
  useEffect(() => {
    const old = readPlan(topic.key);
    if (old && findRegion(old.region)) { setPlan({ ...first, ...old, want: { ...first.want, ...old.want } }); setTouched(true); }
    else setPlan((p) => ({ ...p, date: today() }));
    // 피드에서 누른 질문(#질문)이 있으면 그 질문으로 말을 연다
    const picked = leads.find((l) => `#${l.slug}` === location.hash);
    if (picked) setLead(picked);
    // 예전 주소(#record, #receipt, #share)는 만들기로 데려간다
    if (view === 'detail' && ['#record', '#receipt', '#share'].includes(location.hash)) location.replace(`${topic.path}/make`);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function save(next: Partial<Saved>) { setPlan((p) => { const n = { ...p, ...next, date: today() }; writePlan(topic.key, n); return n; }); }
  const need = items.filter((i) => plan.want[i.key] === 'need').map((i) => i.key), region = findRegion(plan.region)!;
  const near = closeness(items, plan.favor);
  const here = PLACES.filter((p) => p.regions.includes(region.key));
  const { singles, pairs } = findCombos(here, need, near.score);
  const combo = [...singles, ...pairs].find((c) => c.id === plan.combo) ?? singles[0] ?? null;
  const missing = combo?.missing ?? need, name = (k: string) => findItem(k)!.name;
  /** 고른 곳에 없는 물건은 빌리기로 정한 것으로 치지 않는다 */
  const choiceOf = (k: string): Choice => { const c = plan.choice[k] ?? 'think'; return c === 'borrow' && !combo?.assign[k] ? 'think' : c; };
  const lines: Line[] = items.map((i) => ({ key: i.key, name: name(i.key), want: plan.want[i.key], choice: choiceOf(i.key), place: combo?.assign[i.key] ? findPlace(combo.assign[i.key])! : null, price: i.price?.median ?? null }));
  const has = (r: { key: string }) => itemsOfRegion(r.key, need).length;
  const spots = regionsWith(need), others = [...pairs, ...singles].filter((c) => c.id !== combo?.id);
  const where = combo ? `${fullName(region)} ${combo.places.map((p) => p.name).join(', ')}` : fullName(region);
  const found = !need.length ? '준비할 물건이 없어요.' : combo ? `${where}에 준비물 ${need.length}개 중 ${combo.solved.length}개가 있어요.` : `${fullName(region)}에는 빌려주는 곳이 없어요.`;
  const said = `AI 답 ${lead.answers}개 중 ${lead.said}개가 ${lead.say}`;
  const versus = versusOf(items, combo?.solved ?? [], combo?.fees ?? null, combo ? combo.places.map((x) => x.name).join(', ') : '');
  const tail = lead === main ? '' : `#${lead.slug}`; // 만들기와 상세를 오갈 때 같은 질문을 잇는다
  const paper = paperOf(lines, topic.name, plan.date, week, lead);
  // 아직 정하지 않았으면 찾은 것만으로 이야기를 만든다
  const decided = lines.some((l) => l.want === 'need' && l.choice !== 'think');
  const picked = paper.groups.filter((g) => g.name.startsWith('빌릴래요') || g.name === '살래요').flatMap((g) => g.rows.map(([a, b]): [string, string] => [a, g.name === '살래요' ? '살래요' : b]));
  const story = { hook: topic.hook, ask: lead.text, said, found, source: `출처: GenRank.com ${lead.week} 주${lead.week !== week ? `, ${week} 주` : ''} 측정, 공공데이터포털`, url: `${SITE.replace(/^https?:\/\//, '')}${topic.path}`,
    ...(decided ? { headline: paper.headline, rows: picked, sums: paper.sums }
      : { headline: combo ? `사기 전에 찾아보니 ${need.length}개 중 ${combo.solved.length}개는 빌릴 수 있어요` : '사기 전에 빌릴 곳부터 찾아봤어요', rows: (combo?.solved ?? []).map((k): [string, string] => [name(k), feeText(findPlace(combo!.assign[k])!.items[k].fee)]), sums: [] }) };

  function want(key: string, v: Want) {
    const next = { ...plan.want, [key]: v }, keys = items.filter((i) => next[i.key] === 'need').map((i) => i.key), c = findCombos(here, keys, near.score).singles[0];
    save({ want: next, combo: null });
    setToast({ id: Date.now(), text: !keys.length ? '준비할 물건이 없어요' : c ? `${keys.length}개 중 ${c.solved.length}개를 빌릴 수 있어요${feesText(c.fees) ? `, ${feesText(c.fees)}` : ''}` : `${fullName(region)}에는 빌릴 곳이 없어요` });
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
      <div className="ex-title"><h1>사지 않은 영수증 만들기</h1><p>{story.headline}. 정한 내용 그대로 영수증, 릴스 영상, 게시물 그림이 만들어져요.{!decided && need.length > 0 && <> 아직 정하지 않았다면 <Link href={`${topic.path}#decide`}>빌릴지 살지 먼저 정해 보세요.</Link></>}</p></div>
      <Receipt paper={paper} date={plan.date} />
      {combo && <section aria-labelledby="visit">
        <h2 id="visit">빌리러 갈 날을 달력에 넣어요</h2>
        <p className="muted">{combo.places.map((x) => x.name).join(', ')}의 주소와 전화번호, 빌릴 물건이 함께 들어가요.</p>
        <VisitDay title={`${topic.name} 빌리러 가기`} url={story.url} visits={combo.places.map((x: Place) => ({ name: x.name, addr: x.addr, phone: x.phone, hours: x.hours, items: combo.solved.filter((k) => combo.assign[k] === x.id).map(name) }))} />
      </section>}
      <section aria-labelledby="spread">
        <h2 id="spread">릴스와 게시물로 올려요</h2>
        <p className="muted">영수증과 같은 내용이에요. 올리면 친구도 사기 전에 한 번 찾아볼 거예요.</p>
        <Spread sharer={sharer} date={plan.date} story={story} />
      </section>
    </div>
  );
  return (
    <div className="detail">
      <div className="plan">
        <div className="plan-main">
          <p className="badges"><span className="badge src"><GenRankMark />GenRank.com</span><span className="badge">{topic.name}</span></p>
          <div className="ex-title"><h1>{topic.hook}</h1><p>AI에게 먼저 물어보고, 살 때와 빌릴 때를 견줘 봤어요.</p></div>
          <ChatRoom week={lead.week} href={questionUrl(lead.slug)}>
            <p className="ask">{lead.text}</p>
            {lead.quotes.map((q) => <Speech key={q.model} model={q.model}>{q.text}</Speech>)}
            <p className="room-count">{said}</p>
            <Ours>{topic.bridge} <b>{found}</b></Ours>
          </ChatRoom>
          <h2 className="plan-h">사면 얼마, 빌리면 얼마일까요?</h2>
          <Versus {...versus} />
          <h2 className="plan-h">{items.length > 1 ? '이미 가지고 있는 게 있나요?' : '정말 필요한가요?'}</h2>
          <p className="muted">빌릴지도가 고른 준비물이에요. AI에게는 물건마다 따로 물었어요. 있거나 필요 없는 물건은&nbsp;빼세요.</p>
          {items.map((i) => {
            const same = i.products.filter((p) => p.level !== 'tip'), w = plan.want[i.key], spot = combo?.assign[i.key];
            return (
              <article key={i.key} className="need" data-want={w}>
                <h3>{name(i.key)}</h3>
                <p>{same.length ? <>AI 답 {i.answers}개에 나온 이름 가운데 <b>{same.slice(0, 3).map((p) => p.name).join(', ')}</b>{same.length > 3 ? ' 등을' : josa(same.at(-1)!.name, '을', '를').slice(same.at(-1)!.name.length)} 대여 목록에서 찾았어요.</>
                  : <>AI 답 {i.answers}개에 나온 제품은 대여 목록에 없지만, <b>비슷한 용도의 물건</b>이 있어요.</>}</p>
                <Pick label={`${name(i.key)} 필요한지`} options={WANTS} value={w} onPick={(v) => want(i.key, v)} />
                {w === 'need' && <p className="muted">{spot ? `${findPlace(spot)!.name}, ${findPlace(spot)!.items[i.key].fee ? feeText(findPlace(spot)!.items[i.key].fee) : '요금은 전화로 확인'}` : `${fullName(region)}에는 없어요`}{i.price && `. 사면 ${won(i.price.median)}쯤`}</p>}
                <details className="folds plain"><summary><b>{name(i.key)}, AI에게 물어본 내용</b></summary>
                  <Evidence data={i} week={week} region={region.key} favor={plan.favor[i.key]} onFavor={(p) => { const { [i.key]: old, ...rest } = plan.favor; save({ favor: old === p ? rest : { ...rest, [i.key]: p }, combo: null }); }} /></details>
              </article>
            );
          })}
          <Source week={week} stale={stale} category={findItem(items[0].key)!.category} />
        </div>
        <section className="plan-panel" aria-labelledby="where">
          <h2 id="where">어디서 빌릴 수 있나요?</h2>
          {!need.length ? (
            <div className="empty"><h2>새로 살 물건이 없어요</h2><p>모두 가지고 있거나 필요 없다고 골랐어요. 이대로 준비가 끝났어요.</p>
              <button type="button" className="Button_btn Button_md Button_outline" onClick={() => save({ want: first.want })}>처음 준비물로 되돌리기</button></div>
          ) : <>
            <p className="muted">고른 준비물 {need.length}개를 빌려주는 지역이에요. 숫자는 그 지역에서 빌릴 수 있는 준비물 수예요.</p>
            <KoreaMap unit="개" regions={spots} count={has} sum={(s) => Math.max(0, ...spots.filter((r) => r.sido === s).map(has))} sido={wide ? null : region.sido} region={region.key}
              onSido={(s) => pickRegion([...spots].filter((r) => r.sido === s).sort((a, b) => has(b) - has(a))[0].key)} onRegion={pickRegion} onReset={() => setWide(true)} />
            <div className="where"><span className="Input_selectWrap"><select className="Input_select ds-key" aria-label="지역" value={region.key} onChange={(e) => pickRegion(e.target.value)}>
              {!spots.some((r) => r.key === region.key) && <option value={region.key}>{fullName(region)} (0개)</option>}
              {spots.map((r) => <option key={r.key} value={r.key}>{fullName(r)} ({itemsOfRegion(r.key, need).length}개)</option>)}
            </select><svg className="Input_selectChevron" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="m6 9 6 6 6-6" /></svg></span>
              <button type="button" className="toggle ds-key" onClick={locate}>내 주변</button></div>
            <p className="muted" role="status">{note || (!touched && `준비물을 한 곳에서 가장 많이 빌릴 수 있는 ${josa(fullName(region), '을', '를')} 예로 보여 드려요. 사는 지역으로 바꿔 보세요.`)}</p>
            {combo ? <Spot combo={combo} total={need.length} near={near} /> : <h3>{fullName(region)}에는 이 준비물을 빌려주는 곳이 없어요</h3>}
            {missing.length > 0 && <section><h3>{combo ? '여기서 못 찾은 물건' : '찾지 못한 물건'}</h3>
              <ul className="lines">{missing.map((k) => {
                const close = regionsFor(k).filter((r) => r.key !== region.key && km(region, r) <= FAR).sort((a, b) => km(region, a) - km(region, b)).slice(0, 2), same = here.some((p) => p.items[k]);
                return <li key={k}><b>{name(k)}</b> {same ? <Link href={`/${k}/${region.key}`}>{fullName(region)}의 다른 곳 보기</Link> : close.length ? <>{close.map((r) => <Link key={r.key} href={`/${k}/${r.key}`}>{fullName(r)}에서 보기</Link>)}</> : <Link href={`/${k}`}>가까운 곳에는 없어요. 전국 지도 보기</Link>}</li>;
              })}</ul></section>}
            {others.length > 0 && <section><h3>다른 방법</h3>
              <div className="folds">{others.slice(0, all ? undefined : 4).map((c) => (
                <details key={c.id} name="combo"><summary><b>{c.places.map((p) => p.name).join(' + ')}</b><span>{c.places.length > 1 && '두 곳에서 '}{c.solved.length}개</span></summary>
                  <Goods combo={c} near={near} />
                  <div className="ds-actions"><button type="button" className="Button_btn Button_md Button_outline" onClick={() => { save({ combo: c.id }); document.querySelector('.plan-panel')?.scrollIntoView({ block: 'start', behavior: 'smooth' }); holdBars(); }}>{c.places.length > 1 ? '이 두 곳으로 바꾸기' : '이곳으로 바꾸기'}</button></div></details>))}</div>
              {!all && others.length > 4 && <button type="button" className="Button_btn Button_md Button_outline more" onClick={() => setAll(true)}>{others.length - 4}곳 더 보기</button>}</section>}
          </>}
        </section>
        <section className="plan-end" id="decide" aria-labelledby="decide-h">
          <h2 id="decide-h">그래서, 살까요 빌릴까요?</h2>
          <p className="muted">물건마다 정하면 영수증과 영상에 그대로 적혀요.</p>
          {!need.length ? <p>준비할 물건이 없어요. 이대로 준비가 끝났어요.</p> : <section className="decide">
            {need.map((k) => { const spot = combo?.assign[k]; return <div key={k}><b>{name(k)}</b><small>{spot ? `${findPlace(spot)!.name}, ${feeText(findPlace(spot)!.items[k].fee)}` : `${fullName(region)}에는 빌릴 곳이 없어요`}</small>
              <Pick label={`${name(k)} 어떻게 할지`} options={spot ? CHOICES : CHOICES.slice(1)} value={choiceOf(k)} onPick={(v) => save({ choice: { ...plan.choice, [k]: v } })} /></div>; })}
            {combo && combo.solved.some((k) => choiceOf(k) !== 'borrow') && <button type="button" className="toggle ds-key" onClick={() => save({ choice: { ...plan.choice, ...Object.fromEntries(combo.solved.map((k) => [k, 'borrow' as const])) } })}>{combo.solved.length}개 모두 빌릴래요</button>}
          </section>}
          <Link className="Button_btn Button_lg Button_primary make-go" href={`${topic.path}/make${tail}`}>사지 않은 영수증 만들기</Link>
          <p className="muted">영수증, 릴스 영상, 게시물 그림을 만들어 인증하고 공유해요.</p>
        </section>
      </div>
      <div className="toast-host" role="status">{toast && <div key={toast.id} className="ds-toast" onAnimationEnd={() => setToast(null)}><b>{toast.text}</b></div>}</div>
    </div>
  );
}

type Near = ReturnType<typeof closeness>;
/** 물건마다 실제 등록된 이름, 얼마나 가까운지, 요금 */
function Goods({ combo, near, at }: { combo: Combo; near: Near; at?: string }) {
  return (
    <ul className="goods">{combo.solved.filter((k) => !at || combo.assign[k] === at).map((k) => {
      const p = findPlace(combo.assign[k])!, hit = near.at(p.id, k), s = p.items[k];
      return <li key={k}><b>{findItem(k)!.name}</b><span>{feeText(s.fee)}</span>
        <p>{hit ? `${hit.model}, ${hit.product.level === 'tip' ? LEVEL_TEXT.tip : `${josa(hit.product.name, '과', '와')} ${LEVEL_TEXT[hit.level]}`}` : s.models.length ? `${s.models.slice(0, 2).join(', ')}${s.models.length > 2 ? ` 외 ${s.models.length - 2}가지` : ''}` : '종류는 전화로 확인하세요'}</p></li>;
    })}</ul>
  );
}
function Spot({ combo, total, near }: { combo: Combo; total: number; near: Near }) {
  const fees = feesText(combo.fees), { unknown, year } = combo.fees;
  return (
    <div className="spot">
      <h2>{combo.places.length > 1 ? '두 곳에서' : '한 곳에서'} {total}개 중 {combo.solved.length}개를 찾았어요</h2>
      {combo.places.map((p: Place) => {
        const map = mapUrl(p);
        return (
          <div key={p.id}>
            <h3>{p.name}</h3>
            <Goods combo={combo} near={near} at={p.id} />
            <div className="ds-actions">
              {p.phone && <a className="Button_btn Button_md Button_outline" href={`tel:${p.phone}`}>전화 {p.phone}</a>}
              {map && <a className="Button_btn Button_md Button_outline" href={map} target="_blank" rel="noreferrer">길 찾기</a>}
              {p.web && <a className="Button_btn Button_md Button_outline" href={p.web} target="_blank" rel="noreferrer">인터넷으로 예약하기</a>}
            </div>
            <p className="muted">가기 전에 확인하세요: 지금 남아 있는지, {p.days ? `${p.days}일 동안 빌릴 수 있는지` : '며칠 빌릴 수 있는지'}, {p.who ? `빌릴 수 있는 사람(${p.who})인지` : '사는 곳 제한이 있는지'}{unknown.some((k) => combo.assign[k] === p.id) && ', 요금은 얼마인지'}.</p>
            <p className="muted">{[p.addr, p.hours, p.note].filter(Boolean).join('. ')} <a href={sourceUrl(p.src)} target="_blank" rel="noreferrer">{p.asOf} 기준 보유 목록</a>이라 지금 빌릴 수 있는지는 달라질 수&nbsp;있어요.</p>
          </div>
        );
      })}
      {(fees || year.length > 0) && <p className="spot-sum">{fees && <>한 번씩 빌리면 <b>{fees}</b></>}{unknown.length > 0 && fees && ` (${unknown.map((k) => findItem(k)!.name).join(', ')} 요금은 빼고)`}{year.map((y) => <span key={y.key}> {josa(findItem(y.key)!.name, '은', '는')} 연회비 {won(y.fee)}</span>)}</p>}
      {!fees && !year.length && <p className="spot-sum">요금이 자료에 없어요. 전화로 확인하세요.</p>}
    </div>
  );
}
