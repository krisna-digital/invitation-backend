import { check, requireAdmin, serve, uuid } from '../_shared/http.ts';
serve(async (body, req) => {
  const { client } = await requireAdmin(req);
  const id = uuid(body.tokenId, 'tokenId');
  check(await client.from('invitation_access_tokens').update({ revoked_at: new Date().toISOString() }).eq('id', id));
  check(await client.from('sender_sessions').delete().eq('access_token_id', id));
  return { ok: true };
});
