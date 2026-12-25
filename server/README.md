# Due Sheet backend

A Cloudflare Worker (`worker.js`) on top of a D1 database (`duesheet`).

- **Live API:** https://api.duesheet.workers.dev
- **Binding:** `DB` → D1 database `duesheet`
- **Auth:** name + password. The server stores only a PBKDF2 hash of each password, never the password itself. Login returns a bearer token kept per device.
- **Admin:** created by signing up with the secret admin code. The code is not in this repo; only a PBKDF2 hash of it lives in the `config` table in D1. `POST /api/admin/seal` permanently closes new-admin creation.

No secrets live in this repo. Passwords, the admin code hash and all data live in D1.

## Endpoints
- `GET /api/public` → `{ adminOpen }`
- `POST /api/signup` `{ name, password, adminCode?, email? }` → `{ token, user }`
- `POST /api/login` `{ name, password }` → `{ token, user }`
- `POST /api/logout`
- `GET /api/me`
- `GET /api/state` → `{ data }` · `PUT /api/state` `{ data }`
- `GET /api/admin/users` → list with done/overdue counts
- `GET /api/admin/user/:id/state` → read-only view-as
- `POST /api/admin/user/:id/reset` `{ newPassword }`
- `DELETE /api/admin/user/:id`
- `POST /api/admin/seal`

## Redeploy
Upload `worker.js` as a module Worker named `api` with the `DB` D1 binding, then enable its workers.dev subdomain. (Done from the Cloudflare dashboard, `wrangler`, or the API.)
