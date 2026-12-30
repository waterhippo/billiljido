'use client';
import Link from 'next/link';
/** 화면을 그리다 실패했을 때. 다시 받아 보거나 처음 화면으로 간다 */
export default function ErrorPage({ retry }: { error: unknown; retry: () => void }) {
  return <><h1 className="lead">화면을 불러오지 못했어요</h1><p>GenRank.com 자료나 대여 목록을 읽다가 멈췄어요. 잠시 뒤 다시 시도해 주세요.</p>
    <p><button type="button" className="Button_btn Button_lg Button_primary" onClick={() => retry()}>다시 시도</button> <Link className="Button_btn Button_lg Button_outline" href="/">처음 화면으로</Link></p></>;
}
