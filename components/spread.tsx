'use client';
import { useEffect, useMemo, useRef, useState, type RefObject } from 'react';
import { SECONDS, SIZE, paint, ready, record, type Story } from '@/lib/story';

type Kind = keyof typeof SIZE;
export type Sharer = RefObject<(() => void) | null>;

/** 기록을 퍼뜨릴 모양으로: 릴스 영상이나 게시물 그림으로 저장하고 공유한다. 아래 막대의 공유 단추도 여기의 공유를 부른다 */
export function Spread({ story: fresh, date, sharer }: { story: Story; date: string; sharer: Sharer }) {
  // 내용이 같으면 같은 이야기로 본다. 그래야 미리 보기가 처음부터 다시 돌지 않는다
  const text = JSON.stringify(fresh), story = useMemo(() => JSON.parse(text) as Story, [text]);
  const [kind, setKind] = useState<Kind>('reel'), [note, setNote] = useState(''), [busy, setBusy] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null), logo = useRef<HTMLImageElement>(null), hold = useRef(false);
  const caption = `${story.hook}\n${story.said}\n${story.headline}\n${story.url}\n#빌릴지도 #사지않은영수증 #GenRank`;
  useEffect(() => {
    let id = 0, off = false;
    const c = canvas.current!.getContext('2d')!;
    ready(story).then((img) => {
      if (off) return;
      logo.current = img;
      if (kind === 'post' || matchMedia('(prefers-reduced-motion:reduce)').matches) return paint(c, kind, story, img);
      // 미리 보기는 끝난 뒤 잠깐 멈췄다가 되풀이한다
      const from = performance.now(), loop = () => { if (!hold.current) paint(c, kind, story, img, ((performance.now() - from) / 1000) % (SECONDS + 2.5)); id = requestAnimationFrame(loop); };
      loop();
    });
    return () => { off = true; cancelAnimationFrame(id); };
  }, [kind, story]);

  async function make(): Promise<File | null> {
    const name = `빌릴지도-${kind === 'reel' ? '릴스' : '게시물'}-${date}`;
    if (kind === 'post') { const b = await new Promise<Blob | null>((ok) => canvas.current!.toBlob(ok, 'image/png')); return b && new File([b], `${name}.png`, { type: 'image/png' }); }
    setNote(`영상을 만들고 있어요. ${SECONDS}초쯤 걸려요.`); hold.current = true;
    try { const v = await record(canvas.current!, story, logo.current!); return v && new File([v.blob], `${name}.${v.ext}`, { type: v.blob.type }); } finally { hold.current = false; }
  }
  async function run(share: boolean) {
    if (busy) return;
    setBusy(true);
    try {
      const f = await make();
      if (!f) return setNote('이 브라우저에서는 영상을 만들 수 없어요. 게시물 그림으로 바꿔 보세요.');
      if (share && navigator.canShare?.({ files: [f] })) { await navigator.share({ files: [f], title: story.hook, text: caption }); return setNote(''); }
      const url = URL.createObjectURL(f), a = document.createElement('a');
      a.href = url; a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(url), 4000);
      setNote(share ? '이 브라우저는 바로 공유할 수 없어서 파일로 저장했어요.' : `저장했어요: ${f.name}`);
    } catch (e) { if ((e as Error).name !== 'AbortError') setNote('만들지 못했어요. 다시 눌러 주세요.'); else setNote(''); } finally { setBusy(false); }
  }
  useEffect(() => { sharer.current = () => run(true); return () => { sharer.current = null; }; });
  async function copy() { try { await navigator.clipboard.writeText(caption); setNote('올릴 글을 복사했어요.'); } catch { setNote('복사하지 못했어요. 아래 글을 길게 눌러 복사해 주세요.'); } }
  return (
    <div className="spread">
      <div className="pick ds-segment" role="group" aria-label="만들 모양">
        <button type="button" aria-pressed={kind === 'reel'} onClick={() => setKind('reel')}>릴스 영상</button>
        <button type="button" aria-pressed={kind === 'post'} onClick={() => setKind('post')}>게시물 그림</button>
      </div>
      <canvas ref={canvas} width={SIZE[kind][0]} height={SIZE[kind][1]} data-kind={kind} role="img" aria-label={`${story.hook} ${story.said} ${story.headline}`} />
      <div className="ds-actions">
        <button type="button" className="Button_btn Button_md Button_primary" disabled={busy} onClick={() => run(true)}>공유하기</button>
        <button type="button" className="Button_btn Button_md Button_outline" disabled={busy} onClick={() => run(false)}>저장</button>
      </div>
      <p className="muted" role="status">{note}</p>
      <p className="caption">{caption}</p>
      <button type="button" className="Button_btn Button_md Button_outline more" onClick={copy}>올릴 글 복사</button>
      <p className="muted">릴스 영상은 세로 9:16에 {SECONDS}초, 게시물 그림은 4:5예요. 이 기기에서 바로 만들고 어디에도 보내지&nbsp;않아요.</p>
    </div>
  );
}
