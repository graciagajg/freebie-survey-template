// Netlify connector: hands /api/start, /api/submit and /api/track to the shared code in lib/survey.js.
// No need to edit.
import { handleSurvey } from "../../lib/survey.js";

export default async (request) => handleSurvey(request, (name) => Netlify.env.get(name));

export const config = { path: ["/api/start", "/api/submit", "/api/track"] };
