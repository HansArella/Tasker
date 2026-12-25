// The Mac app: sign-in, Gmail storage, backup, export and import. Needs `npm ci && npm run prepare-app` in desktop/.
// Run: node tests/desktop.mjs   (Linux without a screen: xvfb-run -a node tests/desktop.mjs)   APP=<path to the packaged binary> tests a finished build.
process.env.API_PORT='8784';process.env.WEB_PORT='8106';
import fs from 'node:fs';import os from 'node:os';import path from 'node:path';import http from 'node:http';import crypto from 'node:crypto';
import { createRequire } from 'node:module';import { execSync } from 'node:child_process';
const { root } = await import('./harness.mjs');await import('./server.mjs');
const { _electron } = createRequire(import.meta.url)(execSync('npm root -g').toString().trim()+'/playwright');
let pass=0,fail=0;const ok=(c,m)=>{c?pass++:fail++;console.log((c?'ok  ':'FAIL')+' '+m)};
const API='http://127.0.0.1:8784',desk=path.join(root,'desktop'),APP=process.env.APP;
// stand-in for Google's token and profile pages
const tokens=[];http.createServer(async(q,r)=>{let b='';for await(const c of q)b+=c;if(q.url==='/token')tokens.push(Object.fromEntries(new URLSearchParams(b)));r.setHeader('Content-Type','application/json');
 r.end(JSON.stringify(q.url==='/token'?{access_token:'ACCESS-SECRET',refresh_token:'REFRESH-SECRET',expires_in:1}:{emailAddress:'me@example.com'}))}).listen(8785,'127.0.0.1');
const launch=async dir=>{const log=[];const flags=['--user-data-dir='+dir,...(process.platform==='darwin'?['--use-mock-keychain']:['--no-sandbox','--password-store=basic'])];
 const app=await _electron.launch({...(APP?{executablePath:APP,args:flags}:{executablePath:createRequire(path.join(desk,'package.json'))('electron'),args:[desk,...flags]}),env:{...process.env,DS_TEST:'1',DS_AUTH_URL:'http://127.0.0.1:8785/auth',DS_TOKEN_URL:'http://127.0.0.1:8785/token',DS_PROFILE_URL:'http://127.0.0.1:8785/profile'}});
 app.process().stdout.on('data',d=>log.push(String(d)));const c=app.context();
 await c.route(/api\.duesheet\.workers\.dev/,async r=>{const q=r.request(),x=await fetch(API+new URL(q.url()).pathname,{method:q.method(),headers:{'Content-Type':'application/json',...(q.headers().authorization?{Authorization:q.headers().authorization}:{})},body:q.postData()||undefined});await r.fulfill({status:x.status,headers:{'Access-Control-Allow-Origin':'*'},contentType:'application/json',body:await x.text()})});
 await c.route(/googleapis\.com|google\.com/,r=>r.abort());const p=await app.firstWindow();p.setDefaultTimeout(12000);await p.emulateMedia({reducedMotion:'reduce'});await p.reload();
 return{app,p,dir,authUrl:async()=>{for(let i=0;i<100;i++){const m=log.join('').match(/AUTH_URL (\S+)/);if(m)return new URL(m[1]);await new Promise(r=>setTimeout(r,100))}throw Error('no Google page opened')}}};
const temp=()=>fs.mkdtempSync(path.join(os.tmpdir(),'ds-')),files=d=>fs.readdirSync(d).filter(f=>f.endsWith('.json')||f.endsWith('.bak')).map(f=>[f,fs.readFileSync(path.join(d,f),'utf8')]);
const inApp=p=>p.waitForFunction(()=>!document.getElementById('ds-lock')&&document.querySelector('#tabs button'));
const signUp=async(p,name,pw='secret1')=>{await p.waitForSelector('#nm');if(!await p.$('#p2'))await p.click('#mode');await p.fill('#nm',name);await p.fill('#p1',pw);await p.fill('#p2',pw);await p.click('#go')};
const status=p=>p.evaluate(()=>dsNative.gmailStatus());
const test=async(n,f)=>{let a;try{await f(m=>n+': '+m,async d=>a=await launch(d))}catch(e){ok(false,n+' stopped: '+e.message.split('\n')[0])}if(a)await a.app.close().catch(()=>{})};

// one at a time: two running copies would take different ports, and the page's storage belongs to its port
await test('Gmail on the Mac',async(t,open)=>{const dir=temp();let a=await open(dir),p=a.p;await signUp(p,'MacOne');await p.waitForSelector('#cp.on');
 await p.fill('#gdid','1-a.apps.googleusercontent.com');await p.fill('#gsec','CLIENT-SECRET');await p.click('#gb');const u=await a.authUrl();ok(u.searchParams.get('scope').endsWith('/gmail.readonly'),t('asks for read-only access'));
 await fetch(u.searchParams.get('redirect_uri')+'?code=c&state='+u.searchParams.get('state'));await inApp(p);ok((await status(p)).email==='me@example.com',t('connects and is remembered'));
 await p.evaluate(()=>{add({t:'Mac task'});save()});await p.waitForTimeout(4500);const all=JSON.stringify(files(dir)),tok=await p.evaluate(()=>localStorage.ds_tok);
 ok(!/REFRESH-SECRET|ACCESS-SECRET|CLIENT-SECRET/.test(all),t('no Google secret is readable on disk'));ok(tok&&/Mac task/.test(all)&&!all.includes(tok),t('backup has the tasks but not the sign-in token'));
 const out=path.join(dir,'export.txt');await a.app.evaluate(({dialog,Menu},out)=>{dialog.showSaveDialog=async()=>({filePath:out});Menu.getApplicationMenu().items.find(i=>i.label==='File').submenu.items.find(i=>/Export/.test(i.label)).click()},out);await p.waitForTimeout(500);const ex=fs.readFileSync(out,'utf8');ok(/Mac task/.test(ex)&&!ex.includes(tok),t('export has the tasks but not the sign-in token'));
 await a.app.close();a=await open(dir);p=a.p;await inApp(p);ok((await status(p)).connected,t('still connected after a restart'));tokens.length=0;await p.evaluate(()=>dsNative.gmailToken());ok(tokens[0]?.refresh_token==='REFRESH-SECRET',t('renews access with the stored sign-in'));
 await p.evaluate(()=>DSLOCK.lock());await signUp(p,'MacTwo');await p.waitForSelector('#cp.on');const s=await status(p);ok(!s.connected&&!s.email&&s.configured,t('another account on this Mac does not get that Gmail'));
 await p.click('#sk');await inApp(p);await a.app.evaluate(({dialog,Menu},f)=>{dialog.showOpenDialog=async()=>({filePaths:[f]});dialog.showMessageBox=async()=>({response:0});Menu.getApplicationMenu().items.find(i=>i.label==='File').submenu.items.find(i=>/Import/.test(i.label)).click()},out);
 await p.waitForSelector('#oldgo');await p.click('#oldgo');await p.waitForSelector('#olddel');ok(await p.evaluate(()=>S.tasks.some(k=>k.t==='Mac task')),t('an exported file can be imported'))});
await test('update from the old Mac app',async(t,open)=>{const dir=temp(),pw='old-secret',salt=crypto.randomBytes(16),bits=crypto.pbkdf2Sync(pw,salt,600000,64,'sha256');
 const web=x=>{const iv=crypto.randomBytes(12),c=crypto.createCipheriv('aes-256-gcm',bits.subarray(0,32),iv),e=Buffer.concat([c.update(x,'utf8'),c.final()]);return Buffer.concat([iv,e,c.getAuthTag()]).toString('base64')};
 const file=o=>{const iv=crypto.randomBytes(12),c=crypto.createCipheriv('aes-256-gcm',bits.subarray(32),iv),e=Buffer.concat([c.update(JSON.stringify(o),'utf8'),c.final()]);return JSON.stringify({v:1,enc:Buffer.concat([iv,c.getAuthTag(),e]).toString('base64')})};
 const put=(f,x)=>fs.writeFileSync(path.join(dir,f),x);put('duesheet-data.json',JSON.stringify({ds_lock:JSON.stringify({v:2,name:'Hans',salt:salt.toString('base64'),iter:600000,check:web('ds-ok')}),ds_data:web(JSON.stringify({tasks:[{id:'o1',t:'Old Mac task'}],cfg:{},best:0}))}));
 put('gmail-auth.json',file({clientId:'1-a.apps.googleusercontent.com',clientSecret:'CLIENT-SECRET',refresh:'OLD-REFRESH',access:'',exp:0,email:'old@example.com'}));put('gmail-keys.json',file({clientId:'1-a.apps.googleusercontent.com',clientSecret:'CLIENT-SECRET'}));
 fs.mkdirSync(path.join(dir,'web'));put('web/index.html','<html><head></head><body>STALE PAGE</body></html>');
 const a=await open(dir),p=a.p;ok(!/STALE/.test(await p.content()),t('a leftover page in the data folder is not used'));await signUp(p,'MacOld','new-secret');await p.waitForSelector('#opw');ok(!(await status(p)).connected,t('old Gmail stays closed without the old password'));await p.fill('#opw',pw);await p.click('#ogo');await p.waitForSelector('#odel');await p.click('#okeep');await inApp(p);
 ok(await p.evaluate(()=>S.tasks.some(k=>k.t==='Old Mac task')),t('old tasks come along'));const s=await status(p);ok(s.connected&&s.email==='old@example.com'&&s.configured,t('Gmail stays connected'));ok(!/OLD-REFRESH/.test(JSON.stringify(files(dir))),t('and stays encrypted'))});
console.log('\n'+pass+' passed, '+fail+' failed');process.exit(fail?1:0);
