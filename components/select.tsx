import type { ReactNode } from 'react';
import { REGIONS, fullName, type Region } from '@/lib/data';

/** 기기의 고르기 창을 그대로 쓰는 버튼 */
export const Select = ({ label, value, onPick, children }: { label: string; value: string; onPick: (v: string) => void; children: ReactNode }) => (
  <span className="Input_selectWrap"><select className="Input_select ds-key" aria-label={label} value={value} onChange={(e) => onPick(e.target.value)}>{children}</select>
    <svg className="Input_selectChevron" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="m6 9 6 6 6-6" /></svg></span>
);
/** 시도로 묶은 지역 */
export const RegionOptions = ({ regions = REGIONS, note }: { regions?: readonly Region[]; note?: (r: Region) => string }) =>
  [...Map.groupBy(regions, (r) => r.sido)].map(([sido, list]) => <optgroup key={sido} label={sido}>{list.map((r) => <option key={r.key} value={r.key}>{fullName(r)}{note?.(r)}</option>)}</optgroup>);
