import { check, HttpError, requireAdmin, serve, str, uuid } from '../_shared/http.ts';

const TYPES: Record<string, [string, number]> = {
  'image/jpeg': ['jpg', 10], 'image/png': ['png', 10], 'image/webp': ['webp', 10], 'image/gif': ['gif', 10], 'image/svg+xml': ['svg', 1],
  'video/mp4': ['mp4', 50], 'video/webm': ['webm', 50], 'audio/mpeg': ['mp3', 15], 'audio/mp4': ['m4a', 15], 'audio/ogg': ['ogg', 15], 'audio/wav': ['wav', 15],
};
const KINDS: Record<string, string> = { image: 'image/', background: 'image/', thumbnail: 'image/', ornament: 'image/', video: 'video/', audio: 'audio/' };

// Dua langkah: action "sign" -> unggah ke URL bertanda tangan -> action "commit".
serve(async (body, req) => {
  const { client } = await requireAdmin(req);
  const invitationId = body.invitationId ? uuid(body.invitationId, 'invitationId') : null;
  const templateId = body.templateId ? uuid(body.templateId, 'templateId') : null;
  const folder = invitationId ? `invitations/${invitationId}` : templateId ? `templates/${templateId}` : 'library';
  const mime = String(body.mime);
  const type = TYPES[mime];
  if (!type || !KINDS[body.kind] || !mime.startsWith(KINDS[body.kind])) throw new HttpError(400, 'Jenis file tidak didukung');
  if (body.action === 'sign') {
    if (!(Number(body.size) > 0 && Number(body.size) <= type[1] * 1048576)) throw new HttpError(400, `Ukuran maksimal ${type[1]} MB`);
    const path = `${folder}/${crypto.randomUUID()}.${type[0]}`;
    const data = check(await client.storage.from('media').createSignedUploadUrl(path));
    return { path, token: data!.token };
  }
  const path = String(body.path);
  const file = path.slice(folder.length + 1);
  if (body.action !== 'commit' || !path.startsWith(folder + '/') || !/^[0-9a-f-]{36}\.[a-z0-9]+$/.test(file)) throw new HttpError(400, 'Permintaan tidak valid');
  const list = check(await client.storage.from('media').list(folder, { search: file }));
  const found: any = list?.find((f) => f.name === file);
  if (!found) throw new HttpError(400, 'File belum terunggah');
  const url = client.storage.from('media').getPublicUrl(path).data.publicUrl;
  const asset = check(await client.from('invitation_assets').insert({
    invitation_id: invitationId, template_id: templateId, kind: body.kind, path, url,
    name: str(body.name, 'Nama file', 200), mime, size_bytes: found.metadata?.size ?? 0,
  }).select().single());
  return { asset };
});
