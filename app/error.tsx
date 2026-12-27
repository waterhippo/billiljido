'use client';
export default function ErrorPage({ reset }: { reset: () => void }) { return <><h1 className="lead">화면을 불러오지 못했습니다</h1><p>잠시 뒤 다시 시도해 주세요.</p><p><button type="button" className="Button_btn Button_lg Button_primary" onClick={reset}>다시 시도</button></p></>; }
