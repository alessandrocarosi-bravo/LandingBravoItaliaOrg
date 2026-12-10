// Landing Bravo Italia – form a step (vanilla JS, nessuna dipendenza)
(() => {
  const API_URL = '/api/lead'
  // Microsoft Clarity: incolla qui il Project ID (Clarity → Settings → Overview). Vuoto = disattivato.
  const CLARITY_ID = 'zqyqc5062t'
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
    fullName: [(v) => v.trim().length >= 2 && /\s/.test(v.trim()), 'Inserisci nome e cognome.'],
    phone: [(v) => /^3\d{8,9}$|^0\d{5,10}$/.test(cleanPhone(v)), 'Inserisci un numero di telefono italiano valido.'],
    email: [(v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()), 'Inserisci un indirizzo email valido.'],
  }
  let current = 1

  // ===== Canale di provenienza (Meta / Mailing) =====
  // Link consigliati: ?utm_source=meta  oppure  ?utm_source=mailing
  const params = new URLSearchParams(location.search)
  function detectSource() {
    const utm = `${params.get('utm_source') || ''} ${params.get('utm_medium') || ''}`.toLowerCase()
    const ref = document.referrer.toLowerCase()
    if (params.has('fbclid') || /meta|facebook|\bfb\b|\big\b|instagram/.test(utm)) return 'Meta'
    if (/mail|newsletter|brevo|dem/.test(utm)) return 'Mailing'
    if (/facebook\.com|instagram\.com/.test(ref)) return 'Meta'
    return 'Diretto'
  }
  const SOURCE = detectSource()

  // ===== Microsoft Clarity (caricato solo dopo il consenso) =====
  const STEP_LABELS = { 1: 'Step1_Importo', 2: 'Step2_Nome', 3: 'Step3_Telefono', 4: 'Step4_Email' }
  const clarityTags = { canale: SOURCE, ultimo_step: STEP_LABELS[1] }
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
    if (value === 'accept') loadClarity()
    else if (clarityLoaded) location.reload() // revoca: ricarica senza Clarity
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
    const data = {
      debtAmount: Number(fd.get('debtAmount')),
      fullName: String(fd.get('fullName')).trim(),
      phone: `+39${cleanPhone(String(fd.get('phone')))}`,
      email: String(fd.get('email')).trim().toLowerCase(),
      consentContact: true,
      consentMarketing: fd.get('consentMarketing') === 'on',
      consentProfiling: fd.get('consentProfiling') === 'on',
      company: fd.get('company') || '', // honeypot
      source: SOURCE,
      utmSource: params.get('utm_source') || '',
      utmCampaign: params.get('utm_campaign') || '',
      page: location.href,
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
      window.dataLayer.push({ event: 'generate_lead', debt_amount: data.debtAmount, source: SOURCE })
      tagClarity('ultimo_step', 'Lead_Inviato')
      eventClarity('lead_inviato')

      form.hidden = true
      document.getElementById('success-name').textContent = data.fullName.split(/\s+/)[0]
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
