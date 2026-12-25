// Importing tasks saved in the browser by the old, offline version. Run: node tests/import.mjs
process.env.API_PORT='8778';process.env.WEB_PORT='8100';
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
const { TEST_ADMIN, TEST_PW } = await import('./server.mjs');
const { chromium } = createRequire(import.meta.url)(execSync('npm root -g').toString().trim()+'/playwright');
const base='http://127.0.0.1:8100/',API='http://127.0.0.1:8778';let pass=0,fail=0;const ok=(c,m)=>{c?pass++:fail++;console.log((c?'ok  ':'FAIL')+' '+m)};
const b=await chromium.launch(),OLDPW='old-secret';
const fresh=async store=>{const c=await b.newContext({viewport:{width:1280,height:900},reducedMotion:'reduce'}),p=await c.newPage();p.setDefaultTimeout(8000);
 await p.route(/google|gstatic/,r=>r.abort());p.on('pageerror',e=>{if(!/ServiceWorker|Notification/.test(e.message))ok(false,'page error: '+e.message)});
 if(store){await p.goto(base+'icon.svg');await p.evaluate(s=>{for(const k in s)localStorage[k]=s[k]},store)}return p};
const ls=(p,k)=>p.evaluate(k=>localStorage.getItem(k),k),shown=(p,s)=>p.waitForSelector(s+'.on').then(()=>true,()=>false);
const inApp=p=>p.waitForFunction(()=>!document.getElementById('ds-lock')&&document.querySelector('#tabs button'));
const server=async p=>{const r=await fetch(API+'/api/state',{headers:{Authorization:'Bearer '+await ls(p,'ds_tok')}});return JSON.parse((await r.json()).data)};
const signUp=async(p,name,pw)=>{await p.goto(base);await p.fill('#nm',name);await p.fill('#p1',pw);await p.fill('#p2',pw);await p.click('#go')};
const signIn=async(p,name,pw)=>{await p.goto(base);if(await p.$('#p2'))await p.click('#mode');await p.fill('#nm',name);await p.fill('#p1',pw);await p.click('#go')};
const intoApp=async p=>{await shown(p,'#cp');await p.click('#sk');await inApp(p)};
const past=new Date(Date.now()-3*864e5).toISOString(),soon=new Date(Date.now()+3*864e5).toISOString();
// real data, written by the real old page
const p0=await fresh();await p0.goto(base+'old.html');await p0.fill('#nm','Hans');await p0.fill('#p1',OLDPW);await p0.fill('#p2',OLDPW);await p0.click('#go');await shown(p0,'#cp');await p0.click('#sk');await inApp(p0);
await p0.evaluate(({past,soon})=>{S.tasks=[];add({t:'Essay <b>one</b>',course:'ENG',due:soon});add({t:'Lab report',course:'BIO',due:past,st:'done'});add({t:'Quiz',course:'MAT',due:past,key:'mmatquiz',src:'Canvas email'});S.best=9;save()},{past,soon});
await p0.waitForTimeout(400);const OLD=await p0.evaluate(()=>({...localStorage}));await p0.context().close();
ok(OLD.ds_data&&OLD.ds_lock&&!/Essay/.test(OLD.ds_data),'old page wrote encrypted data');
const same=async(p,m)=>ok(await ls(p,'ds_data')===OLD.ds_data&&await ls(p,'ds_lock')===OLD.ds_lock,m);
const cases={
 'same password':async(p,t)=>{await signUp(p,'SamePw',OLDPW);ok(await shown(p,'#op'),t('panel opens'));await p.waitForSelector('#odel');ok(/3 tasks imported/.test(await p.textContent('#op')),t('imports without asking again'));
  const s=await server(p);ok(s.tasks.length===3&&s.tasks.some(k=>k.t==='Essay <b>one</b>'&&k.course==='ENG'&&k.due===soon)&&s.tasks.some(k=>k.st==='done')&&s.best===9,t('server has the tasks'));
  ok(s.tasks.find(k=>k.t==='Quiz').nf===1,t('late tasks will not all send reminders'));await same(p,t('old copy kept until the answer'));
  await p.click('#odel');await intoApp(p);ok(!await ls(p,'ds_data')&&!await ls(p,'ds_lock')&&await ls(p,'ds_tok'),t('delete removes only the old copy'));ok((await server(p)).tasks.length===3,t('tasks stay after delete'))},
 'different password':async(p,t)=>{await signUp(p,'OtherPw','new-secret');ok(await shown(p,'#op')&&await p.isVisible('#opw'),t('asks for the old password'));ok(/Hans/.test(await p.textContent('#op'))&&/admin can see/.test(await p.textContent('#op')),t('says whose tasks and who will see them'));
  await p.fill('#opw','nope-nope');await p.click('#ogo');await p.waitForFunction(()=>/not the old password/i.test(document.getElementById('ope').textContent));await same(p,t('wrong password changes nothing'));
  await p.fill('#opw',OLDPW);await p.press('#opw','Enter');await p.waitForSelector('#odel');ok((await server(p)).tasks.length===3,t('right password imports'));
  await p.click('#okeep');await intoApp(p);await same(p,t('keep leaves the old copy'));await p.evaluate(()=>go('link'));ok(await p.isVisible('#olddel'),t('Accounts offers delete later'));
  await p.evaluate(()=>DSLOCK.lock());await p.waitForSelector('#nm');await signIn(p,'OtherPw','new-secret');ok(await shown(p,'#cp')&&!await p.$('#op.on'),t('not asked again'))},
 'not now':async(p,t)=>{await signUp(p,'Later','new-secret');await shown(p,'#op');await p.click('#onot');await intoApp(p);await same(p,t('nothing deleted'));ok(!((await server(p)).tasks||[]).length,t('nothing imported'));
  await p.evaluate(past=>{add({t:'quiz',course:'mat',due:past,key:'mmatquiz'});add({t:'My own'});save();go('link')},past);
  await p.fill('#oldpw','nope-nope');await p.click('#oldgo');await p.waitForFunction(()=>/not the old password/i.test(document.getElementById('toast').textContent));
  await p.fill('#oldpw',OLDPW);await p.click('#oldgo');await p.waitForSelector('#olddel');const s=await server(p);ok(s.tasks.length===4&&s.tasks.filter(k=>k.key==='mmatquiz').length===1&&s.tasks.some(k=>k.t==='My own'),t('Accounts import merges and skips duplicates'));
  await p.waitForTimeout(900);ok((await server(p)).tasks.length===4&&await p.evaluate(()=>S.tasks.length)===4,t('open app and server agree'));
  ok(await p.evaluate(async pw=>(await DSOLD.run(S,pw)).added,OLDPW)===0,t('importing twice adds nothing'));
  p.once('dialog',d=>d.accept());await p.click('#olddel');ok(!await ls(p,'ds_data')&&!await p.$('#olddel'),t('delete from Accounts'))},
 'save fails':async(p,t)=>{let down=true;await p.route(API+'/api/state',(r,q)=>down&&q.method()==='PUT'?r.abort():r.continue());await signUp(p,'NoSave',OLDPW);await shown(p,'#op');await p.waitForFunction(()=>/No connection/.test(document.getElementById('ope').textContent));
  ok(!await p.$('#odel')&&!await ls(p,'ds_old'),t('no delete offered'));await same(p,t('old copy intact'));down=false;await p.fill('#opw',OLDPW);await p.click('#ogo');await p.waitForSelector('#odel');ok((await server(p)).tasks.length===3,t('trying again works'))},
 'cannot load account':async(p,t)=>{await p.route(API+'/api/state',(r,q)=>q.method()==='GET'?r.abort():r.continue());await signUp(p,'NoLoad',OLDPW);await p.waitForSelector('#op.on #again');ok(!await p.$('#ogo')&&!await p.$('#odel')&&!await ls(p,'ds_old'),t('import waits, so it cannot overwrite server tasks'));await same(p,t('old copy intact'))},
 'damaged copy':async(p,t)=>{await p.evaluate(()=>{localStorage.ds_data=localStorage.ds_data.slice(0,40)});await signUp(p,'Damaged','new-secret');await shown(p,'#op');await p.fill('#opw',OLDPW);await p.click('#ogo');await p.waitForFunction(()=>/could not be read/.test(document.getElementById('ope').textContent)).then(()=>ok(true,t('says so')),()=>ok(false,t('says so')));ok(await ls(p,'ds_data'),t('keeps it'))},
 'admin':async(p,t)=>{await signIn(p,TEST_ADMIN,TEST_PW);ok(await shown(p,'#op')&&!/admin can see/.test(await p.textContent('#op')),t('is asked, without the note about their admin'));await p.fill('#opw',OLDPW);await p.click('#ogo');await p.waitForSelector('#odel');ok((await server(p)).tasks.length===3,t('can import too'))}};
const plain={duesheet:JSON.stringify({tasks:[{id:'a1',t:'Plain one'},{id:"x');alert(1)//",t:'Odd id'},null,{id:'z'}],cfg:{}})};
const run=async(name,store,f)=>{const p=await fresh(store);try{await f(p,m=>name+': '+m)}catch(e){ok(false,name+' stopped: '+e.message.split('\n')[0])}await p.context().close()};
await Promise.all([...Object.entries(cases).map(([n,f])=>run(n,OLD,f)),
 run('unencrypted copy',plain,async(p,t)=>{await signUp(p,'Plain','new-secret');ok(await shown(p,'#op')&&!await p.isVisible('#opw')&&(await server(p)).tasks===undefined,t('asks first, needs no password'));await p.click('#ogo');await p.waitForSelector('#odel');const s=await server(p);
  ok(s.tasks.length===2&&s.tasks.every(k=>/^[\w-]+$/.test(k.id)&&k.st==='todo'&&k.course===''),t('imports, skips broken rows, repairs ids'))}),
 run('no old copy',null,async(p,t)=>{await signUp(p,'Nothing','new-secret');ok(await shown(p,'#cp')&&!await p.$('#op.on'),t('no panel'));await p.click('#sk');await inApp(p);await p.evaluate(()=>go('link'));ok(!/Old tasks/.test(await p.textContent('#main')),t('no card in Accounts'))})]);
console.log('\n'+pass+' passed, '+fail+' failed');await b.close();process.exit(fail?1:0);
