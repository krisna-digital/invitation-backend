import { check, db, HttpError, serve, SLUG, str } from '../_shared/http.ts';

serve(async (body) => {
  const slug = str(body.event, 'event', 80);
  if (!SLUG.test(slug)) throw new HttpError(404, 'Undangan tidak ditemukan');
  const client = db();
  const inv: any = check(await client.from('invitations')
    .select('title, status, invitation_versions!invitations_published_version_fk(config)')
    .eq('slug', slug).eq('status', 'published').maybeSingle());
  const config = inv?.invitation_versions?.config;
  if (!config) throw new HttpError(404, 'Undangan tidak ditemukan atau belum dipublikasikan');
  return { title: inv.title, config };
});
