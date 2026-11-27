// survey.js: the part that talks to GoHighLevel. It works on any host.
//
// The page (public/index.html) calls three addresses:
//   POST /api/start   the contact screen (first name + email), sent BEFORE the questions,
//                     so people who stop halfway are still in GHL (tag "survey-started")
//   POST /api/submit  the end of the survey: the same contact + every answer (tag "survey-finished")
//   POST /api/track   she clicked "Download" (tag "freebie-downloaded")
//
// Each host has a tiny connector that just hands the request to handleSurvey() below:
//   Vercel     -> api/start.js, api/submit.js, api/track.js
//   Netlify    -> netlify/functions/survey.mjs
//   Cloudflare -> cloudflare/worker.js
// Another host? Ask your AI to write a connector for it the same way. This file doesn't change.
//
// Settings come from the host's environment variables (never from this file):
//   GHL_TOKEN        (secret) the Private Integration token from GHL
//   GHL_LOCATION_ID  the sub-account id (in the GHL address bar: /location/<this id>/)
//   Optional: TAG_STARTED, TAG_FINISHED, TAG_DOWNLOADED, GHL_SOURCE

const GHL_API = "https://services.leadconnectorhq.com";
const GHL_VERSION = "2021-07-28";

// env: a function that returns an environment variable by name, e.g. (name) => process.env[name]
export async function handleSurvey(request, env) {
  const path = new URL(request.url).pathname.replace(/\/+$/, "");
  const kind = { "/api/start": "start", "/api/submit": "submit", "/api/track": "track" }[path];
  if (!kind) return json({ ok: false, error: "not_found" }, 404);
  if (request.method !== "POST") return json({ ok: false, error: "method_not_allowed" }, 405);

  let data = {};
  try {
    data = JSON.parse(await request.text());
  } catch {
    return json({ ok: false, error: "invalid_json" }, 400);
  }

  const cfg = {
    token: env("GHL_TOKEN"),
    locationId: env("GHL_LOCATION_ID"),
    source: env("GHL_SOURCE") || "Freebie survey",
    tags: {
      start: env("TAG_STARTED") || "survey-started",
      submit: env("TAG_FINISHED") || "survey-finished",
      track: env("TAG_DOWNLOADED") || "freebie-downloaded"
    }
  };
  if (!cfg.token || !cfg.locationId) {
    console.error("survey: GHL_TOKEN or GHL_LOCATION_ID is missing in the host's environment variables");
    return json({ ok: false, error: "not_configured" }, 503);
  }

  // Download click: just tag the contact. Never fails loudly, so the download isn't slowed down.
  if (kind === "track") {
    const email = clean(data.email, 200).toLowerCase();
    if (!isEmail(email)) return json({ ok: false, error: "missing_fields" }, 400);
    try {
      const id = await upsert(cfg, { email });
      await addTag(cfg, id, cfg.tags.track);
    } catch (e) {
      console.error("survey track:", errorText(e));
    }
    return json({ ok: true });
  }

  // Honeypot: a field people never see. Bots fill it in; they get "ok" and nothing is sent.
  if (data.website) return json({ ok: true });

  const firstName = clean(data.firstName, 80);
  const email = clean(data.email, 200).toLowerCase();
  if (!firstName || !isEmail(email)) return json({ ok: false, error: "missing_fields" }, 400);
  if (data.consent !== true) return json({ ok: false, error: "consent_required" }, 400);

  // Answers: [{ id, question, answer }]. Each one goes into the GHL custom field "survey_" + id.
  const answers = [];
  if (kind === "submit" && Array.isArray(data.answers)) {
    for (const a of data.answers.slice(0, 20)) {
      const id = clean(a && a.id, 40);
      if (!/^[a-z0-9_]+$/.test(id)) continue;
      answers.push({ id, long: a.type === "text", question: clean(a.question, 300), answer: clean(a.answer, 1000) });
    }
  }

  try {
    const contactId = await upsert(cfg, { firstName, email, source: cfg.source });
    await addTag(cfg, contactId, cfg.tags[kind]);

    // Extras: if the custom fields can't be made or filled, the sign-up still goes through and every answer is
    // still in the note. The problem is only logged.
    if (answers.length) {
      const problems = [];
      try {
        const ids = await ensureFields(cfg, answers);
        const fields = answers.map((a) => ({ id: ids[a.id], fieldValue: a.answer }));
        const cf = await ghl(cfg, `/contacts/${contactId}`, "PUT", { customFields: fields });
        if (!cf.ok) problems.push(`custom fields ${cf.status}: ${(await cf.text()).slice(0, 300)}`);
      } catch (e) {
        problems.push(errorText(e));
      }

      const consentLine = `Consent: "${clean(data.consentText, 300)}" (${new Date().toISOString()})`;
      const lines = answers.map((a) => `${a.question}\n-> ${a.answer || "(no answer)"}`);
      const note = await ghl(cfg, `/contacts/${contactId}/notes`, "POST", {
        body: `Freebie survey\n\n${lines.join("\n\n")}\n\n${consentLine}`
      });
      if (!note.ok) problems.push(`note ${note.status}: ${(await note.text()).slice(0, 300)}`);
      if (problems.length) console.error("survey extras:", email, problems.join(" | "));
    }
    return json({ ok: true });
  } catch (e) {
    console.error("survey:", kind, email, errorText(e));
    // The contact screen never blocks her (the last step sends the contact again). The last step shows an error.
    return kind === "start" ? json({ ok: true }) : json({ ok: false, error: "unavailable" }, 502);
  }
}

// Create the contact, or update her if the email already exists. Returns the contact id.
async function upsert(cfg, contact) {
  const r = await ghl(cfg, "/contacts/upsert", "POST", { locationId: cfg.locationId, ...contact });
  if (!r.ok) throw new Error(`upsert ${r.status}: ${(await r.text()).slice(0, 300)}`);
  const id = (await r.json())?.contact?.id;
  if (!id) throw new Error("upsert returned no contact id");
  return id;
}

// The custom fields make themselves: one contact field per question, named "survey_" + the question id.
// The first time, any missing field is created in GHL. After that, the existing ones are found and reused.
// Needs the key's two Custom Fields scopes (locations/customFields.readonly and .write).
async function ensureFields(cfg, answers) {
  const v3 = { Version: "v3" }; // the custom-field endpoints are documented with "Version: v3"
  const path = `/locations/${cfg.locationId}/customFields`;
  const list = await ghl(cfg, `${path}?model=contact`, "GET", null, v3);
  if (!list.ok) throw new Error(`list custom fields ${list.status} (does the key have the Custom Fields scopes?): ${(await list.text()).slice(0, 200)}`);
  const existing = (await list.json())?.customFields || [];
  const ids = {};
  for (const a of answers) {
    const name = `survey_${a.id}`;
    const found = existing.find((f) => f.name === name || f.fieldKey === `contact.${name}`);
    if (found) {
      ids[a.id] = found.id;
      continue;
    }
    const made = await ghl(cfg, path, "POST", { name, dataType: a.long ? "LARGE_TEXT" : "TEXT", model: "contact" }, v3);
    if (!made.ok) throw new Error(`create field ${name} ${made.status}: ${(await made.text()).slice(0, 200)}`);
    const id = (await made.json())?.customField?.id;
    if (!id) throw new Error(`create field ${name} returned no id`);
    ids[a.id] = id;
  }
  return ids;
}

// The tag goes in its own call, so it's added to her tags instead of replacing them.
async function addTag(cfg, contactId, tag) {
  const r = await ghl(cfg, `/contacts/${contactId}/tags`, "POST", { tags: [tag] });
  if (!r.ok) throw new Error(`tag ${r.status}: ${(await r.text()).slice(0, 300)}`);
}

function ghl(cfg, path, method, body, extraHeaders) {
  return fetch(GHL_API + path, {
    method,
    headers: {
      Authorization: `Bearer ${cfg.token}`,
      Version: GHL_VERSION,
      "Content-Type": "application/json",
      Accept: "application/json",
      ...(extraHeaders || {})
    },
    body: body == null ? undefined : JSON.stringify(body)
  });
}

function clean(v, max) {
  return typeof v === "string" ? v.trim().slice(0, max) : "";
}
function isEmail(v) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);
}
function errorText(e) {
  return String((e && e.message) || e);
}
function json(obj, status = 200) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" }
  });
}
