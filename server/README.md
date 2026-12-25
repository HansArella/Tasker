# Due Sheet backend

A Cloudflare Worker (`worker.js`) on top of a D1 database (`duesheet`).

- **Live API:** https://api.duesheet.workers.dev
- **Binding:** `DB` → D1 database `duesheet`
- **Auth:** name + password. The server stores only a PBKDF2 hash of each password, never the password itself. Login returns a bearer token kept per device.
- **Admin:** created by signing up with the secret admin code. The code is not in this repo; only a PBKDF2 hash of it lives in the `config` table in D1. `POST /api/admin/seal` permanently closes new-admin creation.

No secrets live in this repo. Passwords, the admin code hash and all data live in D1.

## Limits on wrong tries
| What | Limit | Wait |
| --- | --- | --- |
| Password, one name on one network | 5 wrong | 15 minutes |
| Password, one network, any names | 50 wrong in 15 minutes | 15 minutes |
| Password, one name, any networks | 30 wrong in an hour | 1 hour |
| Admin code, one network | 5 wrong in an hour | 1 hour |
| Admin code, everyone together | 20 wrong in a day | 24 hours |
| New accounts, one network | 40 in an hour | 1 hour |
| New accounts, everyone together | 200 in a day | 24 hours |

A blocked try gets `429` with the wait time. A correct sign-in is not counted. An admin password reset clears the locks on that name. The `limits` table stores keyed hashes of names and networks, never the originals; the key is created on first use in `config` (`limit_key`). An hourly cron deletes finished rows and expired sessions.

An account keeps its 10 newest sessions. A saved task list can hold 1,000,000 characters. Names can have 60 characters, passwords 200.

## Where it runs
The database is in eastern North America. The Worker setting `placement: { region: "aws:us-east-1" }` runs the code next to it, so a request crosses the ocean once and not once per query.

## Endpoints
- `GET /api/public` → `{ adminOpen }`
- `POST /api/signup` `{ name, password, adminCode?, email? }` → `{ token, user }`
- `POST /api/login` `{ name, password }` → `{ token, user }`
- `POST /api/logout`
- `GET /api/me`
- `POST /api/password` `{ current, password }` changes your own password and ends your other sessions
- `GET /api/state` → `{ data, user }` · `PUT /api/state` `{ data }`
- `GET /api/admin/users` → list with done/overdue counts
- `GET /api/admin/user/:id/state` → read-only view-as (students, or yourself; `403` for other admins)
- `POST /api/admin/user/:id/reset` `{ newPassword }`. The password is temporary: login and `/api/me` return `mustChange: true`, and everything except changing the password and signing out answers `403` until the user picks their own
- `DELETE /api/admin/user/:id`
- `POST /api/admin/seal`

## Redeploy
Run `schema.sql` on D1 first (it only adds missing tables), because sign-in needs every table. Then upload `worker.js` as a module Worker named `api` with the `DB` D1 binding, then enable its workers.dev subdomain and set the cron trigger to `17 * * * *`. (Done from the Cloudflare dashboard, `wrangler`, or the API.)
