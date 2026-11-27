// NutriTrack AI proxy — Cloudflare Worker
// Only signed-in NutriTrack users (Firebase ID token) on your allow-list can use your Anthropic key.
//
// Settings (Worker › Settings › Variables and Secrets):
//   ANTHROPIC_API_KEY   (secret)  your Anthropic key
//   FIREBASE_PROJECT_ID (text)    nutritrack-2fdfb
//   ALLOWED_UIDS        (text)    comma-separated Firebase user IDs allowed to use AI (Firebase console › Authentication › Users)
//   ALLOWED_ORIGINS     (text)    e.g. https://yourname.github.io,https://nutritrack.yourdomain.com
//
// Limits enforced here: model allow-list, max_tokens cap, request size cap, simple per-user rate limit.

const MODELS = ['claude-sonnet-5-5', 'claude-haiku-5-5'];
const MAX_TOKENS = 1500;
const MAX_BODY_BYTES = 3_000_000; // photo uploads are downscaled to ~1024px before sending
const RATE = { windowMs: 60_000, max: 20 };
const hits = new Map(); // per-isolate; good enough to stop runaway loops

let jwksCache = { keys: null, exp: 0 };
async function googleKeys() {
  if (jwksCache.keys && Date.now() < jwksCache.exp) return jwksCache.keys;
  const r = await fetch('https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com');
  const { keys } = await r.json();
  const maxAge = Number((r.headers.get('cache-control') || '').match(/max-age=(\d+)/)?.[1] || 3600);
  jwksCache = { keys, exp: Date.now() + maxAge * 1000 };
  return keys;
}
const b64url = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4)), c => c.charCodeAt(0));

async function verifyFirebaseToken(token, projectId) {
  const [h, p, sig] = token.split('.');
  if (!h || !p || !sig) throw new Error('bad token');
  const header = JSON.parse(new TextDecoder().decode(b64url(h)));
  const payload = JSON.parse(new TextDecoder().decode(b64url(p)));
  const jwk = (await googleKeys()).find(k => k.kid === header.kid);
  if (!jwk || header.alg !== 'RS256') throw new Error('unknown key');
  const key = await crypto.subtle.importKey('jwk', jwk, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
  const ok = await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, b64url(sig), new TextEncoder().encode(h + '.' + p));
  const now = Math.floor(Date.now() / 1000);
  if (!ok) throw new Error('bad signature');
  if (payload.aud !== projectId || payload.iss !== 'https://securetoken.google.com/' + projectId) throw new Error('wrong project');
  if (payload.exp < now || payload.iat > now + 60) throw new Error('expired');
  return payload.sub; // Firebase uid
}

function cors(origin, env) {
  const allowed = (env.ALLOWED_ORIGINS || '').split(',').map(s => s.trim()).filter(Boolean);
  const ok = allowed.includes(origin);
  return {
    'Access-Control-Allow-Origin': ok ? origin : (allowed[0] || 'null'),
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Vary': 'Origin',
  };
}
const json = (obj, status, headers) => new Response(JSON.stringify(obj), { status, headers: { ...headers, 'Content-Type': 'application/json' } });

export default {
  async fetch(req, env) {
    const origin = req.headers.get('Origin') || '';
    const h = cors(origin, env);
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: h });
    if (req.method !== 'POST') return json({ error: 'POST only' }, 405, h);
    if (h['Access-Control-Allow-Origin'] !== origin) return json({ error: 'origin not allowed' }, 403, h);

    const auth = req.headers.get('Authorization') || '';
    if (!auth.startsWith('Bearer ')) return json({ error: 'sign in required' }, 401, h);
    let uid;
    try { uid = await verifyFirebaseToken(auth.slice(7), env.FIREBASE_PROJECT_ID); }
    catch (e) { return json({ error: 'invalid sign-in' }, 401, h); }
    const allowList = (env.ALLOWED_UIDS || '').split(',').map(s => s.trim()).filter(Boolean);
    if (!allowList.includes(uid)) return json({ error: 'not allowed' }, 403, h);

    const now = Date.now(), list = (hits.get(uid) || []).filter(t => now - t < RATE.windowMs);
    if (list.length >= RATE.max) return json({ error: 'slow down' }, 429, h);
    list.push(now); hits.set(uid, list);

    const raw = await req.text();
    if (raw.length > MAX_BODY_BYTES) return json({ error: 'request too large' }, 413, h);
    let body; try { body = JSON.parse(raw); } catch { return json({ error: 'bad json' }, 400, h); }
    if (!MODELS.includes(body.model)) body.model = MODELS[0];
    body.max_tokens = Math.min(Number(body.max_tokens) || 512, MAX_TOKENS);
    delete body.stream;

    const r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-api-key': env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01' },
      body: JSON.stringify(body),
    });
    return new Response(r.body, { status: r.status, headers: { ...h, 'Content-Type': 'application/json' } });
  },
};
