import { db, serve } from '../_shared/http.ts';
import { readSession, senderInvitations } from '../_shared/sender.ts';
serve(async (body) => {
  const client = db();
  const s = await readSession(client, body.session);
  return { invitations: await senderInvitations(client, s.invitationId) };
});
