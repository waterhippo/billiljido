import type { Metadata } from 'next';
import { getWeek } from '@/lib/genrank';
import { PLACES, REGIONS, sourceUrl, weekText } from '@/lib/data';
import sources from '@/data/rental/sources.json';
export const revalidate = 21600;
export const metadata: Metadata = { title: '자료와 규칙', description: '대여 목록의 출처, AI 답을 센 방법, 빌리세요와 사세요를 정하는 규칙을 적었습니다.', alternates: { canonical: '/about' } };
export default async function About() {
  const w = await getWeek();
  const used = new Set(PLACES.map((p) => p.src));
  const list = sources.filter((s) => used.has(s.id));
  return (
    <div className="prose">
      <h1 className="lead">자료와 규칙</h1>
      <section><h2>빌리세요와 사세요를 정하는 규칙</h2>
        <ul className="lines">
          <li>한 달에 한 번 넘게 쓰면 “사세요”입니다. 장난감은 예외입니다.</li>
          <li>목록의 가장 비싼 요금에 횟수를 곱한 값이 사려던 가격 이상이면 “사세요”입니다.</li>
          <li>나머지는 “빌리세요”입니다. 교통비와 보증금은 계산에 넣지 않습니다.</li>
        </ul></section>
      <section><h2>“추천”을 정하는 규칙</h2>
        <p>물건은 아끼는 돈(AI 답에 적힌 가격의 가운데값에서 가장 낮은 요금을 뺀 값)이 크고 빌릴 곳이 많은 순서입니다. 지역을 고르면 그 동네에 있는 물건이 먼저입니다. 지역은 빌려주는 곳이 많은 순서이고, 내 위치를 켜면 가까운 순서입니다. 누가 무엇을 눌렀는지는 모으지 않습니다.</p></section>
      <section><h2>AI 답을 센 방법</h2>
        <p>GenRank.com이 AI 서비스 6곳에 물은 답의 원문에서 대여, 렌탈, 빌리다가 들어간 문장을 찾았습니다. “빌리브나인”처럼 이름에 든 글자는 뺐습니다. 이번 측정의 답은 {w.answers}개이고 그중 {w.mentions}개가 빌리는 방법을 말했습니다.</p>
        <p>“사면”에 보이는 브랜드·제품은 이번 주 답에 이름이 나온 것이고, 최근 4주 답에 나온 횟수로 줄 세웠습니다. GenRank의 순위나 판매량, 품질이 아닙니다. 추천 이유와 값은 그 제품만 설명한 줄에서 옮겼고, 찾지 못하면 비워 둡니다. 값은 답이 나온 때의 것이니 사기 전에 확인하세요. 쇼핑 링크로 받는 돈은 없습니다.</p>
        <p>사는 값은 답에 “119,000원”처럼 원 단위로 적힌 가격의 가운데값입니다. 5개가 안 되면 “4만 원대”처럼 적힌 값을 더하고, 그래도 모자라면 비워 둡니다.</p>
        <p className="muted">{weekText(w.week)}, 출처: <a href="https://www.genrank.com/ko-kr">GenRank.com</a></p></section>
      <section><h2>대여 목록</h2>
        <p>공공데이터포털에서 2026년 12월 26일에 받은 파일 {list.length}개로 {REGIONS.length}개 지역, {PLACES.length}곳을 정리했습니다. 한 번이라도 돈을 내는 물건이 섞인 곳과 요금을 적지 않은 곳은 “무료만”에서 뺍니다. 2025년 자료에는 “방문 전 전화 확인”을 붙였습니다. 보유 목록이라 지금 남아 있는지는 알 수 없습니다. 주민에게만 빌려주는 곳도 있습니다.</p>
        <ul className="lines">{list.map((s) => <li key={s.id}><a href={sourceUrl(s.id)}>{s.name.replaceAll('_', ' ')}</a> <span className="muted">{s.mod} 수정, {s.lic}</span></li>)}</ul></section>
      <section><h2>지도</h2><p>시군구 경계는 <a href="https://www.geoboundaries.org">geoBoundaries</a>와 <a href="https://www.citypopulation.de">citypopulation.de</a>의 자료(<a href="https://creativecommons.org/licenses/by/3.0/">CC BY 3.0</a>)를 줄여서 그렸습니다. 이름표는 지역의 가운데이며 대여처의 정확한 위치가 아닙니다. 길은 네이버 지도에서 찾으세요.</p></section>
    </div>
  );
}
