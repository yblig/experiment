import { json, options } from './_cors.js';
export const OPTIONS = options;
export function GET() { return json({ ok: true, app: 'dubbingin-workshop' }); }
