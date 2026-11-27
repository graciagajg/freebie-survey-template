// Vercel connector: hands /api/submit to the shared code in lib/survey.js. No need to edit.
import { handleSurvey } from "../lib/survey.js";

export async function POST(request) {
  return handleSurvey(request, (name) => process.env[name]);
}
