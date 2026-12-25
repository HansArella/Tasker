// Due Sheet API — Cloudflare Worker (module). Binding: DB (D1).
const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE,OPTIONS',
  'Access-Control-Allow-Headers': 'Authorization,Content-Type',
  'Access-Control-Max-Age': '86400'
};
const enc = new TextEncoder();
function j(obj, status) { return new Response(JSON.stringify(obj), { status: status || 200, headers: Object.assign({ 'Content-Type': 'application/json' }, cors) }); }
function err(status, msg) { return j({ error: msg }, status); }
function b64(bytes) { let s = ''; const u = new Uint8Array(bytes); for (let i = 0; i < u.length; i++) s += String.fromCharCode(u[i]); return btoa(s); }
function ub64(s) { const bin = atob(s); const u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return u; }
async function pbkdf2(pw, saltB64, iter) {
  const key = await crypto.subtle.importKey('raw', enc.encode(pw), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: ub64(saltB64), iterations: iter }, key, 256);
  return b64(bits);
}
function safeEq(a, b) { if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false; let r = 0; for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i); return r === 0; }
function rid(n, pre) { const u = new Uint8Array(n); crypto.getRandomValues(u); return (pre || '') + b64(u).replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, ''); }
async function cfg(env, k) { const r = await env.DB.prepare('SELECT v FROM config WHERE k=?').bind(k).first(); return r ? r.v : null; }
// One trip to the database: it can be on another continent, so every extra query is felt.
async function auth(env, req, withData) {
  const m = (req.headers.get('Authorization') || '').match(/^Bearer\s+(.+)$/i); if (!m) return null;
  return await env.DB.prepare(`SELECT u.*, t.user_id IS NOT NULL AS temp${withData ? ', d.data' : ''} FROM sessions s JOIN users u ON u.id=s.user_id LEFT JOIN temp_passwords t ON t.user_id=u.id${withData ? ' LEFT JOIN state d ON d.user_id=u.id' : ''} WHERE s.token=? AND s.expires_at>=?`).bind(m[1], Date.now()).first();
}
// Notes when someone was last here, at most every 5 minutes and without making them wait.
async function seen(env, ctx, me) {
  const now = Date.now(); if (now - (me.last_active || 0) < 5 * 60e3) return;
  const p = env.DB.prepare('UPDATE users SET last_active=? WHERE id=?').bind(now, me.id).run();
  if (ctx && ctx.waitUntil) ctx.waitUntil(p); else await p;
}
const text = v => typeof v === 'string' ? v : '';
async function newHash(env, pw) {
  const iter = parseInt(await cfg(env, 'pw_iter') || '100000', 10), salt = b64(crypto.getRandomValues(new Uint8Array(16)));
  return { iter, salt, hash: await pbkdf2(pw, salt, iter) };
}
// Only opens a session while the password that was checked is still the current one, so a reset in between wins.
async function openSession(env, id, hash) {
  const now = Date.now();
  const s = await env.DB.prepare('INSERT INTO sessions(token,user_id,created_at,expires_at) SELECT ?,id,?,? FROM users WHERE id=? AND pw_hash=? RETURNING token').bind(rid(32), now, now + 60 * 864e5, id, hash).first();
  if (!s) return null;
  await env.DB.prepare('DELETE FROM sessions WHERE user_id=?1 AND token NOT IN (SELECT token FROM sessions WHERE user_id=?1 ORDER BY created_at DESC, rowid DESC LIMIT ?2)').bind(id, MAX_SESSIONS).run();
  return s.token;
}
const MAX_SESSIONS = 10, MAX_STATE = 1000000;
// Task counts are worked out inside the database: one odd or huge list cannot break or slow the page for everyone.
// CASE keeps SQLite from reading JSON that is not there. ?1 is now, as a Julian day.
const LIST_USERS = `SELECT id,name,email,role,created_at,last_active,
  CASE WHEN list IS NULL THEN 0 ELSE (SELECT COUNT(*) FROM json_each(list) WHERE CASE WHEN type='object' THEN json_extract(value,'$.st') IS NOT 'inbox' END) END AS total,
  CASE WHEN list IS NULL THEN 0 ELSE (SELECT COUNT(*) FROM json_each(list) WHERE CASE WHEN type='object' THEN json_extract(value,'$.st') IS 'done' END) END AS done,
  CASE WHEN list IS NULL THEN 0 ELSE (SELECT COUNT(*) FROM json_each(list) WHERE CASE WHEN type='object' AND json_type(value,'$.due')='text' THEN coalesce(json_extract(value,'$.st'),'') NOT IN ('inbox','done') AND julianday(json_extract(value,'$.due'))<?1 END) END AS overdue
  FROM (SELECT u.*, CASE WHEN json_valid(s.data) THEN CASE WHEN json_type(s.data,'$.tasks')='array' THEN json_extract(s.data,'$.tasks') END END AS list
    FROM users u LEFT JOIN state s ON s.user_id=u.id) ORDER BY created_at`;
// ---- limits on wrong tries and new accounts. Keys hold keyed hashes only, never a name or an address. ----
const MIN = 60e3, HOUR = 60 * MIN;
let limitKey = null;
async function hid(env, s) {
  if (!limitKey) {
    await env.DB.prepare('INSERT OR IGNORE INTO config(k,v) VALUES(?,?)').bind('limit_key', rid(32)).run();
    limitKey = await crypto.subtle.importKey('raw', enc.encode(await cfg(env, 'limit_key')), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  }
  return Array.from(new Uint8Array(await crypto.subtle.sign('HMAC', limitKey, enc.encode(s)))).slice(0, 16).map(x => x.toString(16).padStart(2, '0')).join('');
}
function network(req) { // IPv6 users own a whole /64, so count that as one network
  const ip = req.headers.get('CF-Connecting-IP') || 'unknown';
  if (ip.indexOf(':') < 0) return ip;
  const [a, b] = ip.toLowerCase().split('::'), head = a ? a.split(':') : [], tail = b ? b.split(':') : [];
  const all = b === undefined ? head : head.concat(Array(Math.max(0, 8 - head.length - tail.length)).fill('0'), tail);
  return all.slice(0, 4).map(x => parseInt(x, 16).toString(16)).join(':');
}
const nameKey = async (env, name_lc) => 'name:' + await hid(env, 'name|' + name_lc);
const pairKey = async (env, name_lc) => 'pair:' + await hid(env, 'name|' + name_lc) + ':';
const refund = (env, rules) => Promise.all(rules.map(r => env.DB.prepare('UPDATE limits SET n=n-1 WHERE k=? AND n>0').bind(r.k).run()));
// Counts the try before the password is checked, so guesses sent together cannot slip through. Call refund() if it was right.
async function take(env, rules) { // a rule's msg replaces the usual text
  const now = Date.now();
  for (let i = 0; i < rules.length; i++) {
    const { k, max, ms, msg } = rules[i];
    const row = await env.DB.prepare('INSERT INTO limits(k,n,until) VALUES(?1,1,?2) ON CONFLICT(k) DO UPDATE SET n=CASE WHEN until<=?3 THEN 1 ELSE n+1 END, until=CASE WHEN until<=?3 OR n+1=?4 THEN ?2 ELSE until END RETURNING n,until').bind(k, now + ms, now, max).first();
    if (row.n > max) { await refund(env, rules.slice(0, i)); return tooMany(row.until - now, msg); }
  }
  return null;
}
function tooMany(ms, msg) {
  const m = Math.max(1, Math.ceil(ms / MIN)), h = Math.ceil(m / 60), t = m > 90 ? h + ' hours' : m + (m === 1 ? ' minute' : ' minutes');
  const r = err(429, (msg || 'Too many wrong tries.') + ' Try again in ' + t + '.');
  r.headers.set('Retry-After', String(Math.max(1, Math.ceil(ms / 1000))));
  return r;
}
const pwRules = async (env, req, name_lc) => {
  const net = await hid(env, 'net|' + network(req));
  return [{ k: await pairKey(env, name_lc) + net, max: 5, ms: 15 * MIN }, { k: 'net:' + net, max: 50, ms: 15 * MIN }, { k: await nameKey(env, name_lc), max: 30, ms: HOUR }];
};
const clearPair = (env, rules) => env.DB.prepare('DELETE FROM limits WHERE k=?').bind(rules[0].k).run();
export default {
  async scheduled(event, env) {
    await env.DB.prepare('DELETE FROM limits WHERE until<=?').bind(Date.now()).run();
    await env.DB.prepare('DELETE FROM sessions WHERE expires_at<=?').bind(Date.now()).run();
  },
  async fetch(req, env, ctx) {
    const url = new URL(req.url);
    const p = url.pathname.replace(/\/+$/, '') || '/';
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    if (p === '/') return new Response('Due Sheet API. OK.', { headers: Object.assign({ 'Content-Type': 'text/plain' }, cors) });
    try {
      if (p === '/api/public' && req.method === 'GET') { const open = await cfg(env, 'admin_open'); return j({ adminOpen: open === '1' }); }
      if (p === '/api/signup' && req.method === 'POST') {
        const b = await req.json().catch(() => ({}));
        const name = text(b.name).trim(), pw = text(b.password), email = text(b.email).trim();
        if (!name) return err(400, 'Choose a name.');
        if (name.length > 60) return err(400, 'Use a name of at most 60 characters.');
        if (pw.length < 6) return err(400, 'Use at least 6 characters.');
        if (pw.length > 200) return err(400, 'Use at most 200 characters.');
        if (email.length > 254) return err(400, 'That email address is too long.');
        const name_lc = name.toLowerCase();
        if (await env.DB.prepare('SELECT id FROM users WHERE name_lc=?').bind(name_lc).first()) return err(409, 'That name is taken.');
        let role = 'student';
        if (b.adminCode) {
          if (await cfg(env, 'admin_open') !== '1') return err(403, 'Admin creation is closed.');
          const gs = await cfg(env, 'gate_salt'), gh = await cfg(env, 'gate_hash');
          const rules = [{ k: 'code:' + await hid(env, 'net|' + network(req)), max: 5, ms: HOUR }, { k: 'code:all', max: 20, ms: 24 * HOUR }];
          const stop = await take(env, rules); if (stop) return stop;
          if (!safeEq(await pbkdf2(text(b.adminCode), gs, 100000), gh)) return err(403, 'Wrong admin code.');
          await refund(env, rules);
          role = 'admin';
        }
        const full = await take(env, [
          { k: 'signup:' + await hid(env, 'net|' + network(req)), max: 40, ms: HOUR, msg: 'Too many new accounts from this network.' },
          { k: 'signup:all', max: 200, ms: 24 * HOUR, msg: 'Too many new accounts today.' }]);
        if (full) return full;
        const { iter, salt, hash } = await newHash(env, pw);
        const id = rid(9, 'u_'), now = Date.now();
        await env.DB.prepare('INSERT INTO users(id,name,name_lc,email,role,pw_hash,pw_salt,pw_iter,created_at,last_active) VALUES(?,?,?,?,?,?,?,?,?,?)').bind(id, name, name_lc, email || null, role, hash, salt, iter, now, now).run();
        await env.DB.prepare('INSERT INTO state(user_id,data,updated_at) VALUES(?,?,?)').bind(id, '{}', now).run();
        return j({ token: await openSession(env, id, hash), user: { id, name, role } });
      }
      if (p === '/api/login' && req.method === 'POST') {
        const b = await req.json().catch(() => ({}));
        const name_lc = text(b.name).trim().toLowerCase(), pw = text(b.password);
        const rules = await pwRules(env, req, name_lc);
        const stop = await take(env, rules); if (stop) return stop;
        const u = await env.DB.prepare('SELECT * FROM users WHERE name_lc=?').bind(name_lc).first();
        if (!u) return err(401, 'Wrong name or password.');
        if (!safeEq(await pbkdf2(pw, u.pw_salt, u.pw_iter), u.pw_hash)) return err(401, 'Wrong name or password.');
        const tk = await openSession(env, u.id, u.pw_hash);
        if (!tk) return err(401, 'Wrong name or password.');
        await refund(env, rules); await clearPair(env, rules);
        await env.DB.prepare('UPDATE users SET last_active=? WHERE id=?').bind(Date.now(), u.id).run();
        const temp = await env.DB.prepare('SELECT 1 AS y FROM temp_passwords WHERE user_id=?').bind(u.id).first();
        return j({ token: tk, mustChange: !!temp, user: { id: u.id, name: u.name, role: u.role } });
      }
      const me = await auth(env, req, p === '/api/state' && req.method === 'GET');
      if (!me) return err(401, 'Please sign in again.');
      if (p === '/api/logout' && req.method === 'POST') {
        const t = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');
        await env.DB.prepare('DELETE FROM sessions WHERE token=?').bind(t).run();
        return j({ ok: true });
      }
      if (p === '/api/me' && req.method === 'GET') return j({ mustChange: !!me.temp, user: { id: me.id, name: me.name, role: me.role, email: me.email } });
      if (p === '/api/password' && req.method === 'POST') {
        const b = await req.json().catch(() => ({})), cur = text(b.current), pw = text(b.password);
        if (pw.length < 6) return err(400, 'Use at least 6 characters.');
        if (pw.length > 200) return err(400, 'Use at most 200 characters.');
        const rules = await pwRules(env, req, me.name_lc);
        const stop = await take(env, rules); if (stop) return stop;
        if (!safeEq(await pbkdf2(cur, me.pw_salt, me.pw_iter), me.pw_hash)) return err(403, 'That is not your current password.');
        await refund(env, rules); await clearPair(env, rules);
        if (pw === cur) return err(400, 'Choose a password that is different from the current one.');
        const n = await newHash(env, pw);
        const set = await env.DB.prepare('UPDATE users SET pw_hash=?, pw_salt=?, pw_iter=? WHERE id=? AND pw_hash=? RETURNING id').bind(n.hash, n.salt, n.iter, me.id, me.pw_hash).first();
        if (!set) return err(409, 'Your password was just changed somewhere else. Sign in again.');
        await env.DB.prepare('DELETE FROM temp_passwords WHERE user_id=?').bind(me.id).run();
        await env.DB.prepare('DELETE FROM sessions WHERE user_id=? AND token<>?').bind(me.id, req.headers.get('Authorization').replace(/^Bearer\s+/i, '')).run();
        return j({ ok: true });
      }
      if (me.temp) return err(403, 'Choose your own password first. Reload the page and sign in.');
      if (p === '/api/state' && req.method === 'GET') {
        await seen(env, ctx, me);
        return j({ data: me.data || '{}', user: { id: me.id, name: me.name, role: me.role } }); // who it is comes along, so opening the page takes one request
      }
      if (p === '/api/state' && req.method === 'PUT') {
        const b = await req.json().catch(() => ({}));
        const data = typeof b.data === 'string' ? b.data : JSON.stringify(b.data || {});
        if (data.length > MAX_STATE) return err(413, 'Too much data.');
        const now = Date.now();
        await env.DB.prepare('INSERT INTO state(user_id,data,updated_at) VALUES(?,?,?) ON CONFLICT(user_id) DO UPDATE SET data=excluded.data, updated_at=excluded.updated_at').bind(me.id, data, now).run();
        await seen(env, ctx, me);
        return j({ ok: true });
      }
      if (p.indexOf('/api/admin/') === 0) {
        if (me.role !== 'admin') return err(403, 'Admins only.');
        if (p === '/api/admin/users' && req.method === 'GET') {
          const rs = await env.DB.prepare(LIST_USERS).bind(Date.now() / 864e5 + 2440587.5).all();
          return j({ users: (rs.results || []).map(({ total, done, overdue, ...u }) => ({ ...u, counts: { total, done, overdue } })) });
        }
        const mm = p.match(/^\/api\/admin\/user\/([^/]+)(\/state|\/reset)?$/);
        if (mm) {
          const id = decodeURIComponent(mm[1]), sub = mm[2] || '';
          const target = await env.DB.prepare('SELECT * FROM users WHERE id=?').bind(id).first();
          if (!target) return err(404, 'No such user.');
          if (sub === '/state' && req.method === 'GET') {
            if (target.role === 'admin' && id !== me.id) return err(403, 'Only student tasks can be viewed.');
            const s = await env.DB.prepare('SELECT data FROM state WHERE user_id=?').bind(id).first();
            return j({ user: { id: target.id, name: target.name, role: target.role, email: target.email, last_active: target.last_active }, data: s ? s.data : '{}' });
          }
          if (sub === '/reset' && req.method === 'POST') {
            const b = await req.json().catch(() => ({}));
            const np = text(b.newPassword); if (np.length < 6) return err(400, 'New password needs 6+ characters.');
            if (np.length > 200) return err(400, 'Use at most 200 characters.');
            const { iter, salt, hash } = await newHash(env, np);
            // The admin knows this password, so the owner has to replace it at the next sign-in.
            if (id !== me.id) await env.DB.prepare('INSERT OR IGNORE INTO temp_passwords(user_id) VALUES(?)').bind(id).run();
            await env.DB.prepare('UPDATE users SET pw_hash=?, pw_salt=?, pw_iter=? WHERE id=?').bind(hash, salt, iter, id).run();
            await env.DB.prepare('DELETE FROM sessions WHERE user_id=?').bind(id).run();
            await env.DB.prepare('DELETE FROM limits WHERE k=? OR k LIKE ?').bind(await nameKey(env, target.name_lc), await pairKey(env, target.name_lc) + '%').run();
            return j({ ok: true });
          }
          if (sub === '' && req.method === 'DELETE') {
            if (id === me.id) return err(400, 'You cannot delete your own account.');
            await env.DB.prepare('DELETE FROM users WHERE id=?').bind(id).run();
            await env.DB.prepare('DELETE FROM state WHERE user_id=?').bind(id).run();
            await env.DB.prepare('DELETE FROM temp_passwords WHERE user_id=?').bind(id).run();
            await env.DB.prepare('DELETE FROM sessions WHERE user_id=?').bind(id).run();
            return j({ ok: true });
          }
        }
        if (p === '/api/admin/seal' && req.method === 'POST') {
          await env.DB.prepare('INSERT OR REPLACE INTO config(k,v) VALUES(?,?)').bind('admin_open', '0').run();
          return j({ ok: true, adminOpen: false });
        }
      }
      return err(404, 'Not found.');
    } catch (e) { return err(500, 'Server error: ' + String(e && e.message || e)); }
  }
};
