// The page only asks the server when it has a reason to. Run: node tests/requests.mjs
process.env.API_PORT='8782';process.env.WEB_PORT='8104';
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
await import('./server.mjs');
const { chromium } = createRequire(import.meta.url)(execSync('npm root -g').toString().trim()+'/playwright');
const base='http://127.0.0.1:8104/',API='http://127.0.0.1:8782';let pass=0,fail=0;const ok=(c,m)=>{c?pass++:fail++;console.log((c?'ok  ':'FAIL')+' '+m)};
const b=await chromium.launch();
const call=async(m,path,token,body)=>{const r=await fetch(API+path,{method:m,headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:body&&JSON.stringify(body)});return{status:r.status,...await r.json()}};
const account=async name=>{const r=await call('POST','/api/signup',null,{name,password:'secret1'});await call('PUT','/api/state',r.token,{data:JSON.stringify({tasks:[{id:'a1',t:'Essay',course:'',due:null,est:30,st:'todo',src:'me'}],cfg:{},best:0})});return r};
const saved=async token=>JSON.parse((await call('GET','/api/state',token)).data);
const inApp=p=>p.waitForFunction(()=>!document.getElementById('ds-lock')&&document.querySelector('#tabs button'));
const open=async(p,token)=>{await p.goto(base+'icon.svg');await p.evaluate(t=>{localStorage.ds_tok=t;localStorage.ds_name='x'},token);await p.goto(base);await inApp(p)};
// waits for the n-th request, then a moment more to catch extra ones
const after=async(p,log,n)=>{for(let i=0;log.length<n&&i<150;i++)await p.waitForTimeout(100);await p.waitForTimeout(900)};
const cases={
 'login page':async(p,t,log)=>{await p.goto(base);await p.waitForSelector('#nm');await p.waitForTimeout(500);await p.click('#mode');await p.waitForTimeout(200);ok(!log.length,t('asks nothing: '+log))},
 'opening while signed in':async(p,t,log)=>{const {token}=await account('Opener');await open(p,token);await p.waitForTimeout(2500);ok(log.join()==='GET /api/state',t('asks once: '+log));ok(await p.evaluate(()=>S.tasks.length)===1,t('tasks are there'))},
 'signing in':async(p,t,log)=>{await account('Signer');await p.goto(base);await p.click('#mode');await p.fill('#nm','Signer');await p.fill('#p1','secret1');await p.click('#go');await p.click('#cp.on #sk');await inApp(p);await p.waitForTimeout(1200);ok(log.join()==='POST /api/login,GET /api/state',t(''+log))},
 'saving':async(p,t,log)=>{const {token}=await account('Saver');await open(p,token);log.length=0;await p.evaluate(()=>{save();save()});await p.waitForTimeout(1200);ok(!log.length,t('no change, no request'));
  await p.evaluate(()=>{for(const x of'abc'){add({t:x});save()}});await after(p,log,1);ok(log.join()==='PUT /api/state',t('quick changes go together: '+log));ok((await saved(token)).tasks.length===4,t('and arrive'));
  log.length=0;await p.evaluate(()=>go('cal'));await p.evaluate(()=>go('stats'));await p.evaluate(()=>go('link'));await p.waitForTimeout(1000);ok(!log.length,t('changing tabs asks nothing'));
  await p.evaluate(()=>{DSLOCK.lock()});await p.waitForSelector('#nm');ok(log.join()==='POST /api/logout',t('signing out with nothing to save: '+log))},
 'a change made while saving':async(p,t,log)=>{const {token}=await account('Overlap');await open(p,token);let hold;const held=new Promise(r=>hold=r);let first=true;await p.route(API+'/api/state',async r=>{if(r.request().method()==='PUT'&&first){first=false;await held}await r.continue()});
  log.length=0;await p.evaluate(()=>{add({t:'one'});save()});await after(p,log,1);await p.evaluate(()=>{add({t:'two'});save()});await p.waitForTimeout(900);ok(log.filter(x=>/^PUT/.test(x)).length===1,t('waits its turn'));hold();await after(p,log,2);ok((await saved(token)).tasks.length===3,t('is saved last'))},
 'a refused save':async(p,t,log)=>{const {token}=await account('Refused');await open(p,token);log.length=0;await p.route(API+'/api/state',r=>r.request().method()==='PUT'?r.fulfill({status:413,headers:{'Access-Control-Allow-Origin':'*'},json:{error:'Too much data.'}}):r.continue());
  await p.evaluate(()=>{add({t:'big'});save()});await after(p,log,1);ok(/not saved.*Too much data/i.test(await p.textContent('#toast')),t('says so'));await p.waitForTimeout(9000);ok(log.length===1,t('is not repeated: '+log.length))},
 'a save without connection':async(p,t,log)=>{const {token}=await account('Offline');await open(p,token);log.length=0;let down=true;await p.route(API+'/api/state',r=>down&&r.request().method()==='PUT'?r.abort():r.continue());
  await p.evaluate(()=>{add({t:'later'});save()});await after(p,log,1);down=false;await p.evaluate(()=>dispatchEvent(new Event('online')));await after(p,log,2);ok((await saved(token)).tasks.length===2,t('goes out when the connection is back'));
  down=true;log.length=0;await p.evaluate(()=>{add({t:'more'});save()});await after(p,log,1);down=false;await after(p,log,2);ok((await saved(token)).tasks.length===3,t('or by itself'));ok(log.length===2,t('without extra tries: '+log.length))}};
const run=async([n,f])=>{const c=await b.newContext({viewport:{width:1280,height:900},reducedMotion:'reduce'}),p=await c.newPage(),log=[];p.setDefaultTimeout(15000);await p.route(/google\.com|googleapis|gstatic/,r=>r.abort());p.on('request',q=>{if(q.url().startsWith(API)&&q.method()!=='OPTIONS')log.push(q.method()+' '+q.url().slice(API.length))});
 p.on('pageerror',e=>{if(!/ServiceWorker|Notification/.test(e.message))ok(false,n+' page error: '+e.message)});try{await f(p,m=>n+': '+m,log)}catch(e){ok(false,n+' stopped: '+e.message.split('\n')[0])}await c.close()};
const todo=Object.entries(cases);await Promise.all([1,2,3].map(async()=>{while(todo.length)await run(todo.shift())}));
console.log('\n'+pass+' passed, '+fail+' failed');await b.close();process.exit(fail?1:0);
