import { db, serve } from '../_shared/http.ts';
import { readSession } from '../_shared/sender.ts';
serve(async (body) => ({ valid: true, expiresAt: (await readSession(db(), body.session)).expiresAt }));
