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
async function auth(env, req) {
  const h = req.headers.get('Authorization') || '';
  const m = h.match(/^Bearer\s+(.+)$/i); if (!m) return null;
  const s = await env.DB.prepare('SELECT user_id,expires_at FROM sessions WHERE token=?').bind(m[1]).first();
  if (!s || s.expires_at < Date.now()) return null;
  return await env.DB.prepare('SELECT * FROM users WHERE id=?').bind(s.user_id).first();
}
function counts(dataStr) {
  let tasks = []; try { const d = JSON.parse(dataStr || '{}'); tasks = Array.isArray(d.tasks) ? d.tasks : []; } catch (e) {}
  const now = Date.now(); let total = 0, done = 0, overdue = 0;
  for (const t of tasks) { if (!t || t.st === 'inbox') continue; total++; if (t.st === 'done') done++; else if (t.due && Date.parse(t.due) < now) overdue++; }
  return { total, done, overdue };
}
// ---- limits on wrong tries. Keys hold keyed hashes only, never a name or an address. ----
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
async function take(env, rules) {
  const now = Date.now();
  for (let i = 0; i < rules.length; i++) {
    const { k, max, ms } = rules[i];
    const row = await env.DB.prepare('INSERT INTO limits(k,n,until) VALUES(?1,1,?2) ON CONFLICT(k) DO UPDATE SET n=CASE WHEN until<=?3 THEN 1 ELSE n+1 END, until=CASE WHEN until<=?3 OR n+1=?4 THEN ?2 ELSE until END RETURNING n,until').bind(k, now + ms, now, max).first();
    if (row.n > max) { await refund(env, rules.slice(0, i)); return tooMany(row.until - now); }
  }
  return null;
}
function tooMany(ms) {
  const m = Math.max(1, Math.ceil(ms / MIN)), h = Math.ceil(m / 60), t = m > 90 ? h + ' hours' : m + (m === 1 ? ' minute' : ' minutes');
  const r = err(429, 'Too many wrong tries. Try again in ' + t + '.');
  r.headers.set('Retry-After', String(Math.max(1, Math.ceil(ms / 1000))));
  return r;
}
export default {
  async scheduled(event, env) { await env.DB.prepare('DELETE FROM limits WHERE until<=?').bind(Date.now()).run(); },
  async fetch(req, env) {
    const url = new URL(req.url);
    const p = url.pathname.replace(/\/+$/, '') || '/';
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    if (p === '/') return new Response('Due Sheet API. OK.', { headers: Object.assign({ 'Content-Type': 'text/plain' }, cors) });
    try {
      if (p === '/api/public' && req.method === 'GET') { const open = await cfg(env, 'admin_open'); return j({ adminOpen: open === '1' }); }
      if (p === '/api/signup' && req.method === 'POST') {
        const b = await req.json().catch(() => ({}));
        const name = (b.name || '').trim(), pw = b.password || '';
        if (!name) return err(400, 'Choose a name.');
        if (pw.length < 6) return err(400, 'Use at least 6 characters.');
        const name_lc = name.toLowerCase();
        if (await env.DB.prepare('SELECT id FROM users WHERE name_lc=?').bind(name_lc).first()) return err(409, 'That name is taken.');
        let role = 'student';
        if (b.adminCode) {
          if (await cfg(env, 'admin_open') !== '1') return err(403, 'Admin creation is closed.');
          const gs = await cfg(env, 'gate_salt'), gh = await cfg(env, 'gate_hash');
          const rules = [{ k: 'code:' + await hid(env, 'net|' + network(req)), max: 5, ms: HOUR }, { k: 'code:all', max: 20, ms: 24 * HOUR }];
          const stop = await take(env, rules); if (stop) return stop;
          if (!safeEq(await pbkdf2(b.adminCode, gs, 100000), gh)) return err(403, 'Wrong admin code.');
          await refund(env, rules);
          role = 'admin';
        }
        const iter = parseInt(await cfg(env, 'pw_iter') || '100000', 10);
        const salt = b64(crypto.getRandomValues(new Uint8Array(16)));
        const hash = await pbkdf2(pw, salt, iter);
        const id = rid(9, 'u_'), now = Date.now();
        await env.DB.prepare('INSERT INTO users(id,name,name_lc,email,role,pw_hash,pw_salt,pw_iter,created_at,last_active) VALUES(?,?,?,?,?,?,?,?,?,?)').bind(id, name, name_lc, b.email || null, role, hash, salt, iter, now, now).run();
        await env.DB.prepare('INSERT INTO state(user_id,data,updated_at) VALUES(?,?,?)').bind(id, '{}', now).run();
        const tk = rid(32);
        await env.DB.prepare('INSERT INTO sessions(token,user_id,created_at,expires_at) VALUES(?,?,?,?)').bind(tk, id, now, now + 60 * 864e5).run();
        return j({ token: tk, user: { id, name, role } });
      }
      if (p === '/api/login' && req.method === 'POST') {
        const b = await req.json().catch(() => ({}));
        const name = (b.name || '').trim(), pw = b.password || '';
        const name_lc = name.toLowerCase(), net = await hid(env, 'net|' + network(req));
        const rules = [{ k: await pairKey(env, name_lc) + net, max: 5, ms: 15 * MIN }, { k: 'net:' + net, max: 50, ms: 15 * MIN }, { k: await nameKey(env, name_lc), max: 30, ms: HOUR }];
        const stop = await take(env, rules); if (stop) return stop;
        const u = await env.DB.prepare('SELECT * FROM users WHERE name_lc=?').bind(name_lc).first();
        if (!u) return err(401, 'Wrong name or password.');
        if (!safeEq(await pbkdf2(pw, u.pw_salt, u.pw_iter), u.pw_hash)) return err(401, 'Wrong name or password.');
        await refund(env, rules);
        await env.DB.prepare('DELETE FROM limits WHERE k=?').bind(rules[0].k).run();
        const now = Date.now(), tk = rid(32);
        await env.DB.prepare('INSERT INTO sessions(token,user_id,created_at,expires_at) VALUES(?,?,?,?)').bind(tk, u.id, now, now + 60 * 864e5).run();
        await env.DB.prepare('UPDATE users SET last_active=? WHERE id=?').bind(now, u.id).run();
        return j({ token: tk, user: { id: u.id, name: u.name, role: u.role } });
      }
      const me = await auth(env, req);
      if (!me) return err(401, 'Please sign in again.');
      if (p === '/api/logout' && req.method === 'POST') {
        const t = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');
        await env.DB.prepare('DELETE FROM sessions WHERE token=?').bind(t).run();
        return j({ ok: true });
      }
      if (p === '/api/me' && req.method === 'GET') return j({ user: { id: me.id, name: me.name, role: me.role, email: me.email } });
      if (p === '/api/state' && req.method === 'GET') {
        const now = Date.now();
        await env.DB.prepare('UPDATE users SET last_active=? WHERE id=?').bind(now, me.id).run();
        const s = await env.DB.prepare('SELECT data FROM state WHERE user_id=?').bind(me.id).first();
        return j({ data: s ? s.data : '{}' });
      }
      if (p === '/api/state' && req.method === 'PUT') {
        const b = await req.json().catch(() => ({}));
        const data = typeof b.data === 'string' ? b.data : JSON.stringify(b.data || {});
        if (data.length > 2000000) return err(413, 'Too much data.');
        const now = Date.now();
        await env.DB.prepare('INSERT INTO state(user_id,data,updated_at) VALUES(?,?,?) ON CONFLICT(user_id) DO UPDATE SET data=excluded.data, updated_at=excluded.updated_at').bind(me.id, data, now).run();
        await env.DB.prepare('UPDATE users SET last_active=? WHERE id=?').bind(now, me.id).run();
        return j({ ok: true });
      }
      if (p.indexOf('/api/admin/') === 0) {
        if (me.role !== 'admin') return err(403, 'Admins only.');
        if (p === '/api/admin/users' && req.method === 'GET') {
          const rs = await env.DB.prepare('SELECT u.id,u.name,u.email,u.role,u.created_at,u.last_active,s.data FROM users u LEFT JOIN state s ON s.user_id=u.id ORDER BY u.created_at').all();
          return j({ users: (rs.results || []).map(r => ({ id: r.id, name: r.name, email: r.email, role: r.role, created_at: r.created_at, last_active: r.last_active, counts: counts(r.data) })) });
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
            const np = b.newPassword || ''; if (np.length < 6) return err(400, 'New password needs 6+ characters.');
            const iter = parseInt(await cfg(env, 'pw_iter') || '100000', 10);
            const salt = b64(crypto.getRandomValues(new Uint8Array(16))), hash = await pbkdf2(np, salt, iter);
            await env.DB.prepare('UPDATE users SET pw_hash=?, pw_salt=?, pw_iter=? WHERE id=?').bind(hash, salt, iter, id).run();
            await env.DB.prepare('DELETE FROM sessions WHERE user_id=?').bind(id).run();
            await env.DB.prepare('DELETE FROM limits WHERE k=? OR k LIKE ?').bind(await nameKey(env, target.name_lc), await pairKey(env, target.name_lc) + '%').run();
            return j({ ok: true });
          }
          if (sub === '' && req.method === 'DELETE') {
            if (id === me.id) return err(400, 'You cannot delete your own account.');
            await env.DB.prepare('DELETE FROM users WHERE id=?').bind(id).run();
            await env.DB.prepare('DELETE FROM state WHERE user_id=?').bind(id).run();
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
