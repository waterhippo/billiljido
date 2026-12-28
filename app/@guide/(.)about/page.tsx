import { Guide } from '@/components/guide';
import { GuideSheet } from '@/components/guide-sheet';
export const revalidate = 21600;
/** 화면 안에서 안내를 열면 페이지를 옮기지 않고 그 위에 펼친다. 닫으면 보던 화면 그대로다 */
export default function Page() { return <GuideSheet><Guide /></GuideSheet>; }
