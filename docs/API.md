# Kontrak API (Edge Functions)
Basis: `POST {SUPABASE_URL}/functions/v1/{nama}`, body JSON, header `apikey`.
Fungsi admin juga memerlukan `Authorization: Bearer <JWT>` dari akun ber-role `admin`.
Galat: `{ "error": "pesan", "details": [] }` dengan status 400/401/403/404/405/409/413/429/500.

| Fungsi | Akses | Body | Respons |
|---|---|---|---|
| validate-sender-token | publik (10x/5 mnt/IP) | `{token}` | `{session, expiresAt, invitations}` |
| sender-validate-session | sesi | `{session}` | `{valid, expiresAt}` |
| sender-get-invitations | sesi | `{session}` | `{invitations:[{slug,title,eventType,published,shareMessage}]}` |
| viewer-get-invitation | publik | `{event}` | `{title, config}` (hanya versi terbit) |
| viewer-submit-rsvp | publik (8x/10 mnt/IP) | `{event,name,attending,guests,message}` | `{ok}` |
| create-access-token | admin | `{invitationId, days?, label?}` | `{id, token, expiresAt}` |
| revoke-access-token | admin | `{tokenId}` | `{ok}` |
| admin-create-invitation | admin | `{customerId, templateId?, title, slug, eventType?}` | `{id}` |
| admin-update-invitation | admin | `{target:"invitation"\|"template", id, config, revision}` | `{revision}`; 409 bila revisi usang |
| admin-publish-invitation | admin | `{id, action:"publish"\|"unpublish"}` | `{status, version?}` |
| admin-upload-asset | admin | `{action:"sign", kind, mime, size, invitationId?\|templateId?}` | `{path, token}` |
| | | `{action:"commit", kind, mime, path, name, invitationId?\|templateId?}` | `{asset}` |

Operasi CRUD lain dari Editor (pelanggan, template, metadata, RSVP) memakai Data API Supabase yang dibatasi RLS khusus admin.

## Parameter Viewer
`?event=<slug>&to=<nama tamu>` — nama tamu tidak disimpan dari URL, dirender sebagai teks biasa, maks. 100 karakter. (Bila tamu mengirim RSVP, nama yang ia isi pada formulir tersimpan.)
`?preview=1` — mode preview; hanya menerima `postMessage` dari `VITE_EDITOR_ORIGIN`.

## Format konfigurasi (versi 1)
```
{ version: 1,
  theme:   {primary, accent, background, text, headingFont, bodyFont},
  opening: {enabled, eyebrow, title, guestLabel, guestFallback, buttonText, bgImage},
  music:   {src, autoplay, loop, volume, showButton, position},
  settings:{smoothScroll, nav},
  sections:[{ id, type, name, visible, style{...}, animation{type,duration,delay,stagger},
              elements:[{id,type:"text"|"image"|"button",...,style{...}}],
              ornaments:[{id,builtin,src,x,y,size,rotation,opacity,layer,animation,color}],
              data{...khusus tipe} }] }
```
Definisi lengkap, nilai bawaan, dan `validateConfig` ada di `shared/config.js`.

## Database
profiles, customers, invitations, invitation_templates, invitation_contents (draft + revision), invitation_versions (snapshot terbit), invitation_assets, invitation_settings, invitation_access_tokens (hash SHA-256), sender_sessions, serta tambahan rsvps dan rate_limits.
