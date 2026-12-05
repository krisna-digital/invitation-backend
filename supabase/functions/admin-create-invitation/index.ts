import { check, HttpError, requireAdmin, serve, SLUG, str, uuid } from '../_shared/http.ts';
import { cloneAssets, removeFiles } from '../_shared/assets.ts';
import { defaultConfig, validateConfig } from '../_shared/config.js';

serve(async (body, req) => {
  const { client } = await requireAdmin(req);
  const customerId = uuid(body.customerId, 'Pelanggan');
  const templateId = body.templateId ? uuid(body.templateId, 'Template') : null;
  const title = str(body.title, 'Judul', 160);
  const slug = str(body.slug, 'Slug', 80);
  if (!SLUG.test(slug)) throw new HttpError(400, 'Slug hanya huruf kecil, angka, dan tanda hubung');
  let source: any = defaultConfig();
  let eventType = str(body.eventType ?? 'pernikahan', 'Jenis acara', 40);
  if (templateId) {
    const t: any = check(await client.from('invitation_templates').select('config, event_type, is_active').eq('id', templateId).maybeSingle());
    if (!t?.is_active) throw new HttpError(400, 'Template tidak ditemukan atau nonaktif');
    source = t.config; eventType = t.event_type;
  }
  const errors = validateConfig(source);
  if (errors.length) throw new HttpError(400, 'Konfigurasi template tidak valid', errors);
  const id = crypto.randomUUID();
  const { config, copied } = await cloneAssets(client, source, id);
  try {
    check(await client.rpc('create_invitation', { p_customer: customerId, p_template: templateId, p_slug: slug, p_title: title, p_event: eventType, p_id: id, p_config: config }));
    if (copied.length) check(await client.from('invitation_assets').insert(copied));
  } catch (err) {
    await client.from('invitations').delete().eq('id', id);
    await removeFiles(client, copied.map((c) => c.path));
    throw err;
  }
  return { id };
});
