// 네이버 지역 검색 중계 서버 (Cloudflare Workers)
// 비밀 키는 이 파일에 쓰지 말고 Worker의 Secret(NAVER_ID, NAVER_SECRET)에 저장한다.
const ALLOWED = ['https://qlfgates.github.io'];   // 이 주소의 페이지만 사용할 수 있다.
const API = 'https://naverapihub.apigw.ntruss.com/search/v1/local';

export default {
  async fetch(request, env) {
    const origin = request.headers.get('Origin');
    const reply = (status, body) => new Response(JSON.stringify(body), {status, headers: {
      'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'Vary': 'Origin',
      ...(ALLOWED.includes(origin) && {'Access-Control-Allow-Origin': origin}),
    }});
    if (!ALLOWED.includes(origin)) return reply(403, {error: 'origin'});
    if (request.method !== 'GET') return reply(405, {error: 'method'});
    const q = (new URL(request.url).searchParams.get('q') || '').trim();
    if (!q || q.length > 200) return reply(400, {error: 'query'});
    if (!env.NAVER_ID || !env.NAVER_SECRET) return reply(500, {error: 'secret_missing'});
    try {
      const r = await fetch(`${API}?${new URLSearchParams({query: q, display: 5, start: 1, format: 'json'})}`, {
        headers: {'X-NCP-APIGW-API-KEY-ID': env.NAVER_ID, 'X-NCP-APIGW-API-KEY': env.NAVER_SECRET},
      });
      if (!r.ok) { console.log('naver', r.status, await r.text()); return reply(502, {error: 'naver', status: r.status}); }
      return reply(200, {items: (await r.json()).items || []});
    } catch (e) { console.log(String(e)); return reply(502, {error: 'network'}); }
  },
};
