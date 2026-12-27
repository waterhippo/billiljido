import type { Metadata } from 'next';
import { LoanCard } from '@/components/loan-card';
export const metadata: Metadata = { title: '내 대출카드', description: '빌린 물건과 반납일을 이 기기에 적어 두고 달력에 넣으세요.', robots: { index: false } };
export default function Page() {
  return <><h1 className="lead">내 대출카드</h1><p className="muted">이 기기에만 저장합니다. 서버로 보내지 않습니다.</p><LoanCard /></>;
}
