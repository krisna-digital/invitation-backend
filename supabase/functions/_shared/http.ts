import { createClient, type SupabaseClient } from 'npm:@supabase/supabase-js@2';

export class HttpError extends Error {
  constructor(public status: number, message: string, public details?: unknown) { super(message); }
}
const allowed = (Deno.env.get('ALLOWED_ORIGINS') ?? 'https://krisna-digital.github.io').split(',').map((s) => s.trim());

export const db = (): SupabaseClient =>
  createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });

export function serve(handler: (body: Record<string, any>, req: Request) => Promise<unknown>) {
  Deno.serve(async (req) => {
    const origin = req.headers.get('origin') ?? '';
    const headers = {
      'Access-Control-Allow-Origin': allowed.includes(origin) ? origin : allowed[0],
      'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Cache-Control': 'no-store', Vary: 'Origin',
    };
    const json = (status: number, data: unknown) => new Response(JSON.stringify(data), { status, headers: { ...headers, 'Content-Type': 'application/json' } });
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers });
    try {
      if (req.method !== 'POST') throw new HttpError(405, 'Gunakan metode POST');
      const raw = await req.text();
      if (raw.length > 600_000) throw new HttpError(413, 'Permintaan terlalu besar');
      let body;
      try { body = raw ? JSON.parse(raw) : {}; } catch { throw new HttpError(400, 'JSON tidak valid'); }
      if (!body || typeof body !== 'object') throw new HttpError(400, 'JSON tidak valid');
      return json(200, await handler(body, req));
    } catch (err) {
      if (err instanceof HttpError) return json(err.status, { error: err.message, details: err.details });
      console.error(err);
      return json(500, { error: 'Terjadi kesalahan server' });
    }
  });
}

export async function requireAdmin(req: Request) {
  const jwt = req.headers.get('authorization')?.replace(/^Bearer\s+/i, '');
  if (!jwt) throw new HttpError(401, 'Belum login');
  const client = db();
  const { data, error } = await client.auth.getUser(jwt);
  if (error || !data.user) throw new HttpError(401, 'Sesi tidak valid');
  const { data: profile } = await client.from('profiles').select('role').eq('id', data.user.id).maybeSingle();
  if (profile?.role !== 'admin') throw new HttpError(403, 'Akses khusus administrator');
  return { client, user: data.user };
}

export const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;
export function uuid(v: unknown, name: string): string {
  if (typeof v !== 'string' || !UUID.test(v)) throw new HttpError(400, `${name} tidak valid`);
  return v;
}
export function str(v: unknown, name: string, max: number, min = 1): string {
  const s = typeof v === 'string' ? v.trim() : '';
  if (s.length < min || s.length > max) throw new HttpError(400, `${name} wajib ${min}-${max} karakter`);
  return s;
}
export function check<T>(res: { data: T; error: any }): T {
  if (res.error) {
    if (res.error.code === '23505') throw new HttpError(409, 'Data sudah digunakan (slug harus unik)');
    if (res.error.code === '23503') throw new HttpError(400, 'Data terkait tidak ditemukan');
    throw res.error;
  }
  return res.data;
}
export async function sha256(s: string) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}
export function randomToken(prefix: string) {
  const bytes = crypto.getRandomValues(new Uint8Array(24));
  return `${prefix}_${btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')}`;
}
export async function limit(client: SupabaseClient, req: Request, name: string, max: number, seconds: number) {
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0].trim() || 'unknown';
  const ok = check(await client.rpc('hit_rate_limit', { p_bucket: `${name}:${await sha256(ip)}`, p_max: max, p_seconds: seconds }));
  if (!ok) throw new HttpError(429, 'Terlalu banyak percobaan. Coba lagi beberapa saat.');
}
