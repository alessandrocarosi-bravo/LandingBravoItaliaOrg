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
 *
 * VERIFICA: apri l'URL /exec nel browser (finestra in incognito). Deve comparire
 *   {"ok":true,"foglio":"TestNewLanding","trovato":true}
 * Se invece ti chiede di accedere a Google, il deployment non è su "Chiunque".
 */
const SPREADSHEET_ID = '1QB-j2WEGeeB3ZOBF8MKdJ1zUhIHv1g0gR4s3JkJsuVo'
const SHEET_NAME = 'TestNewLanding'
const FORM_NAME = 'interactive_4Q' // colonna Form_name: nome fisso del form a 4 domande
const TOKEN = 'CAMBIA-QUESTA-PASSWORD'

function doPost(e) {
  try {
    const d = JSON.parse(e.postData.contents)
    if (String(d.token).trim() !== TOKEN.trim()) return reply({ ok: false, error: 'unauthorized' })

    const nome = String(d.fullName || '').trim()
    const data = Utilities.formatDate(new Date(), 'Europe/Rome', 'dd/MM/yyyy HH:mm:ss')

    const lock = LockService.getScriptLock()
    lock.waitLock(10000)
    try {
      const sh = getSheet()
      if (!sh) return reply({ ok: false, error: 'sheet_not_found' })
      // Colonne A-M: A-H come da intestazione originale del foglio, I-M consensi + provenienza
      if (sh.getRange('I1').getValue() === '') {
        sh.getRange('I1:M1').setValues([['Consenso_contatto', 'Consenso_marketing', 'Consenso_profilazione', 'UTM_source', 'UTM_campaign']])
      }
      sh.appendRow([
        data,
        d.formId || 'new landing_1',    // B Form_ID: quale landing
        FORM_NAME,                      // C Form_name    (sempre interactive_4Q)
        nome,
        '',                             // Cognome: il form chiede solo il nome
        d.email || '',
        "'" + (d.phone || ''),          // l'apostrofo evita che Sheets tolga il "+39"
        Number(d.debtAmount) || '',
        d.consentContact ? 'SI' : 'NO',
        d.consentMarketing ? 'SI' : 'NO',
        d.consentProfiling ? 'SI' : 'NO',
        d.utmSource || '',              // L UTM_source   (es. meta)
        d.utmCampaign || '',            // M UTM_campaign (nome della campagna)
      ])
    } finally {
      lock.releaseLock()
    }
    return reply({ ok: true })
  } catch (err) {
    return reply({ ok: false, error: String(err) })
  }
}

function getSheet() {
  return SpreadsheetApp.openById(SPREADSHEET_ID).getSheetByName(SHEET_NAME)
}

// Controllo rapido dal browser: apri l'URL /exec
function doGet() {
  try {
    return reply({ ok: true, foglio: SHEET_NAME, trovato: !!getSheet() })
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
    token: TOKEN, fullName: 'Mario Test', email: 'test@example.com', phone: '+393331234567',
    debtAmount: 15000, consentContact: true, utmSource: 'meta', utmCampaign: 'test',
  }) } })
  Logger.log(r.getContent())
}
