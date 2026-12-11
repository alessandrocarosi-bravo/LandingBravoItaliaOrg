// Cloudflare Worker: serve la landing statica (cartella public/) e gestisce /api/lead.
//
// Variabili da impostare su Cloudflare (Settings → Variables and Secrets):
//   LEAD_WEBHOOK_URL   (Secret) URL della Web App di Google Apps Script (vedi google-apps-script/Code.gs)
//   LEAD_WEBHOOK_TOKEN (Secret) password condivisa: deve essere uguale a TOKEN in Code.gs
//   FORM_ID            (Variable, opzionale) valore della colonna Form_ID nello Sheet (default "new landing_1")

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
  })

const clean = (v, max) => String(v ?? '').trim().slice(0, max)

async function handleLead(request, env) {
  if (request.method !== 'POST') return json({ ok: false, error: 'method_not_allowed' }, 405)

  // Accetta solo richieste dalla stessa origine (blocca invii da altri siti)
  const origin = request.headers.get('Origin')
  if (origin && new URL(origin).host !== new URL(request.url).host) {
    return json({ ok: false, error: 'forbidden' }, 403)
  }
  if (Number(request.headers.get('Content-Length') || 0) > 10_000) {
    return json({ ok: false, error: 'too_large' }, 413)
  }

  let data
  try {
    data = await request.json()
  } catch {
    return json({ ok: false, error: 'invalid_json' }, 400)
  }

  // Honeypot compilato = bot: rispondiamo OK senza inoltrare
  if (data.company) return json({ ok: true })

  const lead = {
    site: new URL(request.url).hostname,
    timestamp: new Date().toISOString(),
    debtAmount: Math.min(Math.max(Number(data.debtAmount) || 0, 0), 10_000_000),
    fullName: clean(data.fullName, 80),
    phone: clean(data.phone, 20).replace(/[^\d+]/g, ''),
    email: clean(data.email, 120).toLowerCase(),
    consentContact: data.consentContact === true,
    consentMarketing: data.consentMarketing === true,
    consentProfiling: data.consentProfiling === true,
    formId: env.FORM_ID || 'new landing_1',
    utmSource: clean(data.utmSource, 100),
    utmCampaign: clean(data.utmCampaign, 100),
    page: clean(data.page, 500),
    country: request.cf?.country || '',
  }

  if (
    lead.fullName.length < 2 ||
    !/^\+39\d{6,11}$/.test(lead.phone) ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(lead.email) ||
    !lead.consentContact
  ) {
    return json({ ok: false, error: 'invalid_data' }, 422)
  }

  if (!env.LEAD_WEBHOOK_URL) {
    console.warn('LEAD_WEBHOOK_URL non configurato: lead non inoltrato', lead)
    return json({ ok: true, forwarded: false })
  }

  // Apps Script non legge gli header: il token viaggia nel corpo della richiesta
  const res = await fetch(env.LEAD_WEBHOOK_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ...lead, token: env.LEAD_WEBHOOK_TOKEN || '' }),
  })
  const text = await res.text()
  let reply = null
  try { reply = JSON.parse(text) } catch {}
  if (!res.ok || reply?.ok !== true) {
    // Codici leggibili per capire subito il problema (visibili in F12 → Network → lead)
    const reason = !reply
      ? 'script_not_reachable' // risposta non JSON: URL sbagliato o accesso non "Chiunque"
      : reply.error === 'unauthorized'
        ? 'token_mismatch' // LEAD_WEBHOOK_TOKEN diverso da TOKEN in Code.gs
        : reply.error === 'sheet_not_found'
          ? 'sheet_not_found'
          : 'script_error'
    console.error('Webhook error', reason, res.status, text.slice(0, 500))
    return json({ ok: false, error: 'upstream_error', reason }, 502)
  }
  return json({ ok: true })
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url)
    if (url.pathname === '/api/lead') return handleLead(request, env)
    return env.ASSETS.fetch(request)
  },
}
