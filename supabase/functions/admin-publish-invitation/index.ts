import { check, HttpError, requireAdmin, serve, uuid } from '../_shared/http.ts';
import { validateConfig } from '../_shared/config.js';

serve(async (body, req) => {
  const { client, user } = await requireAdmin(req);
  const id = uuid(body.id, 'id');
  if (body.action === 'unpublish') {
    check(await client.from('invitations').update({ status: 'unpublished' }).eq('id', id));
    return { status: 'unpublished' };
  }
  if (body.action !== 'publish') throw new HttpError(400, 'action harus publish atau unpublish');
  const content = check(await client.from('invitation_contents').select('config').eq('invitation_id', id).maybeSingle());
  if (!content) throw new HttpError(404, 'Undangan tidak ditemukan');
  const errors = validateConfig(content.config);
  if (errors.length) throw new HttpError(400, errors[0], errors);
  const version = check(await client.rpc('publish_invitation', { p_id: id, p_user: user.id }));
  return { status: 'published', version };
});
