import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { root, worker, env } from './harness.mjs';
export { TEST_ADMIN, TEST_PW, TEST_CODE } from './harness.mjs';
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
