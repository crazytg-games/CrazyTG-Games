// Run with: npx tsx agents.test.cjs  (no real keys or network needed)
const assert = require('assert');
Object.assign(process.env, { FIREBASE_WEB_API_KEY: 'x', CRAZYTG_OWNER_UID: 'me', AI_GATEWAY_API_KEY: 'x' });
let usage = null, sent = [];
globalThis.fetch = async (url, o = {}) => {
  url = String(url);
  if (url.includes('identitytoolkit')) return Response.json({ users: [{ localId: JSON.parse(o.body).idToken }] });
  if (url.includes('/aiUsage/')) { if (o.method === 'PUT') usage = JSON.parse(o.body); return Response.json(usage); }
  sent.push({ url, body: String(o.body && Buffer.from(o.body)) });
  return Response.json({ error: { message: 'stub' } }, { status: 400 });
};
(async () => {
  const api = (await import('./api/agents.ts')).default; const h = api.default || api;
  const call = async (token, agent) => (await h.fetch(new Request('http://x/api/agents', { method: 'POST', headers: token ? { authorization: 'Bearer ' + token } : {}, body: JSON.stringify({ agent, messages: [{ role: 'user', content: 'hi' }] }) }))).status;
  assert.equal(await call(null, 'pm'), 401);
  assert.equal(await call('stranger', 'pm'), 403);
  assert.equal(await call('me', 'nope'), 400);
  assert.equal(sent.length, 0);
  for (const a of ['pm', 'game', 'web', 'qa', 'feedback', 'security']) {
    usage = null; sent = [];
    assert.equal(await call('me', a), 502, a);
    assert(sent.length && sent[0].url.includes('ai-gateway'), a + ' did not reach the gateway');
    console.log('ok', a, 'reaches AI Gateway; tools:', [...new Set(sent[0].body.match(/list_files|read_file|test_results|"feedback"/g))].join(' '));
  }
  usage = { tokens: 200000, requests: 1, minute: 0, inMinute: 0 };
  assert.equal(await call('me', 'pm'), 429);
  console.log('ok owner checks, validation and daily limit');
})().catch((e) => { console.error(e); process.exit(1); });
