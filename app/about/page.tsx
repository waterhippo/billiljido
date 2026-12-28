import type { Metadata } from 'next';
import { Guide } from '@/components/guide';
export const revalidate = 21600;
export const metadata: Metadata = { title: '정보 출처와 기준', description: '빌릴지도의 정보가 어디서 와서 어떻게 정리되고 화면 어디에 보이는지 알려 드려요.', alternates: { canonical: '/about' } };
export default function About() { return <Guide />; }
