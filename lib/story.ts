/**
 * 퍼뜨릴 결과물: 게시물 그림(4:5)과 릴스 영상(9:16). 같은 내용이 차례로 나타난다.
 * 브라우저 안에서만 만들고 서버로 보내지 않는다. 색은 디자인시스템 라이트 토큰 값이다.
 */
export type Story = { hook: string; ask: string; said: string; found: string; headline: string; rows: [string, string][]; sums: [string, string][]; source: string; url: string };
export const SIZE = { post: [1080, 1350], reel: [1080, 1920] } as const;
export const SECONDS = 9;
const P = 88, INK = '#1d1d25', SOFT = '#5b5b6b', BRAND = '#4f46e5', BG = '#f7f7fa', LINE = '#c9c9d4';
const FONT = (weight: number, size: number) => `${weight} ${size}px "Pretendard Variable", sans-serif`;

export async function ready(s: Story) {
  await Promise.all([400, 600, 700].map((w) => document.fonts.load(FONT(w, 40), JSON.stringify(s)))).catch(() => {});
  const logo = new Image(); logo.src = '/brand/logo.svg'; await logo.decode().catch(() => {});
  return logo;
}

/** t초까지 나타난 만큼 그린다. Infinity면 전부 */
export function paint(c: CanvasRenderingContext2D, kind: keyof typeof SIZE, s: Story, logo: HTMLImageElement, t = Infinity) {
  const [W, H] = SIZE[kind], tall = kind === 'reel', k = tall ? 1.18 : 1;
  c.globalAlpha = 1; c.fillStyle = BG; c.fillRect(0, 0, W, H);
  let y = tall ? 210 : 92, dy = 0;
  /** at초에 아래에서 떠오른다 */
  const show = (at: number) => { const p = Math.min(1, Math.max(0, (t - at) / 0.45)), e = 1 - (1 - p) ** 3; c.globalAlpha = e; dy = (1 - e) * 36; };
  const wrap = (text: string, width: number) => text.split(' ').reduce<string[]>((lines, word) => {
    const last = lines.at(-1), next = last ? `${last} ${word}` : word;
    if (last !== undefined && c.measureText(next).width > width) lines.push(word); else lines[Math.max(0, lines.length - 1)] = next;
    return lines;
  }, []);
  const text = (str: string, size: number, weight: number, color: string, { width = W - P * 2, right = false, gap = 1.36, keep = false } = {}) => {
    c.font = FONT(weight, size * k); c.fillStyle = color; c.textAlign = right ? 'right' : 'left'; c.textBaseline = 'top';
    const lines = wrap(str, width), h = lines.length * size * k * gap;
    lines.forEach((l, i) => c.fillText(l, right ? W - P : P, y + dy + i * size * k * gap));
    if (!keep) y += h;
    return h;
  };
  const rule = () => { y += 30 * k; c.strokeStyle = LINE; c.lineWidth = 3; c.setLineDash([12, 10]); c.beginPath(); c.moveTo(P, y + dy); c.lineTo(W - P, y + dy); c.stroke(); y += 34 * k; };
  const pair = ([a, b]: [string, string], strong: boolean) => {
    const h = text(a, 38, 600, INK, { width: 430, keep: true });
    y += Math.max(h, text(b, 36, strong ? 700 : 400, strong ? BRAND : SOFT, { width: 440, right: true, keep: true })) + 12 * k;
  };
  show(0); if (logo.naturalWidth) c.drawImage(logo, P, y + dy, 190, (190 * logo.naturalHeight) / logo.naturalWidth); y += 110 * k;
  show(0.2); text(s.hook, 76, 700, INK, { gap: 1.24 }); y += 44 * k;
  // 내 질문: 오른쪽 말풍선
  show(1.5); c.font = FONT(600, 36 * k);
  const lines = wrap(s.ask, W - P * 2 - 150), bw = Math.max(...lines.map((l) => c.measureText(l).width)) + 76, bh = lines.length * 36 * k * 1.4 + 48;
  c.fillStyle = BRAND; c.beginPath(); c.roundRect(W - P - bw, y + dy, bw, bh, [40, 40, 10, 40]); c.fill();
  c.fillStyle = '#ffffff'; c.textAlign = 'left'; c.textBaseline = 'top'; lines.forEach((l, i) => c.fillText(l, W - P - bw + 38, y + dy + 26 + i * 36 * k * 1.4)); y += bh + 34 * k;
  show(2.3); text(s.said, 42, 700, INK); y += 10 * k;
  show(3.5); text(s.found, 38, 400, SOFT);
  show(4.9); rule(); text(s.headline, 52, 700, BRAND, { gap: 1.3 }); y += 22 * k;
  s.rows.slice(0, 4).forEach((r, i) => { show(5.4 + i * 0.3); pair(r, false); });
  if (s.sums.length) { show(6.8); y += 8 * k; s.sums.forEach((r) => pair(r, true)); }
  // 출처와 주소는 늘 맨 아래에
  show(7.6); dy = 0; y = H - (tall ? 250 : 132); text(s.url, 34, 700, INK); y += 6; text(s.source, 26, 400, SOFT);
  c.globalAlpha = 1;
}

/** 영상으로 녹화한다. 못 만드는 브라우저에서는 null */
export async function record(canvas: HTMLCanvasElement, s: Story, logo: HTMLImageElement): Promise<{ blob: Blob; ext: string } | null> {
  const type = typeof MediaRecorder === 'undefined' ? null : ['video/mp4;codecs=avc1.42E01E', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm'].find((m) => MediaRecorder.isTypeSupported(m));
  if (!type || !canvas.captureStream) return null;
  const c = canvas.getContext('2d')!, rec = new MediaRecorder(canvas.captureStream(30), { mimeType: type, videoBitsPerSecond: 5_000_000 }), parts: Blob[] = [];
  rec.ondataavailable = (e) => { if (e.data.size) parts.push(e.data); };
  const stopped = new Promise((ok) => { rec.onstop = ok; });
  paint(c, 'reel', s, logo, 0); rec.start(200);
  const from = performance.now();
  // 탭이 가려져도 멈추지 않게 타이머로 그린다
  await new Promise<void>((done) => { const id = setInterval(() => { const t = (performance.now() - from) / 1000; paint(c, 'reel', s, logo, t); if (t >= SECONDS) { clearInterval(id); done(); } }, 1000 / 30); });
  rec.stop(); await stopped;
  return { blob: new Blob(parts, { type: type.split(';')[0] }), ext: type.includes('mp4') ? 'mp4' : 'webm' };
}
