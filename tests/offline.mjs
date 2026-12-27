// Due Sheet opens without internet, from a copy kept on the device. Run: node tests/offline.mjs
process.env.API_PORT='8789';process.env.WEB_PORT='8111';process.env.SW='1';
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
const { site } = await import('./server.mjs');
const { chromium } = createRequire(import.meta.url)(execSync('npm root -g').toString().trim()+'/playwright');
const base='http://127.0.0.1:8111/',API='http://127.0.0.1:8789',root=path.join(import.meta.dirname,'..');let pass=0,fail=0;const ok=(c,m)=>{c?pass++:fail++;console.log((c?'ok  ':'FAIL')+' '+m)};
const b=await chromium.launch();
const call=async(m,p,token,body)=>(await fetch(API+p,{method:m,headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:body&&JSON.stringify(body)})).json();
const account=async name=>{const r=await call('POST','/api/signup',null,{name,password:'secret1'});await call('PUT','/api/state',r.token,{data:JSON.stringify({tasks:[{id:'a',t:'Essay '+name,course:'',due:null,est:30,st:'todo',src:'me'}],cfg:{},best:0})});return r};
// waitForFunction does not wait for async answers, so this asks again and again itself
const until=async(p,f,arg)=>{for(let i=0;i<120;i++){if(await p.evaluate(f,arg))return true;await p.waitForTimeout(100)}throw new Error('waited too long for '+String(f).slice(0,60))};
const saved=p=>until(p,async()=>{const c=await caches.open('due-sheet-1');return(await c.keys()).length>=10&&!!navigator.serviceWorker.controller});
const copy=(p,f)=>p.evaluate(async f=>{const c=await caches.open('due-sheet-1'),r=await c.match(new URL(f,location.origin+'/').href);return r?r.text():null},f);
const ready=p=>p.waitForFunction(()=>document.querySelector('#scn')&&!document.getElementById('main').inert);
const signedIn=async(p,token)=>{await p.goto(base+'icon.svg');await p.evaluate(t=>{localStorage.ds_tok=t;localStorage.ds_name='x'},token);await p.goto(base);await ready(p);await saved(p)};
const cases={
 'signed in':async(p,t,c)=>{const {token}=await account('Ana');await signedIn(p,token);await c.setOffline(true);await p.reload();await p.waitForSelector('#oops[data-kind=offline]');ok(true,t('shows your page, not the one from the browser'));await p.click('#play');ok(await p.evaluate(()=>!!OOPS.game),t('the game works'));
   await p.reload();await p.waitForSelector('#oops[data-kind=offline]');await p.click('#out');ok(/Essay Ana/.test(await p.textContent('#main'))&&!await p.$('#oops'),t('you can look at your last tasks'));ok(await p.evaluate(()=>document.getElementById('main').inert)&&/cannot be changed/i.test(await p.textContent('#look')),t('but not change them, and it says so'));ok(await p.evaluate(()=>document.querySelector('#look').getBoundingClientRect().bottom<=document.querySelector('header').getBoundingClientRect().top+1)&&!await p.isVisible('#fab'),t('without covering anything'));await p.click('#look button');await p.waitForSelector('#oops');ok(true,t('and go back to the page'));await p.click('#out');
   await c.setOffline(false);await ready(p);ok(!await p.$('#look')&&/Essay Ana/.test(await p.textContent('#main')),t('it opens fully when the internet is back'))},
 'signed out':async(p,t,c)=>{await p.goto(base);await p.waitForSelector('#nm');await saved(p);await c.setOffline(true);await p.reload();await p.waitForSelector('#oops[data-kind=offline]');ok(!await p.$('#out'),t('shows the page, without tasks to look at'))},
 'another address offline':async(p,t,c)=>{await p.goto(base);await saved(p);await c.setOffline(true);await p.goto(base+'some/page');await p.waitForSelector('#oops[data-kind=missing]');ok(true,t('says that the page does not exist'))},
 'what is kept':async(p,t)=>{const {token}=await account('Kept');await signedIn(p,token);const k=await p.evaluate(async()=>{const out=[];for(const n of await caches.keys())for(const r of await(await caches.open(n)).keys())out.push(r.url);return out});ok(k.every(u=>!/\/api\//.test(u)&&!/googleusercontent|gmail|accounts\.google/.test(u)),t('only the app itself, never tasks or accounts'));const list=fs.readFileSync(path.join(root,'sw.js'),'utf8'),need=[...new Set([...fs.readFileSync(path.join(root,'index.html'),'utf8').matchAll(/(?:src|href)="([\w.-]+\.(?:js|json|svg|png))"|fetch\('([\w.-]+)'\)|s\.src='([\w.-]+)'/g)].map(m=>m[1]||m[2]||m[3]))];ok(need.length>=6&&need.every(f=>list.includes("'"+f+"'")),t('every file the page uses: '+need.filter(f=>!list.includes("'"+f+"'"))))}};
const run=async([n,f])=>{const c=await b.newContext({viewport:{width:1100,height:800},reducedMotion:'reduce'}),p=await c.newPage();p.setDefaultTimeout(15000);await c.route(/google\.com|googleapis|gstatic/,r=>r.abort());p.on('pageerror',e=>{if(!/Notification/.test(e.message))ok(false,n+' page error: '+e.message)});try{await f(p,m=>n+': '+m,c)}catch(e){ok(false,n+' stopped: '+e.message.split('\n')[0])}await c.close()};
for(const x of Object.entries(cases))await run(x);
// updates: these change what the site serves, so they run alone
await run(['updates',async(p,t,c)=>{await p.goto(base);await saved(p);site.version=2;site.edit={'index.html':s=>s.replace('<title>Due Sheet</title>','<title>Due Sheet v2</title>'),'oops.js':s=>s+'\n// v2'};await p.reload();ok(await p.title()==='Due Sheet v2',t('a new version shows on the first load, not the second'));await until(p,async()=>{const c=await caches.open('due-sheet-1');return/v2/.test(await(await c.match(location.origin+'/')).text())});ok(/\/\/ v2/.test(await copy(p,'oops.js')),t('the kept copy follows, all files together'));
 const n=site.hits;await p.reload();await p.waitForSelector('#nm');await p.waitForTimeout(800);ok(site.hits-n<=6,t('nothing is fetched again when nothing changed: '+(site.hits-n)));
 site.version=3;site.edit={'index.html':s=>s.replace('<title>Due Sheet</title>','<title>Due Sheet v3</title>')};site.fail='duesheet-skin.js';await p.reload();await p.waitForTimeout(1500);site.fail='';ok(/v2/.test(await copy(p,''))&&/\/\/ v2/.test(await copy(p,'oops.js')),t('a broken update leaves the old copy whole'));
 site.down=503;await p.reload();await p.waitForFunction(()=>window.OOPS);ok(await p.title()==='Due Sheet v2',t('it also helps when the website itself is down'));site.down=0;site.slow=9000;const at=Date.now();await p.reload({waitUntil:'domcontentloaded'});ok(Date.now()-at<8000&&await p.title()==='Due Sheet v2',t('or hangs: opened after '+Math.round((Date.now()-at)/1000)+' s'));site.slow=0}]);
console.log('\n'+pass+' passed, '+fail+' failed');await b.close();process.exit(fail?1:0);
