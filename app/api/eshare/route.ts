import { timingSafeEqual } from 'node:crypto';

/**
 * 공유누리 물품 API 중계. 공유누리는 해외 서버(GitHub Actions)에서 연결되지 않아, 서울에서 도는 이 경로를 거쳐 받는다.
 * 매일 자료를 받는 작업(.github/workflows/eshare.yml)만 쓰도록 ESHARE_RELAY_KEY로 막고, 목록과 상세 두 가지만 넘긴다.
 * 공유누리 키(ESHARE_API_KEY)는 서버에만 있고 응답에 싣지 않는다.
 */
export const dynamic = 'force-dynamic';
const PATHS = new Set(['list/020000', 'detail']);

function allowed(given: string | null) {
  const want = process.env.ESHARE_RELAY_KEY?.trim();
  if (!want || !given) return false;
  const a = Buffer.from(given), b = Buffer.from(want);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function POST(request: Request) {
  if (!allowed(request.headers.get('x-relay-key'))) return Response.json({ error: 'forbidden' }, { status: 403 });
  const key = process.env.ESHARE_API_KEY?.trim();
  if (!key) return Response.json({ error: 'no key' }, { status: 503 });
  let input: { path?: unknown; body?: unknown };
  try { input = await request.json(); } catch { return Response.json({ error: 'bad request' }, { status: 400 }); }
  if (typeof input.path !== 'string' || !PATHS.has(input.path)) return Response.json({ error: 'bad path' }, { status: 400 });
  try {
    const r = await fetch(`https://www.eshare.go.kr/eshare-openapi/rsrc/${input.path}/${encodeURIComponent(key)}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(input.body ?? {}), signal: AbortSignal.timeout(40000), cache: 'no-store' });
    return new Response(await r.text(), { status: r.status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
  } catch (e) {
    // 주소에 키가 있어 오류의 주소는 적지 않는다
    return Response.json({ error: 'upstream', name: e instanceof Error ? e.name : 'Error' }, { status: 502 });
  }
}
