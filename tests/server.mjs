import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { root, worker, env } from './harness.mjs';
export { TEST_ADMIN, TEST_PW, makeAdmin } from './harness.mjs';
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
// for the offline tests: a new version of the site, files that fail, and a site that is down or slow
export const site={version:1,edit:{},fail:'',down:0,slow:0,hits:0};
http.createServer(async(q,r)=>{const u=decodeURIComponent(q.url.split('?')[0]);site.hits++;if(u==='/old.html'){r.writeHead(200,{'Content-Type':'text/html'});return r.end(old())}
 // the copy for offline use would answer in place of the pages that other tests change, so only SW=1 has it
 if(u==='/sw.js'&&!process.env.SW){r.writeHead(404);return r.end()}if(site.slow)await new Promise(x=>setTimeout(x,site.slow));const name=u==='/'?'index.html':u.slice(1),f=path.join(root,path.normalize('/'+name));if(site.down||site.fail===name){r.writeHead(site.down||500);return r.end()}
 if(!f.startsWith(root)||!fs.existsSync(f)||!fs.statSync(f).isFile()){r.writeHead(404,{'Content-Type':'text/html'});return r.end(process.env.SW?fs.readFileSync(path.join(root,'404.html')):'')}
 let b=fs.readFileSync(f);if(site.edit[name])b=site.edit[name](b.toString());if(name==='index.html')b=b.toString().replaceAll('https://api.duesheet.workers.dev','http://127.0.0.1:'+API_PORT);const etag='"'+site.version+'-'+name+'"';if(q.headers['if-none-match']===etag){r.writeHead(304,{ETag:etag});return r.end()}
 r.writeHead(200,{'Content-Type':MIME[path.extname(f)]||'application/octet-stream',...(process.env.SW?{ETag:etag,'Cache-Control':'no-cache'}:{})});r.end(b)}).listen(WEB_PORT,'127.0.0.1');
