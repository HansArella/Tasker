// The real Worker code on in-memory SQLite, built from server/schema.sql.
import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import crypto from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
export const root=path.join(path.dirname(fileURLToPath(import.meta.url)),'..');
const src=fs.readFileSync(path.join(root,'server/worker.js'),'utf8');
export const worker=(await import('data:text/javascript;base64,'+Buffer.from(src).toString('base64'))).default;
// throwaway test credentials, nothing to do with the live ones
export const TEST_ADMIN='TestAdmin',TEST_PW='test-admin-pw';
const mk=pw=>{const s=crypto.randomBytes(16);return{salt:s.toString('base64'),hash:crypto.pbkdf2Sync(pw,s,100000,32,'sha256').toString('base64')}};
export const db=new DatabaseSync(':memory:');
db.exec(fs.readFileSync(path.join(root,'server/schema.sql'),'utf8'));
const ad=mk(TEST_PW),seed={admin:{id:'u_test',name:TEST_ADMIN,name_lc:'testadmin',email:'admin@example.com',pw_hash:ad.hash,pw_salt:ad.salt}};
for(const [k,v] of [['pw_iter','100000']]) db.prepare('INSERT INTO config VALUES(?,?)').run(k,v);
const a=seed.admin,now=Date.now();
db.prepare('INSERT INTO users VALUES(?,?,?,?,?,?,?,?,?,?)').run(a.id,a.name,a.name_lc,a.email,'admin',a.pw_hash,a.pw_salt,100000,now,now);
db.prepare('INSERT INTO state VALUES(?,?,?)').run(a.id,'{}',now);
class Stmt{constructor(d,s){this.d=d;this.s=s;this.a=[]}bind(...a){this.a=a;return this}
 async first(){const r=this.d.prepare(this.s).get(...this.a);return r===undefined?null:r}
 async all(){return {results:this.d.prepare(this.s).all(...this.a)}}
 async run(){this.d.prepare(this.s).run(...this.a);return{success:true}}}
export const env={DB:{prepare:s=>new Stmt(db,s)}};
// sign-up only makes students, so tests promote an account in the database
export const makeAdmin=id=>db.prepare("UPDATE users SET role='admin' WHERE id=?").run(id);
