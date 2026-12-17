// Landing Bravo Italia – form a step (vanilla JS, nessuna dipendenza)
(() => {
  const API_URL = '/api/lead'
  // Microsoft Clarity: incolla qui il Project ID (Clarity → Settings → Overview). Vuoto = disattivato.
  const CLARITY_ID = 'zqyqc5062t'
  // Meta Pixel (dataset) ID. Vuoto = disattivato. Il Pixel parte solo dopo il consenso ai cookie.
  const META_PIXEL_ID = '1057081803977462'
  const CONSENT_KEY = 'bravo_cookie_consent' // salvato in localStorage (tecnico, consentito)
  const CONSENT_DAYS = 180
  // Con Live Server di VS Code (porta 5500) non c'è il Worker: l'invio viene simulato.
  const IS_LIVE_SERVER = location.port === '5500'

  const form = document.getElementById('lead-form')
  const steps = [...form.querySelectorAll('.step')]
  const TOTAL = steps.length
  const badge = document.getElementById('step-badge')
  const bar = document.getElementById('progress-bar')
  const submitBtn = document.getElementById('submit-btn')
  const amount = document.getElementById('amount')
  const amountOut = document.getElementById('amount-out')
  const privacyDialog = document.getElementById('privacy-dialog')
  const consentContact = form.consentContact

  // Formato "8.000 €" (Intl in italiano non mette il punto sotto i 10.000)
  const euro = { format: (v) => `${String(v).replace(/\B(?=(\d{3})+(?!\d))/g, '.')} €` }
  const cleanPhone = (v) => v.replace(/[\s.\-/()]/g, '').replace(/^(\+39|0039)/, '')
  const RULES = {
    fullName: [(v) => v.trim().length >= 2, 'Inserisci il tuo nome.'],
    phone: [(v) => /^3\d{8,9}$|^0\d{5,10}$/.test(cleanPhone(v)), 'Inserisci un numero di telefono italiano valido.'],
    email: [(v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()), 'Inserisci un indirizzo email valido.'],
  }
  let current = 1

  // ===== Provenienza: solo dai parametri del link (?utm_source=...&utm_campaign=...&form_name=...) =====
  const params = new URLSearchParams(location.search)
  const UTM_SOURCE = (params.get('utm_source') || '').slice(0, 100)
  const UTM_CAMPAIGN = (params.get('utm_campaign') || '').slice(0, 100)
  const FORM_NAME = (params.get('form_name') || '').slice(0, 100)

  // ===== Microsoft Clarity (caricato solo dopo il consenso) =====
  const STEP_LABELS = { 1: 'Step1_Importo', 2: 'Step2_Nome', 3: 'Step3_Telefono', 4: 'Step4_Email' }
  const clarityTags = { utm_source: UTM_SOURCE || '(nessuno)', utm_campaign: UTM_CAMPAIGN || '(nessuna)', form_name: FORM_NAME || '(nessuno)', ultimo_step: STEP_LABELS[1] }
  let clarityLoaded = false

  function loadClarity() {
    if (clarityLoaded || !CLARITY_ID) return
    clarityLoaded = true
    ;(function (c, l, a, r, i, t, y) {
      c[a] = c[a] || function () { (c[a].q = c[a].q || []).push(arguments) }
      t = l.createElement(r); t.async = 1; t.src = 'https://www.clarity.ms/tag/' + i
      y = l.getElementsByTagName(r)[0]; y.parentNode.insertBefore(t, y)
    })(window, document, 'clarity', 'script', CLARITY_ID)
    window.clarity('consentv2', { ad_Storage: 'denied', analytics_Storage: 'granted' })
    Object.entries(clarityTags).forEach(([k, v]) => window.clarity('set', k, v))
  }
  function tagClarity(key, val) {
    clarityTags[key] = String(val)
    if (clarityLoaded) window.clarity('set', key, String(val))
  }
  function eventClarity(name) {
    if (clarityLoaded) window.clarity('event', name)
  }

  // ===== Meta Pixel (caricato solo dopo il consenso) =====
  // Equivale al codice che Meta chiede di incollare nell'<head>, ma parte solo se l'utente accetta i cookie.
  let metaLoaded = false
  function loadMeta() {
    if (metaLoaded || !META_PIXEL_ID) return
    metaLoaded = true
    ;(function (f, b, e, v, n, t, s) {
      if (f.fbq) return; n = f.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments) }
      if (!f._fbq) f._fbq = n; n.push = n; n.loaded = !0; n.version = '2.0'; n.queue = []
      t = b.createElement(e); t.async = !0; t.src = v; s = b.getElementsByTagName(e)[0]; s.parentNode.insertBefore(t, s)
    })(window, document, 'script', 'https://connect.facebook.net/en_US/fbevents.js')
    window.fbq('init', META_PIXEL_ID)
    window.fbq('track', 'PageView')
  }
  const getCookie = (name) => (document.cookie.match(new RegExp(`(?:^|; )${name}=([^;]*)`)) || [])[1] || ''
  // _fbc: identifica il clic sull'annuncio (fbclid nel link). Se il Pixel non l'ha ancora scritto lo ricostruiamo.
  function getFbc() {
    const c = getCookie('_fbc')
    if (c) return decodeURIComponent(c)
    const fbclid = params.get('fbclid')
    return fbclid ? `fb.1.${Date.now()}.${fbclid}` : ''
  }
  const newEventId = () =>
    (crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`)

  // ===== Consenso cookie =====
  const banner = document.getElementById('cookie-banner')
  function readConsent() {
    try {
      const c = JSON.parse(localStorage.getItem(CONSENT_KEY))
      if (c && Date.now() - c.ts < CONSENT_DAYS * 864e5) return c.value
    } catch {}
    return null
  }
  function saveConsent(value) {
    try { localStorage.setItem(CONSENT_KEY, JSON.stringify({ value, ts: Date.now() })) } catch {}
  }
  function applyConsent(value) {
    banner.hidden = true
    if (value === 'accept') { loadClarity(); loadMeta() }
    else if (clarityLoaded || metaLoaded) location.reload() // revoca: ricarica senza Clarity e Pixel
  }
  banner.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-cookie]')
    if (!btn) return
    saveConsent(btn.dataset.cookie)
    applyConsent(btn.dataset.cookie)
  })
  document.querySelectorAll('[data-cookie-settings]').forEach((b) =>
    b.addEventListener('click', () => { banner.hidden = false }),
  )
  const savedConsent = readConsent()
  if (savedConsent) applyConsent(savedConsent)
  else banner.hidden = false

  function showStep(n) {
    current = n
    tagClarity('ultimo_step', STEP_LABELS[n] || `Step${n}`)
    eventClarity(`step_${n}`)
    steps.forEach((s) => { s.hidden = Number(s.dataset.step) !== n })
    badge.textContent = `Passo ${n} di ${TOTAL}`
    bar.style.width = `${(n / TOTAL) * 100}%`
    const input = steps[n - 1].querySelector('input[type=text], input[type=tel], input[type=email]')
    if (input) input.focus({ preventScroll: true })
  }

  function setError(step, msg) {
    const box = step.querySelector('[data-error]')
    if (!box) return
    box.textContent = msg || ''
    box.hidden = !msg
    if (msg) tagClarity('errore_form', `${STEP_LABELS[current]}: ${msg}`)
  }

  // Controlla i campi dello step; ritorna true se validi
  function validateStep(n) {
    const step = steps[n - 1]
    for (const input of step.querySelectorAll('input[name]')) {
      const rule = RULES[input.name]
      if (!rule) continue
      const ok = rule[0](input.value)
      input.setAttribute('aria-invalid', String(!ok))
      if (!ok) { setError(step, rule[1]); input.focus(); return false }
    }
    setError(step, '')
    return true
  }

  // Slider importo
  function updateAmount() {
    const v = Number(amount.value)
    const max = Number(amount.max)
    const pct = ((v - amount.min) / (max - amount.min)) * 100
    const label = v >= max ? `${euro.format(v)}+` : euro.format(v)
    amountOut.textContent = label
    amount.setAttribute('aria-valuetext', label)
    amount.style.setProperty('--pct', `${pct}%`)
  }
  amount.addEventListener('input', updateAmount)
  updateAmount()

  // Navigazione
  form.addEventListener('click', (e) => {
    if (e.target.closest('[data-next]') && validateStep(current)) showStep(current + 1)
    if (e.target.closest('[data-back]')) showStep(current - 1)
  })
  // Invio da tastiera negli step intermedi = Continua
  form.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && current < TOTAL && e.target.matches('input')) {
      e.preventDefault()
      if (validateStep(current)) showStep(current + 1)
    }
  })
  // Rimuove l'errore mentre l'utente corregge
  form.addEventListener('input', (e) => {
    if (e.target.getAttribute('aria-invalid') === 'true' && RULES[e.target.name]?.[0](e.target.value)) {
      e.target.setAttribute('aria-invalid', 'false')
      setError(e.target.closest('.step'), '')
    }
  })

  // "Invia" attivo solo con il consenso obbligatorio
  consentContact.addEventListener('change', () => { submitBtn.disabled = !consentContact.checked })

  // Privacy
  document.querySelectorAll('[data-open-privacy]').forEach((b) =>
    b.addEventListener('click', () => privacyDialog.showModal()),
  )
  privacyDialog.addEventListener('click', (e) => { if (e.target === privacyDialog) privacyDialog.close() })

  form.addEventListener('submit', async (e) => {
    e.preventDefault()
    const lastStep = steps[TOTAL - 1]
    if (!validateStep(TOTAL)) return
    if (!consentContact.checked) return setError(lastStep, 'Il consenso al contatto è obbligatorio.')

    const fd = new FormData(form)
    // Stesso ID per l'evento Lead del browser (Pixel) e del server (Conversions API): Meta li conta una volta sola
    const metaEventId = newEventId()
    const metaConsent = readConsent() === 'accept'
    const data = {
      debtAmount: Number(fd.get('debtAmount')),
      fullName: String(fd.get('fullName')).trim(),
      phone: `+39${cleanPhone(String(fd.get('phone')))}`,
      email: String(fd.get('email')).trim().toLowerCase(),
      consentContact: true,
      consentMarketing: fd.get('consentMarketing') === 'on',
      consentProfiling: fd.get('consentProfiling') === 'on',
      company: fd.get('company') || '', // honeypot
      utmSource: UTM_SOURCE,
      utmCampaign: UTM_CAMPAIGN,
      formName: FORM_NAME,
      page: location.href,
      // Dati per Meta Conversions API: inviati solo se l'utente ha accettato i cookie
      metaConsent,
      metaEventId: metaConsent ? metaEventId : '',
      fbp: metaConsent ? decodeURIComponent(getCookie('_fbp')) : '',
      fbc: metaConsent ? getFbc() : '',
    }

    submitBtn.disabled = true
    submitBtn.textContent = 'Invio in corso…'
    try {
      if (IS_LIVE_SERVER) {
        console.info('[Live Server] invio simulato:', data)
      } else {
        const res = await fetch(API_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(data),
        })
        if (!res.ok) throw new Error(`HTTP ${res.status}`)
      }
      window.dataLayer = window.dataLayer || []
      window.dataLayer.push({ event: 'generate_lead', debt_amount: data.debtAmount, utm_source: UTM_SOURCE, utm_campaign: UTM_CAMPAIGN })
      tagClarity('ultimo_step', 'Lead_Inviato')
      eventClarity('lead_inviato')
      if (metaLoaded) window.fbq('track', 'Lead', { content_name: location.hostname }, { eventID: metaEventId })

      form.hidden = true
      document.getElementById('success-name').textContent = data.fullName
      const success = document.getElementById('success')
      success.hidden = false
      success.focus()
    } catch (err) {
      console.error(err)
      setError(lastStep, 'Si è verificato un problema di connessione. Riprova tra qualche secondo.')
    } finally {
      submitBtn.disabled = !consentContact.checked
      submitBtn.textContent = 'Invia'
    }
  })

  document.getElementById('year').textContent = new Date().getFullYear()
})()
