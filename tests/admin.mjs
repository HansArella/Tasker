// Admins use the whole app as well as the dashboard; failed loads never show an empty list. Run: node tests/admin.mjs
process.env.API_PORT='8780';process.env.WEB_PORT='8102';
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
const { TEST_ADMIN, TEST_PW, makeAdmin } = await import('./server.mjs');
const { chromium } = createRequire(import.meta.url)(execSync('npm root -g').toString().trim()+'/playwright');
const base='http://127.0.0.1:8102/',API='http://127.0.0.1:8780';let pass=0,fail=0;const ok=(c,m)=>{c?pass++:fail++;console.log((c?'ok  ':'FAIL')+' '+m)};
const b=await chromium.launch();
const call=async(m,path,token,body)=>{const r=await fetch(API+path,{method:m,headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:body&&JSON.stringify(body)});return{status:r.status,...await r.json()}};
const account=async(name,tasks,admin)=>{const r=await call('POST','/api/signup',null,{name,password:'secret1'});if(admin)makeAdmin(r.user.id);if(tasks)await call('PUT','/api/state',r.token,{data:JSON.stringify({tasks:tasks.map((t,i)=>({id:'k'+i,t,course:'',due:null,est:30,st:'todo',src:'me'})),cfg:{},best:0})});return r};
const saved=async token=>JSON.parse((await call('GET','/api/state',token)).data);
const signIn=async(p,name,pw='secret1')=>{await p.goto(base);if(await p.$('#p2'))await p.click('#mode');await p.fill('#nm',name);await p.fill('#p1',pw);await p.click('#go')};
const inApp=p=>p.waitForFunction(()=>!document.getElementById('ds-lock')&&document.querySelector('#tabs button'));
const tok=p=>p.evaluate(()=>localStorage.ds_tok);
const failGets=async(p,path)=>{const s={down:true,puts:0};await p.route(API+path,(r,q)=>{if(q.method()==='PUT')s.puts++;return s.down&&q.method()==='GET'?r.abort():r.continue()});return s};
const GSI=`window.google={accounts:{oauth2:{initTokenClient:o=>({requestAccessToken(){window.__asked=o;setTimeout(()=>o.callback({access_token:'fake-token',expires_in:3600}),10)}})}}}`;
const MAIL={id:'m1',internalDate:String(Date.now()),payload:{headers:[{name:'Subject',value:'Assignment Created - Cell essay, Biology 101'},{name:'From',value:'Canvas <notifications@instructure.com>'}],mimeType:'text/plain',body:{data:Buffer.from('Cell essay, Biology 101\ndue: Dec 30 at 11:59pm').toString('base64url')}}};
const cases={
 'admin has the full app':async(p,t)=>{await signIn(p,TEST_ADMIN,TEST_PW);await p.waitForSelector('#cp.on');ok(await p.isVisible('#gb'),t('Google connect is offered'));await p.click('#sk');await inApp(p);
  ok(!await p.$('#adm')&&await p.isVisible('#adbtn'),t('opens on tasks with an Admin button'));await p.evaluate(()=>{setTheme('dark');add({t:'My admin task'});save()});
  await p.click('#adbtn');await p.waitForSelector('#adm .a-card');ok(await p.isVisible('#mine'),t('dashboard has My tasks'));
  ok(await p.$('[data-act=view][data-name=ViewMe]')&&!await p.$('[data-act=view][data-name=OtherAdmin]')&&!await p.$(`[data-act=view][data-name=${TEST_ADMIN}]`),t('View as is for students only'));
  await p.click('#mine');ok(!await p.$('#adm')&&!await p.$('#adm-modal')&&await p.evaluate(()=>document.documentElement.dataset.theme==='dark'&&document.body.style.overflow===''&&S.tasks.length===1),t('back to tasks, theme kept'));
  await p.click('#adbtn');await p.waitForSelector('#adm .a-card');ok(await p.$$eval('#adm',x=>x.length)===1,t('dashboard opens again'));await p.click('#mine');
  await p.reload();await inApp(p);ok(await p.evaluate(()=>S.tasks[0].t)==='My admin task'&&await p.isVisible('#adbtn'),t('reload returns to tasks'));
  await p.evaluate(()=>{add({t:'Last second'});save()});const k=await tok(p);await p.click('#adbtn');await p.click('#adm #out');await p.waitForSelector('#nm');const r=await call('POST','/api/login',null,{name:TEST_ADMIN,password:TEST_PW});ok((await saved(r.token)).tasks.length===2&&(await call('GET','/api/me',k)).status===401,t('signing out from the dashboard saves first'))},
 'admin connects Google':async(p,t)=>{await p.route(/accounts\.google\.com\/gsi/,r=>r.fulfill({contentType:'text/javascript',body:GSI}));
  await p.route(/gmail\.googleapis\.com/,r=>{const u=r.request().url();return r.fulfill({json:/profile/.test(u)?{emailAddress:'me@example.com'}:/messages\?/.test(u)?{messages:[{id:'m1'}]}:MAIL})});
  await signIn(p,'GoogleAdmin');await p.waitForSelector('#cp.on');await p.waitForFunction(()=>window.google);await p.click('#gb');await inApp(p);await p.waitForFunction(()=>S.tasks.some(k=>k.st==='inbox'));
  ok(await p.evaluate(()=>S.tasks[0].src==='Canvas email'&&S.cfg.gmEmail==='me@example.com'&&__asked.scope.endsWith('/gmail.readonly')),t('read-only, and the Canvas email becomes a task'));
  await p.evaluate(()=>go('link'));ok(/me@example\.com/.test(await p.textContent('#main')),t('Accounts shows the address'))},
 'student':async(p,t)=>{await signIn(p,'ViewMe');await p.click('#cp.on #sk');await inApp(p);ok(!await p.isVisible('#adbtn'),t('has no Admin button'));ok(await p.evaluate(()=>{DSLOCK.admin();return!document.getElementById('adm')}),t('cannot open the dashboard'))},
 'load fails at sign-in':async(p,t)=>{const s=await failGets(p,'/api/state');await p.route(API+'/api/login',async r=>{if(r.request().method()!=='POST')return r.continue();const x=await r.fetch(),j=await x.json();delete j.data;return r.fulfill({response:x,json:j})});/* a reply without tasks makes the page ask for them */await signIn(p,'LoadFail');await p.waitForSelector('#op.on #again');ok(/could not load/.test(await p.textContent('#op')),t('says so'));await p.click('#again');await p.waitForSelector('#op.on #again:not([disabled])');
  ok(s.puts===0,t('nothing is saved over the server'));s.down=false;await p.click('#again');await p.click('#cp.on #sk');await inApp(p);ok(await p.evaluate(()=>S.tasks.length)===2,t('Try again brings the tasks'))},
 'load fails on reload':async(p,t)=>{await signIn(p,'ReloadFail');await p.click('#cp.on #sk');await inApp(p);const s=await failGets(p,'/api/state');await p.reload();await p.waitForSelector('#again');await p.waitForTimeout(900);ok(s.puts===0&&await tok(p),t('stays signed in, saves nothing'));
  s.down=false;await p.click('#again');await inApp(p);ok(await p.evaluate(()=>S.tasks.length)===2,t('Try again works'));
  await p.evaluate(()=>{localStorage.ds_tok='expired'});await p.reload();await p.waitForSelector('#oops[data-kind=ended]');await p.click('#again');await p.waitForSelector('#nm');ok(!await tok(p),t('an expired sign-in says so, then goes to the login page'))}};
const stu=await account('ViewMe',['Student work']),adm=await account('OtherAdmin',['Private'],true),adm2=await account('GoogleAdmin',null,true);await account('LoadFail',['a','b']);await account('ReloadFail',['a','b']);
ok((await call('GET','/api/admin/user/'+stu.user.id+'/state',adm2.token)).status===200,'server: admin can view a student');
const no=await call('GET','/api/admin/user/'+adm.user.id+'/state',adm2.token);ok(no.status===403&&!no.data,'server: admin cannot view another admin');
await Promise.all(Object.entries(cases).map(async([n,f])=>{const c=await b.newContext({viewport:{width:1280,height:900},reducedMotion:'reduce'}),p=await c.newPage();p.setDefaultTimeout(8000);await p.route(/google\.com|googleapis|gstatic/,r=>r.abort());
 p.on('pageerror',e=>{if(!/ServiceWorker|Notification/.test(e.message))ok(false,n+' page error: '+e.message)});try{await f(p,m=>n+': '+m)}catch(e){ok(false,n+' stopped: '+e.message.split('\n')[0])}await c.close()}));
console.log('\n'+pass+' passed, '+fail+' failed');await b.close();process.exit(fail?1:0);
