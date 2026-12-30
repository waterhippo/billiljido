import type { ReactNode } from 'react';
import eshare from '@/data/rental/eshare.json';
import sources from '@/data/rental/sources.json';
import { aiItems } from '@/lib/ai';
import { ESHARE_URL, ITEMS, PLACES, REGIONS, dateText, placesFor, sourceUrl, weekText } from '@/lib/data';
import { getWeek } from '@/lib/genrank';
import { HOME_URL } from '@/lib/links';
import { breakEven } from '@/lib/recommend.mjs';
import { LEVEL_TEXT } from '@/lib/match.mjs';
import { won } from '@/lib/verdict.mjs';

const Lane = ({ href, name, children, to }: { href: string; name: string; children: ReactNode; to: ReactNode }) => (
  <li className="lane">
    <a className="from ds-key" href={href} target="_blank" rel="noreferrer">{name}
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" /></svg></a>
    <div className="pipe">{children}</div>
    <div className="to">{to}</div>
  </li>
);

/** 정보 출처와 기준. /about 페이지와 화면 위에 펼쳐지는 안내가 함께 쓴다 */
export async function Guide() {
  const w = await getWeek();
  const used = new Set(PLACES.map((p) => p.src));
  const list = sources.filter((s) => used.has(s.id)), files = PLACES.filter((p) => p.src !== 'eshare').length;
  // 실제 값으로 보여 주는 계산 예시: 사는 값을 알고 요금을 받는 곳이 있는 물건 가운데 값이 가장 큰 것
  const ai = aiItems(w), paid = (key: string) => placesFor(key).find((p) => (p.items[key].fee?.per?.[1] ?? 0) > 0);
  const item = [...ITEMS].filter((i) => ai[i.key].price && paid(i.key)).sort((a, b) => ai[b.key].price!.median - ai[a.key].price!.median)[0] ?? ITEMS[0];
  const price = ai[item.key].price?.median ?? null, shop = paid(item.key), fee = shop?.items[item.key].fee ?? null;
  const turn = breakEven(price, fee);
  return (
    <div className="about">
      <h1>이 정보는 어디서 왔나요?</h1>
      <p>공개된 자료 네 가지를 정리해서 한 화면에 보여&nbsp;드려요.</p>

      <ol className="flow">
        <Lane href="https://www.data.go.kr" name="공공데이터포털" to={<><span>빌리면</span><b>{files}곳</b></>}>
          <p>공공기관이 올린 파일 {list.length}개를 모았어요.</p>
          <p>물건, 요금, 전화번호를 지역별로 정리해요.</p>
          <p>{dateText('2026-12-26')}에 받은 자료예요.</p></Lane>
        <Lane href={ESHARE_URL} name="공유누리" to={<><span>빌리면</span><b>{PLACES.length - files}곳 더</b></>}>
          <p>올라온 물건 {eshare.total.toLocaleString('ko-KR')}개에서 우리가 다루는 물건 {eshare.rows.length.toLocaleString('ko-KR')}개를 골랐어요.</p>
          <p>물건 사진과 원문은 공유누리로 이어 드려요.</p>
          <p>{dateText(eshare.day)}에 받은 자료예요.</p></Lane>
        <Lane href={HOME_URL} name="GenRank.com" to={<><span>사면</span><b>{price ? won(price) : '제품 보기'}</b></>}>
          <p>AI 서비스 {w.panel}곳의 답 {w.answers}개를 살펴봐요.</p>
          <p>가격과 제품, 고르는 방법을 찾아요.</p>
          <p>{weekText(w.week)}이고, 매주 바뀌어요.</p></Lane>
        <Lane href="https://www.geoboundaries.org" name="geoBoundaries" to={<><span>지도</span><b>{REGIONS.length}개 지역</b></>}>
          <p>시군구 경계를 간단하게 줄여서 그려요.</p>
          <p><a href="https://www.citypopulation.de" target="_blank" rel="noreferrer">citypopulation.de</a> 자료도 함께 썼어요.</p>
          <p>두 자료 모두 <a href="https://creativecommons.org/licenses/by/3.0/" target="_blank" rel="noreferrer">CC BY 3.0</a>이에요.</p></Lane>
      </ol>

      {price && fee?.per && turn && <section><h2>몇 번 쓰면 사는 게 더 쌀까요?</h2>
        <dl className="sum">
          <div><dt>{won(price)}</dt><dd>{item.name} 사는 가격</dd></div>
          <div><i aria-label="나누기">÷</i><dt>{won(fee.per[1])}</dt><dd>한 번 빌리는 요금 ({shop!.name})</dd></div>
          <div className="ans"><i aria-label="은">=</i><dt>{turn}번</dt><dd>이보다 많이 쓰면 사는 게 더 싸요</dd></div>
        </dl>
        <p className="muted">사는 가격은 AI가 말한 가격을 줄 세웠을 때 가운데 있는 가격이에요. 요금이 여러 가지면 가장 비싼 요금으로 계산하고, 교통비와 보증금은 넣지&nbsp;않아요.</p></section>}

      <section><h2>AI가 말한 제품을 어떻게 찾았나요?</h2>
        <p>AI 답에 나온 이름과 대여 목록에 적힌 이름을 맞대어 봐요. 얼마나 가까운지는 이렇게 나눠서 적어&nbsp;둬요.</p>
        <table className="levels"><thead><tr><th scope="col">화면에 적는 말</th><th scope="col">뜻</th><th scope="col">예</th></tr></thead><tbody>
          <tr><th scope="row">{LEVEL_TEXT.name}</th><td>띄어쓰기와 종류 이름을 빼면 같아요</td><td>할리갈리, 보드게임(할리갈리)</td></tr>
          <tr><th scope="row">{LEVEL_TEXT.version}</th><td>같은 제품의 다른 판이에요</td><td>할리갈리, 할리갈리[디럭스]</td></tr>
          <tr><th scope="row">{LEVEL_TEXT.brand}</th><td>브랜드만 확인했어요</td><td>코베아, 텐트(코베아 아이거)</td></tr>
          <tr><th scope="row">{LEVEL_TEXT.tip}</th><td>AI가 말한 고르는 기준을 이름에서 확인했어요</td><td>설치가 쉬운 것, 원터치 팝업</td></tr>
        </tbody></table>
        <p className="muted">넷 다 아니면 쓰임새가 같은 물건으로만 보여 드리고, 특징을 짐작해서 적지&nbsp;않아요.</p></section>

      <section><h2>첫 질문과 순서는 어떻게 정했나요?</h2>
        <ul className="facts">
          <li><b>첫 문장 아래 질문은 GenRank.com에 실제로 있는 질문이에요.</b> 답 몇 개 중 몇 개가 그 말을 했는지 세어 적고, 질문마다 측정한 주를 따로 적어요. 대화방 위 GenRank.com을 누르면 원문으로 가요.</li>
          <li><b>물건 글의 숫자는 가장 많이 나온 제품이에요.</b> 그 물건 질문의 답 가운데 그 제품을 말한 답의 수예요. ‘사면’은 AI 답에 적힌 가격의 가운데값이고, 빌릴 수 있는 물건끼리만 견줘요.</li>
          <li><b>인증은 영수증, 릴스 영상, 게시물 그림 세 가지예요.</b> 모두 내 기기에서 만들어요. 릴스 영상과 게시물 그림은 서버로 보내지 않고, 위치나 이름은 들어가지&nbsp;않아요.</li>
        </ul></section>
      <section><h2>준비물은 어떻게 골랐나요?</h2>
        <ul className="facts">
          <li><b>묶음은 빌릴지도가 골랐어요.</b> AI에게는 물건마다 따로 물었어요. AI가 준비물 전체를 추천한 것은 아니에요.</li>
          <li><b>한 곳에서 많이 빌릴 수 있는 순서예요.</b> 같으면 이름이 가까운 곳, 요금을 아는 곳, 요금이 낮은 곳을 먼저 보여&nbsp;드려요. 두 곳은 더 많이 빌릴 수 있을 때만 권해요.</li>
          <li><b>모르는 요금은 무료로 치지 않아요.</b> 예상 지출 차이는 빌리기로 정한 물건 중 사는 가격과 한 번 요금을 모두 아는 것만 견줘요.</li>
          <li><b>정한 것은 이 브라우저에만 저장해요.</b> 위치는 ‘내 주변’을 누를 때만 쓰고 어디에도 보내지&nbsp;않아요.</li>
        </ul></section>

      <section><h2>지도의 추천은 어떤 순서인가요?</h2>
        <dl className="sum">
          <div><dt>아끼는 돈</dt><dd>사는 가격에서 가장 싼 요금을 뺀 금액</dd></div>
          <div><i aria-label="그리고">+</i><dt>빌릴 곳</dt><dd>고른 지역에서 빌려주는 곳의 수</dd></div>
        </dl>
        <p className="muted">둘 다 클수록 먼저 보여&nbsp;드려요. 지역을 고르기 전에는 서울을 기준으로 해요. 무엇을 눌렀는지는 모으지&nbsp;않아요.</p></section>

      <section><h2>이용하기 전에 알아 두세요</h2>
        <ul className="facts">
          <li><b>가기 전에 전화하세요.</b> 지금 물건이 남아 있는지는 여기서 알 수&nbsp;없어요. 주민에게만 빌려주는 곳도 있어요.</li>
          <li><b>가격은 바뀔 수&nbsp;있어요.</b> AI가 답한 때의 가격이니 사기&nbsp;전에 확인하세요.</li>
          <li><b>제품 순서는 품질 순위가&nbsp;아니에요.</b> 최근 4주 동안 AI 답에 자주 나온 것부터 보여&nbsp;드려요. 쇼핑 링크로 돈을 받지&nbsp;않아요.</li>
          <li><b>‘무료만’은 확실한 곳만 보여&nbsp;드려요.</b> 요금을 받는 물건이 섞였거나 요금을 알 수&nbsp;없는 곳은 빠져요.</li>
        </ul></section>

      <section><h2>더 자세히</h2>
        <div className="folds">
          <details><summary><b>받은 파일과 이용 조건</b><span>{list.length}개</span></summary>
            <ul className="lines">{list.map((s) => <li key={s.id}><a href={sourceUrl(s.id)} target="_blank" rel="noreferrer">{s.name.replaceAll('_', ' ')}</a> <span className="muted">{s.mod} 수정, {s.lic}</span></li>)}</ul></details>
          <details><summary><b>AI 답에서 정보를 찾는 방법</b></summary>
            <p>‘대여’, ‘렌탈’, ‘빌리다’가 들어간 문장을 찾아요. “빌리브나인”처럼 이름에 들어간 글자는 빼요. 이번에는 답 {w.answers}개 중 {w.mentions}개가 빌리는 방법을 말했어요.</p>
            <p>가격은 “119,000원”처럼 정확히 적힌 것을 쓰고, 5개가 안 되면 “4만 원대”처럼 적힌 것도 더해요. 그래도 모자라면 보여&nbsp;드리지&nbsp;않아요. “37만 9,900원”은 379,900원으로 읽고, “1,000원~5,000원”의 뒤쪽 값과 정가, 예산을 되묻는 문장은 세지&nbsp;않아요. 답 하나에만 적힌 가격은 쓰지 않고, 두 답 이상에 적혀 있을 때만 보여&nbsp;드려요. 가격이 답 몇 개에서 나왔는지도 함께 적어요.</p>
            <p>제품은 이번 주 답에 나온 것만 보여&nbsp;드려요. 추천 이유와 가격은 그 제품을 설명한 문장에서 가져오고, 없으면 비워&nbsp;둬요.</p></details>
          <details><summary><b>지도 이름표의 위치</b></summary>
            <p>이름표는 지역 가운데에 놓은 것이라 빌리는 곳의 정확한 위치가 아니에요. 가는 길은 ‘길 찾기’로 네이버 지도에서 확인하세요.</p></details>
          <details><summary><b>AI 로고</b></summary>
            <p>로고는 각 회사의 상표예요. 어느 AI의 답인지 알려&nbsp;드리려고만 쓰고, 이 회사들과 제휴하거나 보증받지&nbsp;않았어요.</p></details>
        </div></section>
    </div>
  );
}
