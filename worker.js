// Perk Patrol lookup helper — a Cloudflare Worker.
// It keeps your Claude API key private and only answers "what are this card's benefits?".
// Settings (Worker → Settings → Variables and Secrets):
//   ANTHROPIC_API_KEY  (Secret, required)  your key from console.anthropic.com
//   APP_PASSCODE       (Secret, recommended) a passcode you also type into the app
//   ALLOWED_ORIGIN     (Text, optional)  e.g. https://davecass.github.io
export default {
  async fetch(request, env) {
    const cors = {
      'Access-Control-Allow-Origin': env.ALLOWED_ORIGIN || '*',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'content-type, x-app-key',
      'Access-Control-Max-Age': '86400'
    };
    const reply = (obj, status = 200) =>
      new Response(JSON.stringify(obj), { status, headers: { ...cors, 'content-type': 'application/json' } });

    if (request.method === 'OPTIONS') return new Response(null, { headers: cors });
    if (request.method !== 'POST') return reply({ error: 'Perk Patrol helper is running. Use the app to connect.' }, 405);
    if (!env.ANTHROPIC_API_KEY) return reply({ error: 'ANTHROPIC_API_KEY is not set on the Worker.' }, 500);
    if (env.APP_PASSCODE && request.headers.get('x-app-key') !== env.APP_PASSCODE)
      return reply({ error: 'Wrong passcode.' }, 401);

    let body;
    try { body = await request.json(); } catch { return reply({ error: 'Bad request.' }, 400); }
    if (body.ping) return reply({ ok: true, passcode: !!env.APP_PASSCODE });

    const card = String(body.card || '').replace(/\s+/g, ' ').trim().slice(0, 80);
    if (!card) return reply({ error: 'Missing card name.' }, 400);

    const today = new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'America/New_York' });
    const prompt = `Today is ${today}. Search the web for the CURRENT benefits of this U.S. credit card: "${card}". Use the issuer's site and recent reviews; prefer the newest information.
Return JSON only, in this shape:
{"name":"official card name","fee":annual fee in dollars as a number,"benefits":[{"name":"short name","amount":dollars per reset period as a number (0 if it is not a dollar amount, e.g. a free night or a companion ticket),"period":"month"|"quarter"|"half"|"year"|"cardyear"|"four"|"once","note":"how to use it or the main condition, under 90 characters"}],"sources":[{"title":"page title","url":"https://..."}],"caveat":"one short sentence on anything uncertain, or empty"}
Rules: include only benefits that get used up and come back, such as statement credits, travel or dining credits, flight vouchers, free night certificates, companion certificates, and membership credits like Global Entry. Leave out earning rates, welcome bonuses, lounge access, elite status, insurance and protections. "half" means Jan-Jun and Jul-Dec; "year" means calendar year; "cardyear" means it resets on the account anniversary; "four" means every four years. If a monthly credit has a different December amount, mention it in the note. If you cannot identify the card, return {"name":"","benefits":[],"sources":[],"caveat":"Card not found"}.`;

    const r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'x-api-key': env.ANTHROPIC_API_KEY,
        'anthropic-version': '2023-06-01',
        'content-type': 'application/json'
      },
      body: JSON.stringify({
        model: env.MODEL || 'claude-sonnet-5-5',
        max_tokens: 4000,
        tools: [{ type: 'web_search_20250305', name: 'web_search', max_uses: 5 }],
        messages: [{ role: 'user', content: prompt }]
      })
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) return reply({ error: j?.error?.message || `Claude API error (${r.status}).` }, 502);

    const text = (j.content || []).filter(b => b.type === 'text').map(b => b.text).join('');
    const s = text.indexOf('{'), e = text.lastIndexOf('}');
    if (s < 0 || e < s) return reply({ error: 'No result came back. Try again.' }, 502);
    try { return reply({ ok: true, data: JSON.parse(text.slice(s, e + 1)) }); }
    catch { return reply({ error: 'Could not read the result. Try again.' }, 502); }
  }
};
