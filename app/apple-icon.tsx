import { ImageResponse } from 'next/og';
import { svgUri } from '@/lib/og';
export const size = { width: 180, height: 180 };
export const contentType = 'image/png';
export default async function Icon() {
  return new ImageResponse(<div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#fff' }}><img src={await svgUri('symbol')} alt="" width={128} height={128} /></div>, size);
}
