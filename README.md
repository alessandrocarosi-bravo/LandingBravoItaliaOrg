# Landing Bravo Italia (`bravo-italia.org`)

Landing statica (HTML + CSS + JS, nessun framework) servita da un **Cloudflare Worker**
che fa anche da backend per il form (`POST /api/lead`). Front e back nello stesso progetto, zero build.

```
public/          ← tutto il sito (index.html, styles.css, app.js, immagini)
src/worker.js    ← backend: valida il lead e lo inoltra al webhook
wrangler.jsonc   ← configurazione Cloudflare
```

## Sviluppo in locale
- **VS Code + Live Server**: apri la cartella e clicca *Go Live* (la root è già impostata su `public/`
  in `.vscode/settings.json`). Sulla porta 5500 l'invio del form è **simulato** (vedi console).
- **Con il backend vero** (serve Node.js): `npm install` poi `npm run dev` → http://localhost:8787

## Collegare il form al Google Sheet
Flusso: link Meta/Mailing → landing → `/api/lead` (Worker) → Google Apps Script → foglio `TestNewLanding`.
1. Segui le istruzioni in testa a `google-apps-script/Code.gs` (incolla, cambia TOKEN, deploy come App web).
2. Su Cloudflare → Worker → **Settings → Variables and Secrets** aggiungi i Secret
   `LEAD_WEBHOOK_URL` (URL /exec di Apps Script) e `LEAD_WEBHOOK_TOKEN` (uguale a TOKEN).
3. Link delle campagne: `https://bravo-italia.org/?utm_source=meta&utm_campaign=NOME&form_name=interactive_4Q` oppure
   `?utm_source=mailing&utm_campaign=NOME&form_name=interactive_4Q`. Nello Sheet: Form_name (C) = form_name, UTM_source (L) = utm_source, UTM_campaign (M) = utm_campaign.

## Microsoft Clarity
Metti il Project ID in `CLARITY_ID` dentro `public/app.js`. Clarity parte solo se l'utente
accetta il banner cookie. Tag disponibili nei filtri: `utm_source`, `utm_campaign`, `form_name`, `ultimo_step`, `errore_form`;
eventi: `step_2`…`step_4`, `lead_inviato`.

## Deploy
Push su GitHub → Cloudflare fa build e deploy in automatico.
Impostazioni di build: build command `npm run build` (non fa nulla), deploy command `npx wrangler deploy`.
