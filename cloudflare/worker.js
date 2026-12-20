// Cloudflare Worker (grátis, workers.dev, sem domínio pago):
// proxy HTTPS -> backend REST GCP http://34.55.82.56:3001
// Resolve mixed content do GitHub Pages (HTTPS) chamando API HTTP.
// Deploy: npx wrangler deploy (na pasta cloudflare/) ou painel Cloudflare > Workers.
const ORIGIN = 'http://34.55.82.56:3001';
const ALLOWED = 'https://silveriohiago.github.io';

export default {
  async fetch(request, env) {
    const origin = env.ORIGIN || ORIGIN;
    const url = new URL(request.url);
    const cors = {
      'Access-Control-Allow-Origin': ALLOWED,
      'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
      'Access-Control-Expose-Headers': 'Content-Disposition',
    };
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    if (!url.pathname.startsWith('/api/') && url.pathname !== '/health') {
      return new Response(JSON.stringify({ ok: true, service: 'conversor-mp4-api' }),
        { headers: { 'Content-Type': 'application/json', ...cors } });
    }
    const res = await fetch(origin + url.pathname + url.search, {
      method: request.method,
      headers: { 'Content-Type': request.headers.get('Content-Type') || 'application/json' },
      body: request.method === 'GET' ? undefined : request.body,
      // @ts-ignore duplex exigido p/ stream no Workers
      duplex: 'half',
    });
    const headers = new Headers(res.headers);
    for (const [k, v] of Object.entries(cors)) headers.set(k, v);
    return new Response(res.body, { status: res.status, headers });
  },
};
