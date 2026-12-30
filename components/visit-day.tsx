'use client';
import { useEffect, useState } from 'react';

export type Visit = { name: string; addr?: string; phone?: string; hours?: string; items: string[]; bring?: string; book?: string[] };
const esc = (s: string) => s.replace(/\\/g, '\\\\').replace(/([,;])/g, '\\$1').replace(/\n/g, '\\n');
const day = (d: Date) => [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')];

/** 빌리러 갈 날을 휴대폰 달력에 넣는다. 달력 파일(.ics)을 기기에서 만들고 어디에도 보내지 않는다 */
export function VisitDay({ title, visits, url }: { title: string; visits: Visit[]; url: string }) {
  const [date, setDate] = useState(''), [min, setMin] = useState(''), [note, setNote] = useState('');
  // 기본은 돌아오는 토요일. 서버와 기기의 날짜가 다를 수 있어 화면이 뜬 뒤에 정한다
  useEffect(() => { const d = new Date(); setMin(day(d).join('-')); d.setDate(d.getDate() + ((6 - d.getDay() + 7) % 7 || 7)); setDate(day(d).join('-')); }, []);
  function save() {
    if (!date) return setNote('날짜를 골라 주세요.');
    const start = new Date(`${date}T00:00:00`), end = new Date(start); end.setDate(end.getDate() + 1);
    const text = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//billiljido//KO', ...visits.flatMap((v, i) => [
      'BEGIN:VEVENT', `UID:${date}-${i}-${Date.now()}@billiljido`, `DTSTAMP:${new Date().toISOString().replace(/[-:]|\.\d+/g, '')}`,
      `DTSTART;VALUE=DATE:${day(start).join('')}`, `DTEND;VALUE=DATE:${day(end).join('')}`, `SUMMARY:${esc(`${title}: ${v.name}`)}`, ...(v.addr ? [`LOCATION:${esc(v.addr)}`] : []),
      `DESCRIPTION:${esc([`빌릴 물건: ${v.items.join(', ')}`, v.phone && `전화: ${v.phone}`, v.hours && `여는 시간: ${v.hours}`, v.bring && `챙길 것: ${v.bring}`, ...(v.book ?? []).map((b) => `공유누리에서 보기: ${b}`), '가기 전에 물건이 남아 있는지 전화로 확인하세요.', url].filter(Boolean).join('\n'))}`, 'END:VEVENT']), 'END:VCALENDAR'].join('\r\n');
    const href = URL.createObjectURL(new Blob([text], { type: 'text/calendar' })), a = document.createElement('a');
    a.href = href; a.download = `빌릴지도-${date}.ics`; a.click(); setTimeout(() => URL.revokeObjectURL(href), 4000);
    setNote('달력 파일을 저장했어요. 열면 달력에 들어가요.');
  }
  return (
    <div className="visit">
      <label><span>가는 날</span><input type="date" className="ds-key" value={date} min={min} onChange={(e) => setDate(e.target.value)} /></label>
      <button type="button" className="Button_btn Button_md Button_outline" onClick={save}>달력에 넣기</button>
      <p className="muted" role="status">{note}</p>
    </div>
  );
}
