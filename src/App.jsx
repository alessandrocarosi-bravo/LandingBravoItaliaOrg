import React, { useState } from 'react'

// =========================================================================
// CONFIGURAZIONE INVIO LEAD (WEBHOOK)
// Incolla qui l'URL del tuo webhook (Make, Zapier, Brevo, Formspree o
// Cloudflare Function). Se resta vuoto, il form mostra comunque l'esito.
// =========================================================================
const FORM_WEBHOOK_URL = ''

const CREDITORS = [
  'UniCredit',
  'Poste Italiane',
  'BNL',
  'Banco BPM',
  'Banca Sella',
  'Fineco',
  'Intesa Sanpaolo',
  'Findomestic',
]

const MIN_DEBT = 8500
const MAX_DEBT = 100000

const formatEuro = (val) =>
  new Intl.NumberFormat('it-IT', {
    style: 'currency',
    currency: 'EUR',
    maximumFractionDigits: 0,
  }).format(val)

export default function App() {
  const [step, setStep] = useState(1)
  const [debtAmount, setDebtAmount] = useState(15000)
  const [creditorsCount, setCreditorsCount] = useState('')
  const [paymentStatus, setPaymentStatus] = useState('')
  const [employment, setEmployment] = useState('')
  const [contact, setContact] = useState({
    fullName: '',
    phone: '',
    email: '',
    privacy: false,
  })
  const [error, setError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [showPrivacy, setShowPrivacy] = useState(false)

  const sliderPct = ((debtAmount - MIN_DEBT) / (MAX_DEBT - MIN_DEBT)) * 100
  const progressPct = submitted ? 100 : step * 20

  const scrollToForm = (e) => {
    if (e) e.preventDefault()
    const el = document.getElementById('form')
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  const handleSelectAndNext = (setter, value, nextStep) => {
    setter(value)
    setError('')
    setStep(nextStep)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')

    if (!contact.fullName.trim() || contact.fullName.trim().length < 2) {
      setError('Inserisci il tuo nome e cognome.')
      return
    }
    const cleanPhone = contact.phone.replace(/\s+/g, '')
    if (cleanPhone.length < 8) {
      setError('Inserisci un numero di telefono valido per essere ricontattato.')
      return
    }
    if (!contact.email.includes('@') || !contact.email.includes('.')) {
      setError('Inserisci un indirizzo email valido.')
      return
    }
    if (!contact.privacy) {
      setError('Devi accettare l’informativa sulla privacy per procedere.')
      return
    }

    const payload = {
      source: 'bravo-italia.org',
      timestamp: new Date().toISOString(),
      debtAmount,
      creditorsCount,
      paymentStatus,
      employment,
      fullName: contact.fullName.trim(),
      phone: cleanPhone,
      email: contact.email.trim(),
    }

    setIsSubmitting(true)
    try {
      if (FORM_WEBHOOK_URL) {
        const res = await fetch(FORM_WEBHOOK_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        })
        if (!res.ok) throw new Error('Errore invio')
      }
      setSubmitted(true)
    } catch {
      setError('Si è verificato un problema di connessione. Riprova tra qualche secondo.')
    } finally {
      setIsSubmitting(false)
    }
  }

  // Stima puramente indicativa mostrata nella schermata finale
  const estimatedMonthlySaving = Math.round((debtAmount * 0.0155) / 10) * 10

  return (
    <div className="br-site">
      <div className="br-topline" aria-hidden="true" />

      {/* HEADER */}
      <header className="br-header">
        <div className="br-container br-header__inner">
          <a className="br-logo" href="#top" aria-label="Bravo Italia">
            <span>bravo</span>
            <span className="br-logo__dot" aria-hidden="true" />
          </a>
          <nav className="br-header__actions">
            <a className="br-btn br-btn--sm br-btn--primary" href="#form" onClick={scrollToForm}>
              Analisi gratuita
            </a>
          </nav>
        </div>
      </header>

      <main id="top">
        {/* HERO MOBILE-FIRST */}
        <section className="br-hero">
          <div className="br-container br-hero__grid">
            <div className="br-hero__text">
              <span className="br-hero__kicker">I debiti iniziano a pesare?</span>
              <h1 className="br-hero__title">
                Scopri se è possibile negoziare una{' '}
                <strong className="br-accent">soluzione</strong> per il tuo caso
              </h1>
              <p className="br-hero__note">
                *Valutazione individuale e supporto nella negoziazione con i creditori, quando applicabile.
              </p>

              {/* SIMULATORE DINAMICO 5 PASSI */}
              <div className="br-sim" id="form">
                {!submitted ? (
                  <>
                    <div className="br-sim__head">
                      <h2 className="br-sim__title">
                        Richiedi un preventivo <span className="br-accent">gratuito</span>
                      </h2>
                      <span className="br-sim__step-badge">Passo {step} di 5</span>
                    </div>

                    <div
                      className="br-sim__progress"
                      role="progressbar"
                      aria-valuenow={step}
                      aria-valuemin={1}
                      aria-valuemax={5}
                      aria-label={`Passo ${step} di 5`}
                    >
                      <div className="br-sim__progress-bar" style={{ width: `${progressPct}%` }} />
                    </div>

                    {step === 1 && (
                      <div>
                        <p className="br-sim__question" id="q-importo">
                          Qual è l’importo totale del tuo debito?
                        </p>
                        <div className="br-slider">
                          <div className="br-slider__value-wrap">
                            <output className="br-slider__value">{formatEuro(debtAmount)}</output>
                            <span className="br-slider__hint">Sposta il cursore</span>
                          </div>
                          <input
                            type="range"
                            min={MIN_DEBT}
                            max={MAX_DEBT}
                            step={500}
                            value={debtAmount}
                            aria-labelledby="q-importo"
                            aria-valuetext={formatEuro(debtAmount)}
                            style={{ '--pct': `${sliderPct}%` }}
                            onChange={(e) => setDebtAmount(Number(e.target.value))}
                          />
                          <div className="br-slider__limits">
                            <span>8.500 €</span>
                            <span>100.000 €+</span>
                          </div>
                        </div>
                        <button
                          type="button"
                          className="br-btn br-btn--md br-btn--primary br-btn--full"
                          onClick={() => setStep(2)}
                        >
                          Simula ora →
                        </button>
                      </div>
                    )}

                    {step === 2 && (
                      <div>
                        <p className="br-sim__question">
                          Con quanti enti (banche o finanziarie) hai debiti?
                        </p>
                        <div className="br-choices br-choices--2col">
                          {['1 ente', '2 enti', '3 enti', '4 o più enti'].map((opt) => (
                            <button
                              key={opt}
                              type="button"
                              className={`br-choice ${creditorsCount === opt ? 'br-choice--active' : ''}`}
                              onClick={() => handleSelectAndNext(setCreditorsCount, opt, 3)}
                            >
                              <span>{opt}</span>
                              <span className="br-choice__arrow">›</span>
                            </button>
                          ))}
                        </div>
                        <div className="br-sim__footer">
                          <button type="button" className="br-btn br-btn--ghost" onClick={() => setStep(1)}>
                            ← Indietro
                          </button>
                        </div>
                      </div>
                    )}

                    {step === 3 && (
                      <div>
                        <p className="br-sim__question">
                          Qual è la situazione attuale dei tuoi pagamenti?
                        </p>
                        <div className="br-choices">
                          {[
                            'Ho già rate scadute o in ritardo',
                            'Faccio fatica a pagare tutte le rate',
                            'Sono in regola ma voglio ridurre la rata',
                          ].map((opt) => (
                            <button
                              key={opt}
                              type="button"
                              className={`br-choice ${paymentStatus === opt ? 'br-choice--active' : ''}`}
                              onClick={() => handleSelectAndNext(setPaymentStatus, opt, 4)}
                            >
                              <span>{opt}</span>
                              <span className="br-choice__arrow">›</span>
                            </button>
                          ))}
                        </div>
                        <div className="br-sim__footer">
                          <button type="button" className="br-btn br-btn--ghost" onClick={() => setStep(2)}>
                            ← Indietro
                          </button>
                        </div>
                      </div>
                    )}

                    {step === 4 && (
                      <div>
                        <p className="br-sim__question">
                          Qual è la tua situazione lavorativa attuale?
                        </p>
                        <div className="br-choices br-choices--2col">
                          {['Dipendente', 'Autonomo / P.IVA', 'Pensionato', 'Altro'].map((opt) => (
                            <button
                              key={opt}
                              type="button"
                              className={`br-choice ${employment === opt ? 'br-choice--active' : ''}`}
                              onClick={() => handleSelectAndNext(setEmployment, opt, 5)}
                            >
                              <span>{opt}</span>
                              <span className="br-choice__arrow">›</span>
                            </button>
                          ))}
                        </div>
                        <div className="br-sim__footer">
                          <button type="button" className="br-btn br-btn--ghost" onClick={() => setStep(3)}>
                            ← Indietro
                          </button>
                        </div>
                      </div>
                    )}

                    {step === 5 && (
                      <form onSubmit={handleSubmit} noValidate>
                        <p className="br-sim__question">
                          Ultimo passo: dove ti inviamo l’analisi gratuita?
                        </p>

                        {error && <div className="br-sim__error">{error}</div>}

                        <div className="br-form-fields">
                          <div className="br-field">
                            <label htmlFor="fullName">Nome e Cognome</label>
                            <input
                              id="fullName"
                              type="text"
                              autoComplete="name"
                              placeholder="Es. Mario Rossi"
                              value={contact.fullName}
                              onChange={(e) => setContact({ ...contact, fullName: e.target.value })}
                              required
                            />
                          </div>
                          <div className="br-field">
                            <label htmlFor="phone">Numero di telefono</label>
                            <input
                              id="phone"
                              type="tel"
                              inputMode="tel"
                              autoComplete="tel"
                              placeholder="Es. 333 1234567"
                              value={contact.phone}
                              onChange={(e) => setContact({ ...contact, phone: e.target.value })}
                              required
                            />
                          </div>
                          <div className="br-field">
                            <label htmlFor="email">Indirizzo Email</label>
                            <input
                              id="email"
                              type="email"
                              inputMode="email"
                              autoComplete="email"
                              placeholder="Es. mario.rossi@email.it"
                              value={contact.email}
                              onChange={(e) => setContact({ ...contact, email: e.target.value })}
                              required
                            />
                          </div>
                        </div>

                        <label className="br-checkbox">
                          <input
                            type="checkbox"
                            checked={contact.privacy}
                            onChange={(e) => setContact({ ...contact, privacy: e.target.checked })}
                          />
                          <span>
                            Accetto l’{' '}
                            <button
                              type="button"
                              onClick={() => setShowPrivacy(true)}
                              style={{
                                background: 'none',
                                border: 0,
                                padding: 0,
                                color: 'var(--bravo-primary)',
                                textDecoration: 'underline',
                                cursor: 'pointer',
                                font: 'inherit',
                              }}
                            >
                              Informativa sulla privacy
                            </button>{' '}
                            per ricevere la valutazione gratuita del mio caso.
                          </span>
                        </label>

                        <button
                          type="submit"
                          disabled={isSubmitting}
                          className="br-btn br-btn--md br-btn--primary br-btn--full"
                        >
                          {isSubmitting ? 'Invio in corso...' : 'Ricevi analisi gratuita'}
                        </button>

                        <div className="br-sim__footer" style={{ marginTop: 8 }}>
                          <button type="button" className="br-btn br-btn--ghost" onClick={() => setStep(4)}>
                            ← Indietro
                          </button>
                        </div>
                      </form>
                    )}

                    <div className="br-trust-mini">
                      <span>✓ 100% Gratuito</span>
                      <span>✓ Senza impegno</span>
                      <span>✓ Esito in 24 ore</span>
                    </div>
                  </>
                ) : (
                  <div className="br-success">
                    <div className="br-success__icon" aria-hidden="true">
                      <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                      </svg>
                    </div>
                    <h2 className="br-sim__title" style={{ marginBottom: 6 }}>
                      Richiesta ricevuta con successo!
                    </h2>
                    <p style={{ fontSize: '0.9rem', color: 'var(--bravo-text-muted)' }}>
                      Grazie <strong>{contact.fullName}</strong>, un consulente Bravo analizzerà il tuo profilo e ti ricontatterà entro 24 ore lavorative.
                    </p>
                    <div className="br-success__box">
                      <div className="br-success__row">
                        <span>Debito dichiarato</span>
                        <strong>{formatEuro(debtAmount)}</strong>
                      </div>
                      <div className="br-success__row">
                        <span>Numero enti</span>
                        <strong>{creditorsCount}</strong>
                      </div>
                      <div className="br-success__row">
                        <span>Risparmio mensile stimato*</span>
                        <strong style={{ color: 'var(--bravo-primary)' }}>
                          fino a ~{formatEuro(estimatedMonthlySaving)}/mese
                        </strong>
                      </div>
                    </div>
                    <button
                      type="button"
                      className="br-btn br-btn--sm br-btn--outline"
                      onClick={() => {
                        setSubmitted(false)
                        setStep(1)
                      }}
                    >
                      Fai una nuova simulazione
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* IMMAGINE VERTICALE HERO */}
            <div className="br-hero__media">
              <img
                src="/hero-bravo.png"
                alt="Consulenza personalizzata Bravo per la gestione dei debiti"
                className="br-hero__img"
                width="600"
                height="900"
                fetchPriority="high"
              />
              <div className="br-hero__badge">
                <div>
                  <strong>Piano su misura</strong>
                  <span>Valutazione gratuita in 24h</span>
                </div>
                <span className="br-hero__badge-pill">-59%*</span>
              </div>
            </div>
          </div>
        </section>

        {/* FASCIA CREDITORI */}
        <section className="br-band" aria-label="Entità con cui potremmo negoziare">
          <div className="br-container">
            <h2 className="br-creditors__title">
              Entità con cui <span>potremmo negoziare</span>
            </h2>
            <div className="br-marquee">
              <ul className="br-marquee__track">
                {[...CREDITORS, ...CREDITORS].map((name, idx) => (
                  <li key={`${name}-${idx}`} className="br-marquee__item" aria-hidden={idx >= CREDITORS.length}>
                    {name}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        {/* SEZIONE RISPARMIO */}
        <section className="br-section">
          <div className="br-container">
            <h2 className="br-h2">
              Come i nostri clienti valutano nuove modalità di{' '}
              <span className="br-accent">gestione dei debiti</span>
            </h2>

            <div className="br-savings__grid">
              <div className="br-stat-card">
                <span className="br-stat-card__label">Esempio concreto di risparmio</span>
                <p className="br-compare__meta">
                  Debito totale: <strong>32.000 €</strong> • <strong>3 crediti</strong> attivi
                </p>
                <div className="br-compare" style={{ marginTop: 18 }}>
                  <div className="br-bar-row">
                    <div className="br-bar-row__top">
                      <span>Prima della negoziazione</span>
                      <span>837 € / mese</span>
                    </div>
                    <div className="br-bar-track">
                      <div className="br-bar-fill br-bar-fill--before" />
                    </div>
                  </div>
                  <div className="br-bar-row">
                    <div className="br-bar-row__top">
                      <span style={{ color: 'var(--bravo-primary)' }}>Con piano Bravo</span>
                      <span style={{ color: 'var(--bravo-primary)' }}>344 € / mese</span>
                    </div>
                    <div className="br-bar-track">
                      <div className="br-bar-fill br-bar-fill--after" />
                    </div>
                  </div>
                </div>
              </div>

              <div className="br-stat-card br-donut-wrap">
                <span className="br-stat-card__label" style={{ marginBottom: 4 }}>
                  Possibile sconto sul debito
                </span>
                <div className="br-donut" aria-label="Possibile sconto sul debito fino al 59%">
                  <svg viewBox="0 0 120 120">
                    <circle cx="60" cy="60" r="50" fill="none" stroke="#e4ebff" strokeWidth="12" />
                    <circle
                      cx="60"
                      cy="60"
                      r="50"
                      fill="none"
                      stroke="#2A3FF5"
                      strokeWidth="12"
                      strokeLinecap="round"
                      strokeDasharray="314"
                      strokeDashoffset="129"
                    />
                  </svg>
                  <div className="br-donut__center">
                    <span className="br-donut__value">-59%</span>
                    <span className="br-donut__sub">media storica*</span>
                  </div>
                </div>
              </div>
            </div>

            <p className="br-disclaimer">
              *La percentuale di riduzione indicata costituisce una media storica su pratiche concluse con successo. Non garantisce risultati analoghi per il singolo caso.
              <br />
              **In questo esempio, il cliente è riuscito a ridurre notevolmente l’importo mensile riunendo tutti i crediti in un’unica rata più bassa.
              <br />
              ***La riduzione della rata può comportare un prolungamento della durata del credito. <strong>Soggetto a valutazione e approvazione.</strong>
            </p>
          </div>
        </section>

        {/* SEZIONE ANALISI PERSONALE */}
        <section className="br-section br-section--tint">
          <div className="br-container">
            <h2 className="br-h2">
              Richiedi un&apos;<span className="br-accent">analisi personale</span> del tuo caso
            </h2>

            <div className="br-analysis__grid">
              <a className="br-card" href="#form" onClick={scrollToForm}>
                <div className="br-card__icon" aria-hidden="true">
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <circle cx="11" cy="11" r="7" />
                    <path strokeLinecap="round" d="M20 20l-3.5-3.5" />
                  </svg>
                </div>
                <div>
                  <h3>Analizziamo la tua situazione</h3>
                  <p>Valutazione personalizzata della tua posizione debitoria senza impegno.</p>
                </div>
              </a>

              <a className="br-card" href="#form" onClick={scrollToForm}>
                <div className="br-card__icon" aria-hidden="true">
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 12c2.7 0 5-2.3 5-5s-2.3-5-5-5-5 2.3-5 5 2.3 5 5 5zm0 2c-4.4 0-8 2.2-8 5v1h16v-1c0-2.8-3.6-5-8-5z" />
                  </svg>
                </div>
                <div>
                  <h3>Ottieni un supporto dedicato</h3>
                  <p>Ricevi un piano di assistenza personalizzato per orientarti tra le tue scadenze.</p>
                </div>
              </a>

              <a className="br-card" href="#form" onClick={scrollToForm}>
                <div className="br-card__icon" aria-hidden="true">
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 3l7 4v5c0 5-3.5 8.5-7 9-3.5-.5-7-4-7-9V7l7-4z" />
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4" />
                  </svg>
                </div>
                <div>
                  <h3>Ritrova la tua serenità</h3>
                  <p>Un supporto costante per affrontare i creditori con una strategia d’insieme.</p>
                </div>
              </a>
            </div>

            <div className="br-center">
              <a className="br-btn br-btn--lg br-btn--primary" href="#form" onClick={scrollToForm}>
                Calcola il risparmio
              </a>
            </div>
          </div>
        </section>

        {/* CTA FINALE */}
        <section className="br-cta">
          <div className="br-container">
            <h2>
              Richiedi un&apos;analisi <span>gratuita del profilo</span>
              <br />
              per ottenere una soluzione su misura.
            </h2>
            <a className="br-btn br-btn--lg br-btn--white" href="#form" onClick={scrollToForm}>
              Esito in 24 ore
            </a>
          </div>
        </section>
      </main>

      {/* FOOTER */}
      <footer className="br-footer">
        <div className="br-container br-footer__inner">
          <span>© 2026 Bravo Italia. Tutti i diritti riservati.</span>
          <button type="button" onClick={() => setShowPrivacy(true)}>
            Informativa sulla privacy
          </button>
        </div>
      </footer>

      {/* MODALE PRIVACY */}
      {showPrivacy && (
        <div className="br-modal-backdrop" onClick={() => setShowPrivacy(false)}>
          <div className="br-modal" onClick={(e) => e.stopPropagation()}>
            <h3>Informativa sulla Privacy</h3>
            <p>
              I dati inseriti nel modulo vengono trattati esclusivamente per elaborare la richiesta di valutazione gratuita della tua posizione debitoria e ricontattarti telefonicamente o via email.
            </p>
            <p>
              Puoi sostituire questo testo con il link o il testo completo della tua privacy policy aziendale in <code>src/App.jsx</code>.
            </p>
            <button
              type="button"
              className="br-btn br-btn--sm br-btn--primary"
              onClick={() => setShowPrivacy(false)}
            >
              Chiudi
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
