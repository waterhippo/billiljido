'use client';
import Image from 'next/image';
import { useState } from 'react';
import { bookUrl, photoOf, photoUrl, type Stock } from '@/lib/data';
import { ItemIcon } from './item-icon';

/** 물건 앞의 작은 사진. 누르면 공유누리 원문으로 간다. 사진이 없거나 열리지 않으면 선 그림을 둔다 */
export function Thumb({ item, stock, shown }: { item: string; stock?: Stock; shown?: string }) {
  const [broken, setBroken] = useState(0), [id, no] = photoOf(stock, shown) ?? [];
  if (!id || broken === id) return <span className="thumb"><ItemIcon item={item} /></span>;
  return <a className="thumb" href={bookUrl(no!)} target="_blank" rel="noreferrer" aria-label={`${shown} 공유누리 원문`}>
    <Image src={photoUrl(id)} alt="" width={96} height={96} onError={() => setBroken(id)} /></a>;
}
