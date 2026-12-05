import type { SupabaseClient } from 'npm:@supabase/supabase-js@2';
import { check, HttpError, sha256 } from './http.ts';

/** Memastikan sesi masih berlaku DAN token induknya belum dicabut/kedaluwarsa. */
export async function readSession(client: SupabaseClient, session: unknown) {
  if (typeof session !== 'string' || session.length > 100) throw new HttpError(401, 'Sesi tidak valid');
  const row: any = check(await client.from('sender_sessions')
    .select('expires_at, invitation_access_tokens(invitation_id, expires_at, revoked_at)')
    .eq('session_hash', await sha256(session)).maybeSingle());
  const token = row?.invitation_access_tokens;
  const now = Date.now();
  if (!token || token.revoked_at || Date.parse(token.expires_at) <= now || Date.parse(row.expires_at) <= now)
    throw new HttpError(401, 'Sesi berakhir. Masukkan access token kembali.');
  return { invitationId: token.invitation_id as string, expiresAt: row.expires_at as string };
}

export async function senderInvitations(client: SupabaseClient, invitationId: string) {
  const inv: any = check(await client.from('invitations')
    .select('slug, title, event_type, status, invitation_settings(share_message)').eq('id', invitationId).single());
  const settings = Array.isArray(inv.invitation_settings) ? inv.invitation_settings[0] : inv.invitation_settings;
  return [{ slug: inv.slug, title: inv.title, eventType: inv.event_type, published: inv.status === 'published', shareMessage: settings?.share_message ?? '{link}' }];
}
