import { check, HttpError, requireAdmin, serve, uuid } from '../_shared/http.ts';
import { validateConfig } from '../_shared/config.js';

// target: "invitation" (draft) atau "template". revision mencegah penimpaan perubahan dari tab lain.
serve(async (body, req) => {
  const { client } = await requireAdmin(req);
  const id = uuid(body.id, 'id');
  const isTemplate = body.target === 'template';
  const revision = Number(body.revision);
  if (!Number.isInteger(revision)) throw new HttpError(400, 'revision wajib diisi');
  const errors = validateConfig(body.config);
  if (errors.length) throw new HttpError(400, errors[0], errors);
  const rows = check(await client.from(isTemplate ? 'invitation_templates' : 'invitation_contents')
    .update({ config: body.config, revision: revision + 1 })
    .eq(isTemplate ? 'id' : 'invitation_id', id).eq('revision', revision).select('revision'));
  if (!rows?.length) throw new HttpError(409, 'Data sudah diubah di tempat lain. Muat ulang halaman.');
  if (!isTemplate) check(await client.from('invitations').update({ updated_at: new Date().toISOString() }).eq('id', id));
  return { revision: revision + 1 };
});
