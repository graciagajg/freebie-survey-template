# Freebie survey template: setup

Branding first: see `START-HERE.md`. This file covers GHL and putting the page online.

## How it works

```
public/index.html  (the page: intro, contact, questions, download)
   |
   |  /api/start   first name + email, before the questions  -> tag "survey-started"
   |  /api/submit  every answer at the end                     -> tag "survey-finished"
   |  /api/track   she clicked Download                        -> tag "freebie-downloaded"
   v
lib/survey.js  (the same code on every host)  -> GoHighLevel
   - creates the contact, or updates her if the email already exists
   - adds the tag
   - puts each answer in a custom field "survey_<question id>" (the fields create themselves the first time)
   - adds every answer as a readable note on the contact
```

- **Contact comes first** on purpose: someone who stops halfway is still in GHL with the tag `survey-started`.
- The GHL token is a **secret**. It only ever lives in your host's settings, never in a file and never in a chat.
- **Only the `public/` folder is published.** The code, these notes and the settings files stay private.

```
public/                     what visitors can see (index.html + assets/)
lib/survey.js               talks to GHL (shared by every host)
api/                        Vercel connector
netlify/functions/          Netlify connector
cloudflare/worker.js        Cloudflare connector
vercel.json, netlify.toml, wrangler.toml   host settings (each host only reads its own)
preview.mjs                 the localhost preview (node preview.mjs, then http://localhost:5500)
.claude/launch.json         lets Claude start that preview right next to the chat
```

## 1. In GHL (once)

**The key (Private Integration).** This is the only thing you set up in GHL.
1. GHL: **Settings**, then **Private Integrations**, then **Create new integration**.
2. Name it after the page, for example "Freebie survey page".
3. Scopes, tick these four: **View Contacts**, **Edit Contacts**, and the two **Custom Fields** ones (view and edit, shown as `locations/customFields.readonly` and `locations/customFields.write`).
4. Copy the token. GHL shows it only once. Keep it somewhere safe, and never paste it in a chat or a file.

**The location ID.** It's the sub-account ID. In GHL, look at the address bar: `.../location/<this part>/...`. It isn't a secret.

**The custom fields make themselves.** The first time someone finishes the survey, the code creates one contact field per question in GHL (named `survey_` + the question id) and fills them. You don't create anything. If the Custom Fields scopes are missing, the answers still arrive: they're always in a note on the contact.

**The freebie email (free trigger).**
1. GHL: **Automation**, then **Workflows**, then create a new workflow.
2. Trigger: **Contact Tag Added**, tag `survey-finished`.
3. Action: **Send Email**, with the freebie link.

This trigger isn't a premium trigger, so it doesn't cost anything per run.

## 2. Put it online (pick your host)

Put this folder in a GitHub repository first. Every host below can import it from there.

### Vercel
1. **Add New**, then **Project**, then import the repo. Framework preset: **Other**.
2. **Environment Variables**: add `GHL_TOKEN` (the token) and `GHL_LOCATION_ID`.
3. **Deploy**. `vercel.json` already tells Vercel to publish only `public/`. The `api/` folder becomes the three addresses automatically.

### Netlify
1. **Add new site**, then **Import an existing project**, then pick the repo. `netlify.toml` already sets everything.
2. **Site configuration**, then **Environment variables**: add `GHL_TOKEN` and `GHL_LOCATION_ID`. Their scope must include **Functions**.
3. **Deploy**.

### Cloudflare
1. In `wrangler.toml`, change `name` and paste your `GHL_LOCATION_ID`.
2. **Workers & Pages**, then **Create**, then **Import a repository**, pick the repo, then **Deploy**.
3. In the Worker: **Settings**, then **Variables and Secrets**, then **Add**. Type **Secret**, name `GHL_TOKEN`, paste the token, then **Deploy**.

### Another host
The page needs one thing: a small server function behind `/api/start`, `/api/submit` and `/api/track` that can hold a secret.

Ask your AI: "Write a connector for [host] that sends those three addresses to `handleSurvey()` in `lib/survey.js`, the same way `api/start.js` does, and publish only `public/`."

A static-only host, like GitHub Pages, can't hold the secret token. Don't put the token in the page.

**Optional settings** (same place as the token): `TAG_STARTED`, `TAG_FINISHED`, `TAG_DOWNLOADED` to rename the tags, and `GHL_SOURCE` for the contact's source. The default source is "Freebie survey".

## 3. Test it for real
1. Open your live page and answer the whole survey with your own name and email.
2. In GHL, go to **Contacts**. You should be there with the tags `survey-started` and `survey-finished`, a note with every answer, and the answers in the `survey_` custom fields (GHL created them on this first test).
3. Click **Download**, refresh GHL, and the tag `freebie-downloaded` should be added.
4. Check that private files can't be opened. Go to `<your address>/README.md` and `<your address>/lib/survey.js`. Both must say **not found**.
5. If something's missing, look at your host's function logs. Every error starts with `survey`.

## Reading the results
- **Downloads vs. her followers** is the first signal. A big audience with very few downloads means people like her content but not what she offers.
- In GHL, filter contacts by tag. `survey-started` without `survey-finished` means she stopped halfway. `survey-finished` without `freebie-downloaded` means she finished but never downloaded.
