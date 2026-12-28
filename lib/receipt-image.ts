/** 영수증을 그림 파일로 만든다. 색은 디자인시스템 라이트 토큰 값(캔버스는 CSS 변수를 못 읽는다) */
export type Paper = { title: string; sub: string; headline: string; groups: { name: string; rows: [string, string][] }[]; sums: [string, string][]; notes: string[]; proof: string[]; source: string };
const W = 1080, PAD = 88, INK = '#1d1d25', SOFT = '#5b5b6b', BRAND = '#4f46e5', LINE = '#c9c9d4';
const FONT = (weight: number, size: number) => `${weight} ${size}px "Pretendard Variable", sans-serif`;

export async function drawReceipt(p: Paper): Promise<Blob> {
  const all = JSON.stringify(p) + '사지 않은 영수증 근거';
  await Promise.all([400, 600, 700].map((w) => document.fonts.load(FONT(w, 40), all))).catch(() => {});
  const logo = new Image(); logo.src = '/brand/logo.svg'; await logo.decode().catch(() => {});
  const canvas = document.createElement('canvas'), c = canvas.getContext('2d')!;
  /** 칸에 맞춰 낱말 단위로 줄을 나눈다 */
  const wrap = (text: string, width: number) => text.split(' ').reduce<string[]>((lines, word) => {
    const last = lines.at(-1), next = last ? `${last} ${word}` : word;
    if (last !== undefined && c.measureText(next).width > width) lines.push(word); else lines[Math.max(0, lines.length - 1)] = next;
    return lines;
  }, []);
  /** paint가 false면 높이만 잰다 */
  function run(paint: boolean) {
    let y = 96;
    const text = (s: string, size: number, weight: number, color: string, { width = W - PAD * 2, right = false, gap = 1.45, keep = false } = {}) => {
      c.font = FONT(weight, size); c.fillStyle = color; c.textAlign = right ? 'right' : 'left'; c.textBaseline = 'top';
      const lines = wrap(s, width);
      if (paint) lines.forEach((l, i) => c.fillText(l, right ? W - PAD : PAD, y + i * size * gap));
      if (!keep) y += lines.length * size * gap;
      return lines.length * size * gap;
    };
    const rule = () => { y += 28; if (paint) { c.strokeStyle = LINE; c.lineWidth = 3; c.setLineDash([12, 10]); c.beginPath(); c.moveTo(PAD, y); c.lineTo(W - PAD, y); c.stroke(); } y += 36; };
    const pair = ([a, b]: [string, string], strong = false) => {
      const left = text(a, 36, strong ? 700 : 600, INK, { width: 420, keep: true });
      y += Math.max(left, text(b, 34, strong ? 700 : 400, strong ? BRAND : SOFT, { width: 450, right: true, keep: true })) + 10;
    };
    if (paint && logo.naturalWidth) c.drawImage(logo, PAD, y, 200, (200 * logo.naturalHeight) / logo.naturalWidth);
    y += 92;
    text(p.title, 64, 700, INK, { gap: 1.3 }); y += 6; text(p.sub, 32, 400, SOFT); y += 22; text(p.headline, 42, 700, BRAND, { gap: 1.35 });
    for (const g of p.groups) { rule(); text(g.name, 30, 600, SOFT); y += 10; g.rows.forEach((r) => pair(r)); }
    if (p.sums.length) { rule(); p.sums.forEach((r) => pair(r, true)); }
    rule(); p.notes.forEach((n) => { text(n, 28, 400, SOFT); y += 6; });
    rule(); text('근거', 30, 600, SOFT); y += 10; p.proof.forEach((n) => { text(n, 26, 400, SOFT); y += 6; }); y += 10; text(p.source, 28, 600, INK);
    return y + 110;
  }
  canvas.width = W; canvas.height = 10;
  const h = Math.ceil(run(false));
  canvas.height = h;
  // 아래를 뜯은 종이 모양
  c.fillStyle = '#ffffff'; c.beginPath(); c.moveTo(0, 0); c.lineTo(W, 0); c.lineTo(W, h - 28);
  for (let i = 0; i < 27; i++) { c.lineTo(W - (i * 40 + 20), h); c.lineTo(W - (i + 1) * 40, h - 28); }
  c.closePath(); c.fill();
  run(true);
  return new Promise((ok, no) => canvas.toBlob((b) => (b ? ok(b) : no(new Error('그림을 만들지 못함'))), 'image/png'));
}
