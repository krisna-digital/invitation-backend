import { check, db, HttpError, limit, randomToken, serve, sha256, str } from '../_shared/http.ts';
import { senderInvitations } from '../_shared/sender.ts';

serve(async (body, req) => {
  const client = db();
  await limit(client, req, 'sender-token', 10, 300);
  const token = str(body.token, 'Access token', 100, 10);
  const row = check(await client.from('invitation_access_tokens').select('id, invitation_id, expires_at, revoked_at')
    .eq('token_hash', await sha256(token)).maybeSingle());
  if (!row || row.revoked_at || Date.parse(row.expires_at) <= Date.now()) throw new HttpError(401, 'Access token salah, kedaluwarsa, atau sudah dicabut');
  const session = randomToken('ks');
  const expiresAt = new Date(Math.min(Date.now() + 12 * 3600e3, Date.parse(row.expires_at))).toISOString();
  await client.from('sender_sessions').delete().lt('expires_at', new Date().toISOString());
  check(await client.from('sender_sessions').insert({ access_token_id: row.id, session_hash: await sha256(session), expires_at: expiresAt }));
  check(await client.from('invitation_access_tokens').update({ last_used_at: new Date().toISOString() }).eq('id', row.id));
  return { session, expiresAt, invitations: await senderInvitations(client, row.invitation_id) };
});
