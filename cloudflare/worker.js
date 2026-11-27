// Cloudflare connector: /api/... goes to the shared code in lib/survey.js; everything else is a file from public/.
// No need to edit.
import { handleSurvey } from "../lib/survey.js";

export default {
  async fetch(request, env) {
    const { pathname } = new URL(request.url);
    if (pathname.startsWith("/api/")) return handleSurvey(request, (name) => env[name]);
    return env.ASSETS.fetch(request);
  }
};
