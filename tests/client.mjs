// The page: hostile saved tasks, faked Canvas emails, and changing passwords. Run: node tests/client.mjs
process.env.API_PORT='8781';process.env.WEB_PORT='8103';
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
const { TEST_ADMIN, TEST_PW } = await import('./server.mjs');
const { chromium } = createRequire(import.meta.url)(execSync('npm root -g').toString().trim()+'/playwright');
const base='http://127.0.0.1:8103/',API='http://127.0.0.1:8781';let pass=0,fail=0;const ok=(c,m)=>{c?pass++:fail++;console.log((c?'ok  ':'FAIL')+' '+m)};
const b=await chromium.launch();
const call=async(m,path,token,body)=>{const r=await fetch(API+path,{method:m,headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:body&&JSON.stringify(body)});return{status:r.status,...await r.json()}};
const account=async(name,state)=>{const r=await call('POST','/api/signup',null,{name,password:'secret1'});if(state)await call('PUT','/api/state',r.token,{data:JSON.stringify(state)});return r};
const inApp=p=>p.waitForFunction(()=>!document.getElementById('ds-lock')&&document.querySelector('#tabs button'));
const open=async(p,token)=>{await p.goto(base+'icon.svg');await p.evaluate(t=>{localStorage.ds_tok=t;localStorage.ds_name='x'},token);await p.goto(base);await inApp(p)};
const signIn=async(p,name,pw)=>{await p.goto(base);if(await p.$('#p2'))await p.click('#mode');await p.fill('#nm',name);await p.fill('#p1',pw);await p.click('#go')};
const soon=new Date(Date.now()+30*36e5).toISOString(),task=o=>({id:'a1',t:'Essay',course:'Bio',due:soon,est:30,st:'todo',src:'me',...o});
const IMG='<img src=x onerror="window.__pwned=1">',IMG2='<img src=x onerror=window.__pwned=1>';
const mail=(id,from,due,{auth,at=0}={})=>({id,internalDate:String(Date.now()+at),payload:{headers:[...(auth?[{name:'Authentication-Results',value:auth}]:[]),{name:'Subject',value:'Assignment Created - Essay '+id+', Bio'},{name:'From',value:from}],mimeType:'text/plain',body:{data:Buffer.from('Essay '+id+', Bio\ndue: '+due+' at 11:59pm').toString('base64url')}}});
const gmail=async(p,mails)=>{await p.route(/gmail\.googleapis\.com/,r=>{const u=r.request().url(),m=mails.find(x=>u.includes('/messages/'+x.id+'?'));return r.fulfill({json:/profile/.test(u)?{emailAddress:'me@example.com'}:m||{messages:mails.map(x=>({id:x.id}))}})});await p.evaluate(()=>{window.__DS_GTOKEN={t:'fake',exp:Date.now()+36e5}})};
// the page also checks Gmail by itself just after loading; wait for that one to finish first
const sync=p=>p.evaluate(async()=>{while(syncGmail.busy)await new Promise(r=>setTimeout(r,20));await syncGmail()});
const cases={
 'hostile saved tasks run no code':async(p,t)=>{const bad=[task({id:`x');window.__pwned=1;('`,t:'one'}),task({id:'"><b>'+IMG,t:'two'}),task({id:'k3',est:'">'+IMG,t:'three'}),task({id:'k4',est:IMG2,t:'four'}),task({id:'k5',st:'inbox"'+IMG,t:'five'}),task({id:{a:1},t:{b:2},course:[IMG],due:{c:3},src:5}),null,'x'];
  const {token}=await account('Hostile',{tasks:bad,cfg:{gmAt:IMG,gone:'x'},best:IMG});await open(p,token);
  for(const tab of ['home','cal','stats','game','link']){await p.evaluate(x=>go(x),tab);await p.waitForTimeout(60);ok(!await p.$('main img')&&!await p.evaluate(()=>window.__pwned),t(tab))}
  await p.evaluate(()=>go('home'));for(const x of await p.$$('main .ck'))await x.click({timeout:1500}).catch(()=>{});ok(!await p.evaluate(()=>window.__pwned),t('clicking the tasks'));
  ok(await p.evaluate(()=>S.tasks.every(k=>/^[\w-]+$/.test(k.id)&&Number.isFinite(k.est))&&new Set(S.tasks.map(k=>k.id)).size===S.tasks.length&&['one','two','three','four'].every(n=>S.tasks.some(k=>k.t===n))),t('the tasks themselves are kept'))},
 'good saved tasks are not changed':async(p,t)=>{const s={tasks:[task({key:'mbio',sub:'Subject',em:5,nf:1}),task({id:'b2',st:'done',doneAt:1766000000000,est:90,due:null})],cfg:{gmEmail:'me@example.com',gone:['m1']},best:7};const {token}=await account('Good',s);await open(p,token);
  ok(JSON.stringify(await p.evaluate(()=>S))===JSON.stringify(s),t())},
 'old hostile tasks are cleaned on import':async(p,t)=>{const {token}=await account('OldImport',{tasks:[],cfg:{},best:0});await open(p,token);await p.evaluate(x=>{localStorage.duesheet=JSON.stringify({tasks:[{id:'q1',t:'Old one',est:x,due:null,st:'todo'}]})},IMG2);
  await p.evaluate(()=>DSOLD.run(S,''));await p.evaluate(()=>go('home'));ok(await p.evaluate(()=>S.tasks.length===1&&S.tasks[0].est===30&&!window.__pwned),t())},
 'only real Canvas senders count':async(p,t)=>{const {token}=await account('Senders',{tasks:[],cfg:{},best:0});await open(p,token);
  await gmail(p,[mail('g1','Canvas <notifications@instructure.com>','Dec 30'),mail('g2','"Bio 101, Fall" <x@mail.instructure.com>','Dec 30'),mail('g3','notifications@instructure.com','Dec 30'),
   mail('f1','"notifications@instructure.com" <evil@example.com>','Dec 30'),mail('f2','instructure.com <evil@instructure.com.example.com>','Dec 30'),mail('f3','Canvas <evil@notinstructure.com>','Dec 30'),mail('f4','<a@instructure.com> <evil@example.com>','Dec 30'),mail('f5','evil@example.com (a@instructure.com)','Dec 30'),mail('f6','<evil@example.com>, <a@instructure.com>','Dec 30')]);
  await sync(p);const got=(await p.evaluate(()=>S.tasks.map(k=>k.t.slice(-2)))).sort().join();ok(got==='g1,g2,g3',t(got))},
 'a faked email cannot move a due date':async(p,t)=>{const {token}=await account('Mover',{tasks:[],cfg:{},best:0}),from='Canvas <notifications@instructure.com>';await open(p,token);
  await gmail(p,[mail('g1',from,'Dec 30')]);await sync(p);await p.evaluate(()=>appr());const due=()=>p.evaluate(()=>new Date(S.tasks[0].due).getDate());ok(await due()===30,t('starts on the 30th'));
  await p.unroute(/gmail\.googleapis\.com/);const fake=mail('f1',from,'Dec 28',{auth:'mx.google.com; spf=softfail; dmarc=fail (p=NONE) header.from=instructure.com'});fake.payload.headers.find(h=>h.name==='Subject').value='Assignment Created - Essay g1, Bio';await gmail(p,[fake]);await sync(p);
  ok(await due()===30,t());ok(/could not be verified/.test(await p.textContent('#toast')),t('and says so'));
  await p.unroute(/gmail\.googleapis\.com/);const real=mail('r1',from,'Dec 29',{auth:'mx.google.com; dkim=pass; dmarc=pass header.from=instructure.com'});real.payload.headers.find(h=>h.name==='Subject').value='Assignment Created - Essay g1, Bio';await gmail(p,[real]);await sync(p);ok(await due()===29,t('a real one still can'))},
 'a huge email does not freeze the page':async(p,t)=>{const {token}=await account('Huge',{tasks:[],cfg:{},best:0});await open(p,token);
  const ms=await p.evaluate(()=>{const f=s=>({mimeType:'text/html',body:{data:btoa(s)}}),t0=performance.now();for(const s of ['<'.repeat(150000),'<style'.repeat(25000),'course“'.replace('“','"').repeat(20000)])parseCanvas('Assignment Created - X, Y','',bodyOf(f(s)),Date.now());return performance.now()-t0});ok(ms<1500,t(Math.round(ms)+' ms'));
  const txt=await p.evaluate(()=>bodyOf({mimeType:'text/html',body:{data:btoa('<style>p{color:red}</style><p>Essay &amp; notes</p><div>due:&nbsp;Dec 30</div><STYLE>x</STYLE>end')}}));ok(txt==='Essay & notes\ndue: Dec 30\n end'||txt==='Essay & notes\ndue: Dec 30\nend',t('normal emails read the same: '+JSON.stringify(txt)))},
 'change password in Accounts':async(p,t)=>{const {token}=await account('Changer',{tasks:[task()],cfg:{},best:0});await open(p,token);await p.evaluate(()=>go('link'));
  const go=async(a,x,y)=>{await p.fill('#pwc',a);await p.fill('#pwn',x);await p.fill('#pwn2',y);await p.click('#pwgo');await p.waitForFunction(()=>!document.getElementById('pwgo').disabled);return p.textContent('#toast')};
  ok(/do not match/.test(await go('secret1','new-pw-1','new-pw-2')),t('must match'));ok(/not your current password/.test(await go('nope','new-pw-1','new-pw-1')),t('wrong current password'));ok(/Password changed/.test(await go('secret1','new-pw-1','new-pw-1')),t());
  ok((await call('POST','/api/login',null,{name:'Changer',password:'new-pw-1'})).status===200,t('works on the server'));await p.reload();await inApp(p);ok(true,t('stays signed in'))},
 'a password from the admin has to be replaced':async(p,t)=>{const s=await account('Forgot',{tasks:[task()],cfg:{gmEmail:'me@example.com'},best:0}),boss=(await call('POST','/api/login',null,{name:TEST_ADMIN,password:TEST_PW})).token;await call('POST','/api/admin/user/'+s.user.id+'/reset',boss,{newPassword:'from-admin'});
  await signIn(p,'Forgot','from-admin');await p.waitForSelector('#np1');ok(/own password/i.test(await p.textContent('#panel')),t('asks'));
  await p.reload();await p.waitForSelector('#nm');ok(true,t('reloading goes back to sign-in'));await signIn(p,'Forgot','from-admin');await p.waitForSelector('#np1');
  await p.fill('#np1','my-own-pw');await p.fill('#np2','different');await p.click('#npgo');ok(/do not match/.test(await p.textContent('#er')),t('must match'));await p.fill('#np1','from-admin');await p.fill('#np2','from-admin');await p.click('#npgo');await p.waitForFunction(()=>/different/.test(document.getElementById('er').textContent));ok(true,t('cannot keep the old one'));
  await p.fill('#np1','my-own-pw');await p.fill('#np2','my-own-pw');await p.press('#np2','Enter');await inApp(p);ok(await p.evaluate(()=>S.tasks.length)===1,t('then the tasks open'));ok(!(await call('POST','/api/login',null,{name:'Forgot',password:'my-own-pw'})).mustChange,t('asked only once'))}};
// three at a time: each page draws the animated background, which is slow without a graphics card
const run=async([n,f])=>{const c=await b.newContext({viewport:{width:1280,height:900},reducedMotion:'reduce'}),p=await c.newPage();p.setDefaultTimeout(15000);await p.route(/google\.com|googleapis|gstatic/,r=>r.abort());
 p.on('pageerror',e=>{if(!/ServiceWorker|Notification/.test(e.message))ok(false,n+' page error: '+e.message)});try{await f(p,m=>n+(m?': '+m:''))}catch(e){ok(false,n+' stopped: '+e.message.split('\n')[0])}await c.close()};
const todo=Object.entries(cases);await Promise.all([1,2,3].map(async()=>{while(todo.length)await run(todo.shift())}));
console.log('\n'+pass+' passed, '+fail+' failed');await b.close();process.exit(fail?1:0);
