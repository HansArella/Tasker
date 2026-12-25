import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { root, worker, env } from './harness.mjs';
export { TEST_ADMIN, TEST_PW, TEST_CODE } from './harness.mjs';
const API_PORT=+process.env.API_PORT||8777,WEB_PORT=+process.env.WEB_PORT||8099;
// /old.html is the last page from before the server version, so tests can make real old data
const old=()=>execSync('git show 9eb7bbd:index.html',{cwd:root,maxBuffer:1e8});
http.createServer(async(req,res)=>{try{
 const chunks=[];for await(const c of req)chunks.push(c);const body=Buffer.concat(chunks);
 const headers=new Headers();for(const[k,v]of Object.entries(req.headers))if(typeof v==='string')headers.set(k,v);
 const request=new Request('http://127.0.0.1:8777'+req.url,{method:req.method,headers,body:(req.method==='GET'||req.method==='HEAD')?undefined:body});
 const resp=await worker.fetch(request,env);const buf=Buffer.from(await resp.arrayBuffer());
 const h={};resp.headers.forEach((v,k)=>h[k]=v);res.writeHead(resp.status,h);res.end(buf);
}catch(e){res.writeHead(500);res.end(String(e))}}).listen(API_PORT,'127.0.0.1',()=>{});
const MIME={'.html':'text/html','.js':'text/javascript','.json':'application/json','.svg':'image/svg+xml','.png':'image/png'};
http.createServer((q,r)=>{const site=path.join(root,'docs'),u=decodeURIComponent(q.url.split('?')[0]);if(u==='/old.html'){r.writeHead(200,{'Content-Type':'text/html'});return r.end(old())}const f=path.join(site,path.normalize(u==='/'?'/index.html':u));if(!f.startsWith(site)||!fs.existsSync(f)){r.writeHead(404);return r.end()}
 let b=fs.readFileSync(f);if(f.endsWith('index.html'))b=b.toString().replaceAll('https://api.duesheet.workers.dev','http://127.0.0.1:'+API_PORT);r.writeHead(200,{'Content-Type':MIME[path.extname(f)]||'application/octet-stream'});r.end(b)}).listen(WEB_PORT,'127.0.0.1');
