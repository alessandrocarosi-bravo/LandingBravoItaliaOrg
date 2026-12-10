# Landing Bravo Italia (`bravo-italia.org`)

Landing page React (Vite) ottimizzata per mobile con simulatore dinamico a 5 passi, pronta per il deploy gratuito su **Cloudflare Pages** tramite GitHub.

## 1. Inserisci l'immagine hero
Scarica l'immagine generata e salvala dentro la cartella `public/` chiamandola esattamente:
```
public/hero-bravo.png
```

## 2. Collega il form (Webhook)
Apri `src/App.jsx` e incolla l'URL del tuo webhook (Make, Zapier, Brevo, Formspree o Cloudflare Function) nella costante `FORM_WEBHOOK_URL` alla riga 7.

## 3. Pubblica su GitHub e Cloudflare Pages
- Carica questa cartella su `https://github.com/alessandrocarosi-bravo/LandingBravoItaliaOrg`
- Su Cloudflare vai su **Compute → Workers & Pages → Create → Pages → Connect to Git**
- Seleziona il repository `LandingBravoItaliaOrg`
- Imposta:
  - **Framework preset:** `Vite`
  - **Build command:** `npm run build`
  - **Build output directory:** `dist`
- Clicca **Save and Deploy** e poi collega il dominio `bravo-italia.org` dalla scheda **Custom domains**.
