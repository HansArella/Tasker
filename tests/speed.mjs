// Refreshing shows the last tasks at once and never risks the saved ones. Run: node tests/speed.mjs
process.env.API_PORT='8783';process.env.WEB_PORT='8105';
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
await import('./server.mjs');const { worker, env } = await import('./harness.mjs');
const { chromium } = createRequire(import.meta.url)(execSync('npm root -g').toString().trim()+'/playwright');
const base='http://127.0.0.1:8105/',API='http://127.0.0.1:8783';let pass=0,fail=0;const ok=(c,m)=>{c?pass++:fail++;console.log((c?'ok  ':'FAIL')+' '+m)};
const call=async(m,path,token,body)=>{const r=await fetch(API+path,{method:m,headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:body&&JSON.stringify(body)});return{status:r.status,...await r.json()}};
const state=(...names)=>JSON.stringify({tasks:names.map((t,i)=>({id:'k'+i,t,course:'',due:null,est:30,st:'todo',src:'me'})),cfg:{},best:0});
const put=(token,...n)=>call('PUT','/api/state',token,{data:state(...n)}),account=async(name,...n)=>{const r=await call('POST','/api/signup',null,{name,password:'secret1'});await put(r.token,...n);return r};
const saved=async token=>JSON.parse((await call('GET','/api/state',token)).data).tasks.map(k=>k.t).join();
// server: opening the app waits for one trip to the database
{const {token}=await account('Trips','a');let trips=0;const wrap=st=>({bind:(...a)=>wrap(st.bind(...a)),first:()=>(trips++,st.first()),all:()=>(trips++,st.all()),run:()=>(trips++,st.run())}),e={DB:{prepare:s=>wrap(env.DB.prepare(s))}},later=[];
 const get=()=>worker.fetch(new Request('http://x/api/state',{headers:{Authorization:'Bearer '+token}}),e,{waitUntil:p=>later.push(p)});const r=await (await get()).json();ok(trips===1&&/"a"/.test(r.data)&&r.user.name==='Trips','server: one database trip to open: '+trips);
 trips=0;const real=Date.now;Date.now=()=>real()+10*60e3;const n=later.length;await get();Date.now=real;ok(later.length===n+1,'server: last active is noted without making anyone wait')}
const b=await chromium.launch();
const inApp=p=>p.waitForFunction(()=>!document.getElementById('ds-lock')&&document.querySelector('#tabs button')&&!document.getElementById('main').inert);
const open=async(p,token)=>{await p.goto(base+'icon.svg');await p.evaluate(t=>{localStorage.ds_tok=t;localStorage.ds_name='x';localStorage.dsTheme='light'},token);await p.goto(base);await inApp(p)};
const hold=async(p,how='continue')=>{const s={puts:0};s.gate=new Promise(r=>s.go=r);await p.route(API+'/api/state',async r=>{if(r.request().method()==='PUT'){s.puts++;return r.continue()}await s.gate;return how==='abort'?r.abort():r.continue()});return s};
const shows=(p,t,ms=2500)=>p.waitForFunction(x=>(document.getElementById('main')?.innerHTML||'').includes(x),t,{timeout:ms}).then(()=>true,()=>false);
const reload=p=>p.reload({waitUntil:'commit'});
const cases={
 'refresh with a slow server':async(p,t)=>{const {token}=await account('Slow','first');await open(p,token);const s=await hold(p);await reload(p);ok(await shows(p,'first'),t('last tasks show at once'));
  ok(await p.evaluate(()=>document.getElementById('main').inert&&document.getElementById('fab').inert),t('but cannot be edited yet'));await p.evaluate(()=>{add({t:'ghost'});save()});await p.waitForTimeout(1200);ok(s.puts===0,t('and nothing is saved'));
  s.go();await inApp(p);ok(await p.evaluate(()=>S.tasks.map(k=>k.t).join())==='first',t('the server has the last word'));await p.evaluate(()=>{add({t:'mine'});save()});await p.waitForTimeout(1500);ok(await saved(token)==='first,mine',t('then editing works'))},
 'newer tasks on the server':async(p,t)=>{const {token}=await account('Newer','old');await open(p,token);await put(token,'new');const s=await hold(p);await reload(p);await shows(p,'old');s.go();await inApp(p);ok(await shows(p,'new')&&!await shows(p,'>old<',200),t('replace the old ones'))},
 'refresh when loading fails':async(p,t)=>{const {token}=await account('Fails','keep');await open(p,token);const s=await hold(p,'abort');await reload(p);await shows(p,'keep');s.go();await p.waitForSelector('#again');await p.waitForTimeout(1000);ok(s.puts===0&&await saved(token)==='keep',t('asks to try again, saves nothing'))},
 'refresh with a slow font server':async(p,t)=>{const {token}=await account('Fonts','quick');await open(p,token);await p.route(/fonts\.googleapis/,async r=>{await new Promise(x=>setTimeout(x,6000));await r.abort().catch(()=>{})});await reload(p);ok(await shows(p,'quick'),t('does not wait for it'))},
 'an ended sign-in':async(p,t)=>{const {token}=await account('Ended','private');await open(p,token);await call('POST','/api/logout',token);await p.reload();await p.waitForSelector('#oops[data-kind=ended]');ok(await p.evaluate(()=>!localStorage.ds_cache&&!localStorage.ds_tok),t('clears the copy'))},
 'the next person':async(p,t)=>{const a=await account('PersonA','A-secret'),z=await account('PersonB','B-task');await open(p,a.token);await p.evaluate(()=>{delete localStorage.ds_tok});await p.reload();await p.waitForSelector('#nm');if(await p.$('#p2'))await p.click('#mode');await p.fill('#nm','PersonB');await p.fill('#p1','secret1');await p.click('#go');await p.waitForFunction(x=>localStorage.ds_tok&&localStorage.ds_tok!==x,a.token);
  const s=await hold(p);await reload(p);ok(!await shows(p,'A-secret',1500),t('never sees the tasks before'));s.go();await inApp(p);ok(await shows(p,'B-task'),t('sees their own'))},
 'the first time on a device':async(p,t)=>{const {token}=await account('First','x');await p.goto(base+'icon.svg');await p.evaluate(t=>{localStorage.ds_tok=t},token);const s=await hold(p);await p.goto(base,{waitUntil:'commit'});ok(await shows(p,'Loading your tasks'),t('says it is loading'));s.go();await inApp(p);ok(true,t('then opens'))},
 'refresh does not open Google':async(p,t)=>{const {token}=await account('Pop','x');await p.route(/accounts\.google\.com\/gsi/,r=>r.fulfill({contentType:'text/javascript',body:'window.__asked=0;window.google={accounts:{oauth2:{initTokenClient:()=>({requestAccessToken(){window.__asked++}})}}}'}));await open(p,token);await p.waitForTimeout(2500);ok(await p.evaluate(()=>window.__asked===0),t())},
 'admin':async(p,t)=>{const {TEST_ADMIN,TEST_PW}=await import('./harness.mjs');const {token}=await call('POST','/api/login',null,{name:TEST_ADMIN,password:TEST_PW});await put(token,'boss');await open(p,token);const s=await hold(p);await reload(p);await shows(p,'boss');s.go();await inApp(p);ok(await p.isVisible('#adbtn'),t('button is there after a refresh'))}};
const run=async([n,f])=>{const c=await b.newContext({viewport:{width:1280,height:900},reducedMotion:'reduce'}),p=await c.newPage();p.setDefaultTimeout(9000);await p.route(/google\.com|googleapis|gstatic/,r=>r.abort());
 p.on('pageerror',e=>{if(!/ServiceWorker|Notification/.test(e.message))ok(false,n+' page error: '+e.message)});try{await f(p,m=>n+(m?': '+m:''))}catch(e){ok(false,n+' stopped: '+e.message.split('\n')[0])}await c.close()};
const todo=Object.entries(cases);await Promise.all([1,2,3].map(async()=>{while(todo.length)await run(todo.shift())}));
console.log('\n'+pass+' passed, '+fail+' failed');await b.close();process.exit(fail?1:0);
