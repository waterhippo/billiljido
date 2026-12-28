import type { Metadata } from 'next';
import { MyPlans } from '@/components/my-plans';
export const metadata: Metadata = { title: '내 준비물', description: '빌리기로 한 물건과 살 물건을 이 브라우저에 모아 둡니다.', robots: { index: false }, alternates: { canonical: '/card' } };
export default function Card() { return <div className="about"><h1>내 준비물</h1><p>정한 것은 이 브라우저에만 저장되고 어디에도 보내지&nbsp;않아요.</p><MyPlans /></div>; }
