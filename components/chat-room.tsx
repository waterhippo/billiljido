import type { ReactNode } from 'react';
import { weekText } from '@/lib/data';

const LOGO = process.env.NEXT_PUBLIC_GENRANK_LOGO;
/** GenRank.com 로고. 파일이 없으면 첫 글자 */
export const GenRankMark = () => (LOGO ? <img className="face gr" src={LOGO} alt="" width={36} height={36} /> : <span className="face gr" aria-hidden>G</span>);
/**
 * GenRank.com의 대화방. 맨 위 프로필을 누르면 그 질문의 원문으로 간다.
 * 안에는 내 질문(.ask), AI의 답(Speech), 빌릴지도의 답(Ours)이 들어간다.
 */
export function ChatRoom({ week, href, children }: { week: string; href: string; children: ReactNode }) {
  return (
    <section className="room" aria-label="GenRank.com에서 가져온 AI 답">
      <a className="room-head" href={href} target="_blank" rel="noreferrer">
        <GenRankMark />
        <span><b>GenRank.com</b><small>AI에게 물은 답을 매주 모아요. {weekText(week)}</small></span>
        <i>원문 보기</i>
      </a>
      <div className="chat">{children}</div>
    </section>
  );
}
/** 빌릴지도가 공공 대여 목록에서 찾아 잇는 말 */
export const Ours = ({ children }: { children: ReactNode }) => (
  <div className="speech ours"><span className="face"><img src="/brand/symbol.svg" alt="" width={22} height={22} /></span><b>빌릴지도</b>
    <p>{children}<small>출처: <a href="https://www.data.go.kr" target="_blank" rel="noreferrer">공공데이터포털</a>, <a href="https://www.eshare.go.kr" target="_blank" rel="noreferrer">공유누리</a></small></p></div>
);
