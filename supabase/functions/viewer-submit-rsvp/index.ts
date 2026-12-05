import { check, db, HttpError, limit, serve, SLUG, str } from '../_shared/http.ts';

serve(async (body, req) => {
  const client = db();
  await limit(client, req, 'rsvp', 8, 600);
  const slug = str(body.event, 'event', 80);
  if (!SLUG.test(slug)) throw new HttpError(404, 'Undangan tidak ditemukan');
  const inv: any = check(await client.from('invitations').select('id, invitation_settings(rsvp_enabled)').eq('slug', slug).eq('status', 'published').maybeSingle());
  const settings = Array.isArray(inv?.invitation_settings) ? inv.invitation_settings[0] : inv?.invitation_settings;
  if (!inv || !settings?.rsvp_enabled) throw new HttpError(403, 'RSVP tidak aktif');
  if (typeof body.attending !== 'boolean') throw new HttpError(400, 'Pilihan kehadiran wajib diisi');
  const guests = body.attending ? Number(body.guests) : 0;
  if (!Number.isInteger(guests) || guests < 0 || guests > 20) throw new HttpError(400, 'Jumlah tamu tidak valid');
  check(await client.from('rsvps').insert({ invitation_id: inv.id, name: str(body.name, 'Nama', 100), attending: body.attending, guests, message: str(body.message ?? '', 'Ucapan', 500, 0) || null }));
  return { ok: true };
});
