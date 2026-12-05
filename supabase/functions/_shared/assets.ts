import type { SupabaseClient } from 'npm:@supabase/supabase-js@2';
import { check } from './http.ts';

/** Menyalin media yang dirujuk template ke folder undangan agar setiap undangan memiliki asetnya sendiri. */
export async function cloneAssets(client: SupabaseClient, config: unknown, invitationId: string) {
  const prefix = client.storage.from('media').getPublicUrl('x').data.publicUrl.slice(0, -1);
  let text = JSON.stringify(config);
  const assets: any[] = check(await client.from('invitation_assets').select('*').is('invitation_id', null))!;
  const copied: any[] = [];
  for (const a of assets) {
    if (!a.url.startsWith(prefix) || !text.includes(JSON.stringify(a.url))) continue;
    const path = `invitations/${invitationId}/${a.path.split('/').pop()}`;
    const res = await client.storage.from('media').copy(a.path, path);
    if (res.error) { await removeFiles(client, copied.map((c) => c.path)); throw res.error; }
    const url = prefix + path;
    text = text.split(JSON.stringify(a.url)).join(JSON.stringify(url));
    copied.push({ invitation_id: invitationId, kind: a.kind, path, url, name: a.name, mime: a.mime, size_bytes: a.size_bytes });
  }
  return { config: JSON.parse(text), copied };
}
export async function removeFiles(client: SupabaseClient, paths: string[]) {
  if (paths.length) await client.storage.from('media').remove(paths);
}
