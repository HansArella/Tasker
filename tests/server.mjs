import http from 'node:http';
import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import crypto from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root=path.join(path.dirname(fileURLToPath(import.meta.url)),'..');
const src=fs.readFileSync(path.join(root,'server/worker.js'),'utf8');
const worker=(await import('data:text/javascript;base64,'+Buffer.from(src).toString('base64'))).default;
// throwaway test credentials, nothing to do with the live ones
export const TEST_ADMIN='TestAdmin',TEST_PW='test-admin-pw',TEST_CODE='test-admin-code';
const mk=pw=>{const s=crypto.randomBytes(16);return{salt:s.toString('base64'),hash:crypto.pbkdf2Sync(pw,s,100000,32,'sha256').toString('base64')}};
const db=new DatabaseSync(':memory:');
db.exec(`CREATE TABLE users(id TEXT PRIMARY KEY,name TEXT,name_lc TEXT UNIQUE,email TEXT,role TEXT,pw_hash TEXT,pw_salt TEXT,pw_iter INTEGER,created_at INTEGER,last_active INTEGER);
CREATE TABLE state(user_id TEXT PRIMARY KEY,data TEXT,updated_at INTEGER);
CREATE TABLE sessions(token TEXT PRIMARY KEY,user_id TEXT,created_at INTEGER,expires_at INTEGER);
CREATE TABLE config(k TEXT PRIMARY KEY,v TEXT);`);
const ad=mk(TEST_PW),seed={gate:mk(TEST_CODE),admin:{id:'u_test',name:TEST_ADMIN,name_lc:'testadmin',email:'admin@example.com',pw_hash:ad.hash,pw_salt:ad.salt}};
for(const [k,v] of [['pw_iter','100000'],['admin_open','1'],['gate_salt',seed.gate.salt],['gate_hash',seed.gate.hash]]) db.prepare('INSERT INTO config VALUES(?,?)').run(k,v);
const a=seed.admin,now=Date.now();
db.prepare('INSERT INTO users VALUES(?,?,?,?,?,?,?,?,?,?)').run(a.id,a.name,a.name_lc,a.email,'admin',a.pw_hash,a.pw_salt,100000,now,now);
db.prepare('INSERT INTO state VALUES(?,?,?)').run(a.id,'{}',now);
class Stmt{constructor(d,s){this.d=d;this.s=s;this.a=[]}bind(...a){this.a=a;return this}
 async first(){const r=this.d.prepare(this.s).get(...this.a);return r===undefined?null:r}
 async all(){return {results:this.d.prepare(this.s).all(...this.a)}}
 async run(){this.d.prepare(this.s).run(...this.a);return{success:true}}}
const env={DB:{prepare:s=>new Stmt(db,s)}};
http.createServer(async(req,res)=>{try{
 const chunks=[];for await(const c of req)chunks.push(c);const body=Buffer.concat(chunks);
 const headers=new Headers();for(const[k,v]of Object.entries(req.headers))if(typeof v==='string')headers.set(k,v);
 const request=new Request('http://127.0.0.1:8777'+req.url,{method:req.method,headers,body:(req.method==='GET'||req.method==='HEAD')?undefined:body});
 const resp=await worker.fetch(request,env);const buf=Buffer.from(await resp.arrayBuffer());
 const h={};resp.headers.forEach((v,k)=>h[k]=v);res.writeHead(resp.status,h);res.end(buf);
}catch(e){res.writeHead(500);res.end(String(e))}}).listen(8777,'127.0.0.1',()=>{});
const MIME={'.html':'text/html','.js':'text/javascript','.json':'application/json','.svg':'image/svg+xml','.png':'image/png'};
http.createServer((q,r)=>{const u=decodeURIComponent(q.url.split('?')[0]),f=path.join(root,path.normalize(u==='/'?'/index.html':u));if(!f.startsWith(root)||!fs.existsSync(f)){r.writeHead(404);return r.end()}
 let b=fs.readFileSync(f);if(f.endsWith('index.html'))b=b.toString().replaceAll('https://api.duesheet.workers.dev','http://127.0.0.1:8777');r.writeHead(200,{'Content-Type':MIME[path.extname(f)]||'application/octet-stream'});r.end(b)}).listen(8099,'127.0.0.1');
