/**
 * Riceve i lead dal Cloudflare Worker e li scrive nel foglio "TestNewLanding".
 *
 * INSTALLAZIONE (una volta sola):
 * 1. Apri lo Sheet → Estensioni → Apps Script, cancella tutto e incolla questo file.
 * 2. Cambia TOKEN qui sotto con una password lunga a caso (la stessa andrà su Cloudflare).
 * 3. Esegui una volta la funzione "test" (▶) e autorizza l'accesso al foglio.
 * 4. Esegui il deployment → Nuovo deployment → tipo "App web":
 *      Esegui come: Me   ·   Chi ha accesso: Chiunque
 *    Copia l'URL che finisce con /exec.
 * 5. Su Cloudflare (Worker → Settings → Variables and Secrets) aggiungi i Secret:
 *      LEAD_WEBHOOK_URL   = l'URL /exec
 *      LEAD_WEBHOOK_TOKEN = lo stesso TOKEN di questo file
 * Se modifichi questo codice: Esegui il deployment → Gestisci deployment → Modifica → Nuova versione.
 */
const SHEET_NAME = 'TestNewLanding'
const TOKEN = 'CAMBIA-QUESTA-PASSWORD'

function doPost(e) {
  try {
    const d = JSON.parse(e.postData.contents)
    if (d.token !== TOKEN) return reply({ ok: false, error: 'unauthorized' })

    const parts = String(d.fullName || '').trim().split(/\s+/)
    const nome = parts.shift() || ''
    const cognome = parts.join(' ')
    const data = Utilities.formatDate(new Date(), 'Europe/Rome', 'dd/MM/yyyy HH:mm:ss')

    const lock = LockService.getScriptLock()
    lock.waitLock(10000)
    try {
      const sh = SpreadsheetApp.getActive().getSheetByName(SHEET_NAME)
      // Colonne A-H come da intestazione del foglio, I-M extra (consensi e campagna)
      if (sh.getRange('I1').getValue() === '') {
        sh.getRange('I1:M1').setValues([['Consenso_contatto', 'Consenso_marketing', 'Consenso_profilazione', 'UTM_source', 'UTM_campaign']])
      }
      sh.appendRow([
        data,
        d.formId || 'new landing_1',
        d.source || 'Diretto',          // Form_name: Meta / Mailing / Diretto
        nome,
        cognome,
        d.email || '',
        "'" + (d.phone || ''),          // l'apostrofo evita che Sheets tolga il "+39"
        Number(d.debtAmount) || '',
        d.consentContact ? 'SI' : 'NO',
        d.consentMarketing ? 'SI' : 'NO',
        d.consentProfiling ? 'SI' : 'NO',
        d.utmSource || '',
        d.utmCampaign || '',
      ])
    } finally {
      lock.releaseLock()
    }
    return reply({ ok: true })
  } catch (err) {
    return reply({ ok: false, error: String(err) })
  }
}

function reply(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON)
}

// Prova manuale: scrive una riga di test nel foglio
function test() {
  const r = doPost({ postData: { contents: JSON.stringify({
    token: TOKEN, fullName: 'Mario Rossi Test', email: 'test@example.com', phone: '+393331234567',
    debtAmount: 15000, source: 'Meta', consentContact: true, utmSource: 'meta', utmCampaign: 'test',
  }) } })
  Logger.log(r.getContent())
}
