import { check, HttpError, randomToken, requireAdmin, serve, sha256, str, uuid } from '../_shared/http.ts';

serve(async (body, req) => {
  const { client } = await requireAdmin(req);
  const invitationId = uuid(body.invitationId, 'invitationId');
  const days = Number(body.days ?? 30);
  if (!Number.isInteger(days) || days < 1 || days > 730) throw new HttpError(400, 'Masa berlaku 1-730 hari');
  // satu token aktif per undangan: token lama dicabut
  check(await client.from('invitation_access_tokens').update({ revoked_at: new Date().toISOString() }).eq('invitation_id', invitationId).is('revoked_at', null));
  const token = randomToken('kd');
  const row = check(await client.from('invitation_access_tokens').insert({
    invitation_id: invitationId, token_hash: await sha256(token), token_hint: token.slice(-4),
    label: str(body.label ?? '', 'Label', 80, 0) || null, expires_at: new Date(Date.now() + days * 864e5).toISOString(),
  }).select('id, expires_at').single());
  return { id: row!.id, token, expiresAt: row!.expires_at };
});
